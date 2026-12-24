import { expect, test } from "@playwright/test";

// These never touch the network beyond the local preview server: every request to
// Stellar is refused, so they show what the site does before any wallet exists.
test.beforeEach(async ({ page }) => {
  await page.route(/stellar\.org/, (route) => route.abort());
});

test("landing page says what SaySix is and links to every section", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Pay with");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("six digits.");
  await expect(page.getByRole("button", { name: "Try it live" })).toBeVisible();

  for (const id of ["how", "try", "cheat", "fits", "bayarin", "plan", "proof"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  if (!isMobile) {
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Proof" }).click();
    await expect(page).toHaveURL(/#proof$/);
    await expect(page.locator("#proof")).toBeInViewport();
  }
});

test("proof section names the testnet contract", async ({ page }) => {
  await page.goto("/");
  const link = page.locator('#proof a[href*="stellar.expert/explorer/testnet/contract/"]').first();
  await expect(link).toHaveAttribute("href", /\/contract\/C[A-Z2-7]{55}$/);
});

test("an unknown path falls back to the landing page", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("six digits.");
});

test("phone page starts at Show my code, on testnet", async ({ page }) => {
  await page.goto("/pay");
  await expect(page.getByRole("button", { name: "Show my code" })).toBeVisible();
  await expect(page.getByText("testnet").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the till" })).toHaveAttribute("href", "/till");
});

test("phone page offers Bayarin, a code to pay for someone else", async ({ page }) => {
  await page.goto("/pay");
  const remote = page.getByRole("button", { name: /Pay for someone else/ });
  await expect(remote).toBeVisible();
  await expect(remote).toBeEnabled();
  await expect(page.getByText(/A code that lasts 5 minutes, sent by chat/)).toBeVisible();
  await expect(page.getByText(/The code lasts 1 minute\./)).toBeVisible();
});

test("landing page explains Bayarin with a sourced remittance cost", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#bayarin");
  await expect(section.getByRole("heading", { level: 2 })).toContainText("Family far away pays the shop,");
  await expect(section.locator('a[href*="remittanceprices.worldbank.org"]')).toHaveText(
    "source: World Bank ↗",
  );
});

test("till takes six digits and an amount before it will charge", async ({ page }) => {
  await page.goto("/till");
  const charge = page.getByRole("button", { name: /^Charge/ });
  const pad = page.getByRole("group", { name: "Number pad" });
  const amount = page.getByLabel("Amount (USDC)");

  await amount.fill("");
  await expect(charge).toBeDisabled();

  for (const d of "48213") await pad.getByRole("button", { name: d, exact: true }).click();
  await expect(page.getByRole("group", { name: "Code typed: 5 of 6 digits" })).toBeAttached();
  await pad.getByRole("button", { name: "9", exact: true }).click();
  await expect(page.getByRole("group", { name: "Code typed: 6 of 6 digits" })).toBeAttached();

  // A seventh digit is ignored, and Delete takes one off.
  await pad.getByRole("button", { name: "7", exact: true }).click();
  await expect(page.getByRole("group", { name: "Code typed: 6 of 6 digits" })).toBeAttached();
  await expect(charge).toBeDisabled();

  await amount.fill("5");
  await expect(charge).toBeEnabled();
  await expect(charge).toHaveText("Charge 5 USDC");

  await pad.getByRole("button", { name: "Delete digit" }).click();
  await expect(page.getByRole("group", { name: "Code typed: 5 of 6 digits" })).toBeAttached();
  await expect(charge).toBeDisabled();
});

test("till fills the sale from a link and says which values it ignored", async ({ page }) => {
  await page.goto("/till?amount=2.5&label=Corner%20Cafe&ref=abc");
  await expect(page.getByLabel("Amount (USDC)")).toHaveValue("2.5");
  await expect(page.getByRole("status")).toContainText("Ignored a link value that was not valid: ref");
});

test("till and phone default to USDC and can switch to XLM", async ({ page }) => {
  await page.goto("/till");
  const picker = page.getByRole("radiogroup", { name: "Charge in" });
  await expect(picker.getByRole("radio", { name: /USDC/ })).toHaveAttribute("aria-checked", "true");
  await picker.getByRole("radio", { name: /XLM/ }).click();
  await expect(page.getByLabel("Amount (XLM)")).toBeVisible();

  await page.goto("/pay");
  const pay = page.getByRole("radiogroup", { name: "Pay in" });
  await expect(pay.getByRole("radio", { name: /USDC/ })).toHaveAttribute("aria-checked", "true");
  await pay.getByRole("radio", { name: /XLM/ }).click();
  await expect(pay.getByRole("radio", { name: /XLM/ })).toHaveAttribute("aria-checked", "true");
});

test("phone page offers a passkey and says what it will ask for", async ({ page }) => {
  await page.goto("/pay");
  await page.getByRole("button", { name: "Pay with a passkey" }).click();
  await expect(page.getByText(/fingerprint, face or screen lock/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay with a passkey" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show my code" })).toBeEnabled();
});
