import { expect, test, type Page } from "@playwright/test";
import { pickTillNumber } from "./check-number.ts";
import { viaNode } from "./via-node.ts";

// One real USDC payment on Stellar testnet from a passkey wallet. Chrome's virtual
// authenticator stands in for the phone's fingerprint or face check: it makes a real
// P-256 passkey and signs real WebAuthn answers, which the wallet contract checks on
// chain. Off unless SAYSIX_LIVE=1.
test.skip(!process.env.SAYSIX_LIVE, "set SAYSIX_LIVE=1 to pay on testnet");
test.setTimeout(360_000);

async function addVirtualAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

test("a customer pays 2 USDC with a passkey, no wallet app", async ({ context }) => {
  const phone = await context.newPage();
  const till = await context.newPage();
  await viaNode(phone);
  await viaNode(till);
  await addVirtualAuthenticator(phone);

  await phone.goto("/pay");
  await phone.getByRole("button", { name: "Pay with a passkey" }).click();
  await expect(phone.getByRole("list", { name: "Wallet setup" })).toBeVisible();
  const showCode = phone.getByRole("button", { name: "Show my code" });
  await expect(showCode).toBeEnabled({ timeout: 240_000 });
  await showCode.click();
  const shown = phone.getByRole("group", { name: /^Your code is/ });
  await expect(shown).toBeVisible({ timeout: 150_000 });
  await expect(phone.getByText(/Passkey wallet/)).toBeVisible();
  const code = ((await shown.getAttribute("aria-label")) ?? "").replace(/\D/g, "");
  expect(code).toMatch(/^\d{6}$/);

  await till.goto("/till");
  await till.getByRole("button", { name: "Use a demo wallet" }).click();
  await expect(till.getByLabel("Amount (USDC)")).toBeVisible({ timeout: 150_000 });
  await till.getByLabel("Amount (USDC)").fill("2");
  const pad = till.getByRole("group", { name: "Number pad" });
  for (const d of code) await pad.getByRole("button", { name: d, exact: true }).click();
  await till.getByRole("button", { name: "Charge 2 USDC" }).click();

  const approve = phone.getByRole("button", { name: /^Approve/ });
  await expect(approve).toBeVisible({ timeout: 150_000 });
  await pickTillNumber(phone.locator("body"), till.locator("body"));
  await approve.click();

  await expect(phone.getByText("Paid", { exact: true })).toBeVisible({ timeout: 120_000 });
  await expect(till.getByText(/Paid on chain/)).toBeVisible({ timeout: 120_000 });
  const tx = till.locator('a[href*="stellar.expert/explorer/testnet/tx/"]').first();
  await expect(tx).toBeVisible();
  console.log("passkey approve tx:", await tx.getAttribute("href"));
});
