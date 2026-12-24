import { expect, test, type Page } from "@playwright/test";
import { fakeTestnet, newKey, rememberWallet } from "./fake-testnet.ts";

// The wallet step before paying, against a fake testnet (see fake-testnet.ts), so a
// slow or broken faucet can be staged on purpose. Nothing here touches the network.
test.beforeEach(async ({ page }) => {
  await page.route(/stellar\.org/, (route) => route.abort());
});

const steps = (page: Page) => page.getByRole("list", { name: "Wallet setup" });
const step = (page: Page, label: string) => steps(page).getByRole("listitem").filter({ hasText: label });

test("first visit: a demo wallet is made and funded in one tap, then paying opens", async ({ page }) => {
  const net = await fakeTestnet(page, { friendbotDelayMs: 1500 });
  await page.goto("/pay");
  await expect(page.getByRole("button", { name: "Show my code" })).toHaveCount(0);
  await expect(page.getByText(/create wallet/i)).toHaveCount(0);
  await expect(page.getByText("testnet only")).toBeVisible();
  await page.getByRole("button", { name: "Use a demo wallet" }).click();

  // While the faucet works: the wallet is made, money is on its way, nothing is ready yet.
  await expect(page.getByTestId("wallet-spinner")).toBeVisible();
  await expect(step(page, "Making the wallet")).toHaveAttribute("data-state", "done");
  await expect(step(page, "Adding test money")).toHaveAttribute("data-state", "active");
  await expect(step(page, "Ready to pay")).toHaveAttribute("data-state", "pending");
  await expect(page.getByText("Getting free test XLM from the testnet faucet.")).toBeVisible();
  await expect(page.getByText(/\d test USDC/)).toHaveCount(0);

  // Ready: the balance read back from the (fake) network, labelled as test money.
  await expect(step(page, "Ready to pay")).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  await expect(steps(page).getByText("20 test USDC")).toBeVisible();
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: /Pay for someone else/ })).toBeVisible();
  await expect(page.getByText(/Demo wallet, testnet only/)).toBeVisible();
  await expect(page.getByText("· 20 test USDC")).toBeVisible();

  const address = await page.evaluate(() => window.localStorage.getItem("saysix.testnet.pay"));
  expect(address).toMatch(/^S[A-Z2-7]{55}$/);
  expect(net.friendbotCalls()).toBe(1);
});

test("return visit: the remembered wallet lands straight on paying", async ({ page }) => {
  const net = await fakeTestnet(page);
  const key = newKey();
  net.setAccount(key.address, 9000, 20);
  await rememberWallet(page, "pay", key.secret);
  await page.goto("/pay");
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Use a demo wallet" })).toHaveCount(0);
  await expect(page.getByTestId("wallet-setup")).toHaveCount(0);
  await expect(page.getByText("· 20 test USDC")).toBeVisible();
  expect(net.friendbotCalls()).toBe(0);

  // Change wallet forgets it and goes back to the choices.
  await page.getByRole("button", { name: "Change wallet" }).click();
  await expect(page.getByRole("button", { name: "Use a demo wallet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show my code" })).toHaveCount(0);
});

test("a slow faucet is tried again by itself, saying which try it is", async ({ page }) => {
  const net = await fakeTestnet(page);
  net.failFriendbot(2);
  await page.goto("/pay");
  await page.getByRole("button", { name: "Use a demo wallet" }).click();
  await expect(page.getByText("The testnet faucet is slow. Trying again (2 of 3)…")).toBeVisible();
  await expect(page.getByTestId("wallet-setup-expected")).toContainText(
    "This usually takes 10 to 20 seconds on testnet.",
  );
  await expect(page.getByTestId("wallet-spinner")).toBeVisible();
  await expect(page.getByText("The testnet faucet is slow. Trying again (3 of 3)…")).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled({ timeout: 15_000 });
  expect(net.friendbotCalls()).toBe(3);
});

test("a faucet that never answers stops, says so, and Try again carries on", async ({ page }) => {
  await fakeTestnet(page);
  const down = (route: Parameters<Parameters<Page["route"]>[1]>[0]) =>
    route.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, body: "down" });
  await page.route(/friendbot\.stellar\.org/, down);
  await page.goto("/pay");
  await page.getByRole("button", { name: "Use a demo wallet" }).click();

  const alert = page.getByRole("alert");
  await expect(alert).toHaveText(
    "The testnet faucet didn't answer. Nothing is wrong with your wallet. Tap Try again.",
    { timeout: 20_000 },
  );
  await expect(page.getByText("Couldn't get test money.")).toBeVisible();
  await expect(page.getByTestId("wallet-spinner")).toHaveCount(0);
  await expect(page.getByTestId("wallet-setup")).toHaveAttribute("data-phase", "failed");
  await expect(step(page, "Adding test money")).toHaveAttribute("data-state", "failed");
  await expect(page.getByRole("button", { name: "Show my code" })).toHaveCount(0);
  const made = await page.evaluate(() => window.localStorage.getItem("saysix.testnet.pay"));
  expect(made).toBeTruthy();

  // The faucet is back: Try again keeps the wallet already made and carries on.
  await page.unroute(/friendbot\.stellar\.org/, down);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(step(page, "Making the wallet")).toHaveAttribute("data-state", "done");
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled({ timeout: 15_000 });
  expect(await page.evaluate(() => window.localStorage.getItem("saysix.testnet.pay"))).toBe(made);
});

test("a remembered wallet that runs low is topped up by itself before paying", async ({ page }) => {
  const net = await fakeTestnet(page);
  const key = newKey();
  net.setAccount(key.address, 9000, 1);
  await rememberWallet(page, "pay", key.secret);
  await page.goto("/pay");
  await expect(page.getByTestId("wallet-setup")).toBeVisible();
  await expect(step(page, "Ready to pay")).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  await expect(steps(page).getByText("21 test USDC")).toBeVisible();
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled({ timeout: 10_000 });
  expect(net.balances(key.address)?.usdc).toBe(210_000_000n);
  expect(net.friendbotCalls()).toBe(0);
});

test("till: one tap sets up where the money arrives, and it is remembered", async ({ page }) => {
  const net = await fakeTestnet(page);
  await page.goto("/till");
  await expect(page.getByText("This is where the money arrives, and it signs each charge.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Connect wallet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay with a passkey" })).toHaveCount(0);
  await page.getByRole("button", { name: "Use a demo wallet" }).click();
  await expect(step(page, "Ready to take payments")).toHaveAttribute("data-state", "done", {
    timeout: 15_000,
  });
  await expect(page.getByLabel("Amount (USDC)")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Demo wallet, testnet only/)).toBeVisible();
  const secret = await page.evaluate(() => window.localStorage.getItem("saysix.testnet.till"));
  expect(secret).toBeTruthy();
  expect(net.friendbotCalls()).toBe(1);

  await page.reload();
  await expect(page.getByLabel("Amount (USDC)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Use a demo wallet" })).toHaveCount(0);
  expect(net.friendbotCalls()).toBe(1);
});

test("with reduced motion the loader holds still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fakeTestnet(page, { friendbotDelayMs: 2000 });
  await page.goto("/pay");
  await page.getByRole("button", { name: "Use a demo wallet" }).click();
  const spinner = page.getByTestId("wallet-spinner");
  await expect(spinner).toBeVisible();
  await page.waitForTimeout(300);
  expect(await spinner.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled({ timeout: 15_000 });
});
