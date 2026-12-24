import { expect, test } from "@playwright/test";
import { pickTillNumber } from "./check-number.ts";
import { viaNode } from "./via-node.ts";

// One real USDC payment on Stellar testnet, through the separate /pay and /till pages.
// Each page takes "Use a demo wallet": a Friendbot wallet with a USDC trustline, and the
// phone buys 20 test USDC on the testnet exchange with its free XLM. Off unless SAYSIX_LIVE=1.
test.skip(!process.env.SAYSIX_LIVE, "set SAYSIX_LIVE=1 to pay on testnet");
test.setTimeout(300_000);

test("a customer pays 2 USDC from the phone page to the till page", async ({ context }) => {
  const phone = await context.newPage();
  const till = await context.newPage();
  await viaNode(phone);
  await viaNode(till);

  await phone.goto("/pay");
  await expect(phone.getByRole("radio", { name: /USDC/ })).toHaveAttribute("aria-checked", "true");
  await phone.getByRole("button", { name: "Use a demo wallet" }).click();
  await expect(phone.getByRole("list", { name: "Wallet setup" })).toBeVisible();
  await expect(phone.getByText(/^\d+(\.\d+)? test USDC$/).first()).toBeVisible({ timeout: 150_000 });
  await phone.getByRole("button", { name: "Show my code" }).click();
  const shown = phone.getByRole("group", { name: /^Your code is/ });
  await expect(shown).toBeVisible({ timeout: 150_000 });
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
  await expect(phone.getByText(/USDC/).first()).toBeVisible();
  await pickTillNumber(phone.locator("body"), till.locator("body"));
  await approve.click();

  await expect(phone.getByText("Paid", { exact: true })).toBeVisible({ timeout: 120_000 });
  await expect(till.getByText(/Paid on chain/)).toBeVisible({ timeout: 120_000 });
  await expect(till.locator('a[href*="stellar.expert/explorer/testnet/tx/"]').first()).toBeVisible();
});
