import { expect, test } from "@playwright/test";
import { completeOnboarding, newCredentials, register } from "./helpers";

function dateKey(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

test("overview shows real data and logs weight through the dialog", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);

  const metrics = page.getByRole("region", { name: "Key metrics" });
  await expect(metrics.getByText("Calories today")).toBeVisible();
  // A single onboarding weigh-in is not a trend.
  await expect(metrics.getByText("Needs weigh-ins about a week apart")).toBeVisible();
  await expect(page.getByText("Nothing logged").first()).toBeVisible();

  await page.getByRole("button", { name: "Log weight" }).click();
  const dialog = page.getByRole("dialog", { name: "Log your weight" });
  await dialog.getByLabel("Weight (kg)").fill("51.3");
  await dialog.getByLabel("Date").fill(dateKey(7));
  await dialog.getByRole("button", { name: "Save weight" }).click();
  await expect(dialog).toBeHidden();

  // 51.3 a week ago -> 52.0 today = +0.70 kg/week.
  await expect(metrics.getByText("+0.70")).toBeVisible();
  await expect(metrics.getByText("Over the last 7 days")).toBeVisible();
});

test("rejects out-of-range weight in the dialog", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.getByRole("button", { name: "Log weight" }).click();
  const dialog = page.getByRole("dialog", { name: "Log your weight" });
  await dialog.getByLabel("Weight (kg)").fill("5");
  await dialog.getByRole("button", { name: "Save weight" }).click();
  await expect(dialog.getByText("Weight must be at least 25 kg")).toBeVisible();
});

test("dark mode applies and survives a reload", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});
