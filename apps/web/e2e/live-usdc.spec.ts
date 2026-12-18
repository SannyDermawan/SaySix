import { expect, test, type Page } from "@playwright/test";

// One real USDC payment on Stellar testnet, through the separate /pay and /till pages.
// Each page makes its own Friendbot wallet and adds a USDC trustline; the phone buys
// 20 test USDC on the testnet exchange with its free XLM. Off unless SAYSIX_LIVE=1.
test.skip(!process.env.SAYSIX_LIVE, "set SAYSIX_LIVE=1 to pay on testnet");
test.setTimeout(300_000);

async function viaNode(page: Page) {
  if (!process.env.E2E_FETCH_VIA_NODE) return;
  await page.route(/stellar\.org/, async (route) => {
    const req = route.request();
    const sent = req.postDataBuffer();
    const res = await fetch(req.url(), {
      method: req.method(),
      headers: req.headers(),
      body: sent ? new Uint8Array(sent) : undefined,
    });
    const headers = Object.fromEntries(res.headers.entries());
    delete headers["content-encoding"];
    delete headers["content-length"];
    headers["access-control-allow-origin"] = "*";
    await route.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
  });
}

test("a customer pays 2 USDC from the phone page to the till page", async ({ context }) => {
  const phone = await context.newPage();
  const till = await context.newPage();
  await viaNode(phone);
  await viaNode(till);

  await phone.goto("/pay");
  await expect(phone.getByRole("radio", { name: /USDC/ })).toHaveAttribute("aria-checked", "true");
  await phone.getByRole("button", { name: "Show my code" }).click();
  const shown = phone.getByRole("group", { name: /^Your code is/ });
  await expect(shown).toBeVisible({ timeout: 150_000 });
  const code = ((await shown.getAttribute("aria-label")) ?? "").replace(/\D/g, "");
  expect(code).toMatch(/^\d{6}$/);

  await till.goto("/till");
  await till.getByLabel("Amount (USDC)").fill("2");
  const pad = till.getByRole("group", { name: "Number pad" });
  for (const d of code) await pad.getByRole("button", { name: d, exact: true }).click();
  await till.getByRole("button", { name: "Charge 2 USDC" }).click();

  const approve = phone.getByRole("button", { name: /^Approve/ });
  await expect(approve).toBeVisible({ timeout: 150_000 });
  await expect(phone.getByText(/USDC/).first()).toBeVisible();
  await approve.click();

  await expect(phone.getByText("Paid", { exact: true })).toBeVisible({ timeout: 120_000 });
  await expect(till.getByText(/Paid on chain/)).toBeVisible({ timeout: 120_000 });
  await expect(till.locator('a[href*="stellar.expert/explorer/testnet/tx/"]').first()).toBeVisible();
});
