import { expect, type Locator } from "@playwright/test";

/**
 * Reads the check number off the till's match mark and picks the same number
 * on the phone, which is what opens the Approve button.
 */
export async function pickTillNumber(phone: Locator, till: Locator) {
  const mark = till.getByRole("img", { name: /^Match mark:/ }).first();
  await expect(mark).toBeVisible({ timeout: 150_000 });
  const number = ((await mark.getAttribute("aria-label")) ?? "").replace(/\D/g, "");
  expect(number).toMatch(/^\d{2}$/);
  const choices = phone.getByRole("group", { name: "Which number does the till show?" });
  await choices.getByRole("button", { name: number, exact: true }).click();
}
