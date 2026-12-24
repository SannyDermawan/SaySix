import { expect, test } from "@playwright/test";
import { pickTillNumber } from "./check-number.ts";

// One real payment on Stellar testnet, through the "Buy a coffee" panel on the landing
// page: it makes two Friendbot wallets, shows a code, types it at the till, charges
// 5 XLM and approves it. Off unless SAYSIX_LIVE=1, because it needs the network.
test.skip(!process.env.SAYSIX_LIVE, "set SAYSIX_LIVE=1 to pay on testnet");
test.setTimeout(240_000);

test("a customer pays 5 XLM with six digits on testnet", async ({ page }) => {
  if (process.env.E2E_FETCH_VIA_NODE) {
    // For sandboxes whose browser cannot reach testnet directly: send Stellar
    // traffic through Node's fetch, which uses the machine's proxy settings.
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

  await page.goto("/");
  await page.getByRole("button", { name: "Try it live" }).click();
  const panel = page.locator("#try");
  await expect(panel.getByText(/two test wallets made in this browser/)).toBeVisible({ timeout: 90_000 });

  await panel.getByRole("button", { name: "Show my code" }).click();
  const shown = panel.getByRole("group", { name: /^Your code is/ });
  await expect(shown).toBeVisible({ timeout: 90_000 });
  const code = ((await shown.getAttribute("aria-label")) ?? "").replace(/\D/g, "");
  expect(code).toMatch(/^\d{6}$/);

  for (const d of code) await page.keyboard.press(d);
  await panel.getByRole("button", { name: /^Charge/ }).click();

  const approve = panel.getByRole("button", { name: /^Approve/ });
  await expect(approve).toBeVisible({ timeout: 90_000 });
  await pickTillNumber(panel, panel);
  await approve.click();

  await expect(panel.getByText(/Paid on chain/)).toBeVisible({ timeout: 120_000 });
  const txLinks = panel.locator('a[href*="stellar.expert/explorer/testnet/tx/"]');
  await expect(txLinks.first()).toBeVisible();
});
