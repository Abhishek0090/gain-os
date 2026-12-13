import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export function newCredentials() {
  return { name: "E2E Tester", email: `e2e-${randomUUID()}@test.gainos.local`, password: "e2e-pass-123" };
}

export async function register(page: Page, creds: ReturnType<typeof newCredentials>) {
  await page.goto("/register");
  await page.getByLabel("Name").fill(creds.name);
  await page.getByLabel("Email").fill(creds.email);
  await page.getByLabel("Password", { exact: true }).fill(creds.password);
  await page.getByLabel("Confirm password").fill(creds.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 15_000 });
}

export async function completeOnboarding(page: Page) {
  await page.getByLabel("Age").fill("25");
  await page.getByLabel("Height").fill("175");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Current weight").fill("52");
  await page.getByLabel("Target weight").fill("60");
  await page.getByRole("combobox", { name: "Activity level" }).click();
  await page.getByRole("option", { name: /Moderate/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("radio", { name: /Vegetarian No meat/ }).check();
  await page.getByLabel("Monthly food budget").fill("5000");
  await page.getByRole("button", { name: "Create my plan" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}
