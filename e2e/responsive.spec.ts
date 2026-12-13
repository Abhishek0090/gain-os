import { expect, test } from "@playwright/test";
import { completeOnboarding, newCredentials, register } from "./helpers";

test("mobile navigation opens from the menu button", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("demo@gainos.app");
  await page.getByLabel("Password").fill(process.env.DEMO_PASSWORD ?? "GainOS-demo-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: "Open navigation" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link", { name: "Weight Progress" })).toBeVisible();
  await dialog.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("app pages fit a phone screen without sideways scrolling", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);

  // A long food name is the usual culprit for overflow.
  await page.goto("/diary");
  await page.getByRole("button", { name: "Add food to Lunch" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox", { name: "Search foods" }).fill("roti");
  await dialog.getByRole("button", { name: /^Roti/ }).click();
  await dialog.getByRole("button", { name: "Add to diary" }).click();
  await expect(dialog).toBeHidden();

  for (const path of ["/dashboard", "/diary", "/nutrition", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
  }
});
