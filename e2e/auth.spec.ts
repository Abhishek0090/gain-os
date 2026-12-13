import { expect, test } from "@playwright/test";
import { completeOnboarding, newCredentials, register, signOut } from "./helpers";

test.describe("authentication", () => {
  test("protected pages redirect to login and back after sign-in", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fsettings/);
    // The form is part of the static shell, visible without waiting on the server.
    await expect(page.getByLabel("Email")).toBeVisible();
    await page.getByLabel("Email").fill("demo@gainos.app");
    await page.getByLabel("Password").fill(process.env.DEMO_PASSWORD ?? "GainOS-demo-2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/settings$/, { timeout: 15_000 });
  });

  test("API routes reject anonymous requests", async ({ request }) => {
    const res = await request.get("/api/anything");
    expect(res.status()).toBe(401);
  });

  test("register, onboard, sign out and sign back in", async ({ page }) => {
    const creds = newCredentials();
    await register(page, creds);

    // Not onboarded yet: app routes bounce to onboarding.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/onboarding$/);

    await completeOnboarding(page);
    await expect(page.getByRole("heading", { name: /, E2E$/ })).toBeVisible();
    // Values come from what was entered and the target formula, not fixtures.
    const metrics = page.getByRole("region", { name: "Key metrics" });
    await expect(metrics.getByText("52.0")).toBeVisible();
    await expect(metrics.getByText("/ 2,590 kcal")).toBeVisible();
    await expect(metrics.getByText("/ 94 g")).toBeVisible();

    // Onboarded users can't revisit onboarding.
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/dashboard$/);

    await signOut(page);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password").fill(creds.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("wrong password shows an error and stays on login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("demo@gainos.app");
    await page.getByLabel("Password").fill("not-the-password-1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Incorrect email or password" })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("duplicate email is reported on the field", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Name").fill("Dup");
    await page.getByLabel("Email").fill("demo@gainos.app");
    await page.getByLabel("Password", { exact: true }).fill("e2e-pass-123");
    await page.getByLabel("Confirm password").fill("e2e-pass-123");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("An account with this email already exists").first()).toBeVisible();
  });
});

test.describe("settings", () => {
  test("manual targets persist across reloads", async ({ page }) => {
    await register(page, newCredentials());
    await completeOnboarding(page);
    await page.getByRole("link", { name: "Settings" }).first().click();

    await page.getByRole("switch", { name: "Set targets manually" }).click();
    await page.getByRole("spinbutton", { name: /^Calories/ }).fill("3000");
    await page.getByRole("button", { name: "Save targets" }).click();
    await expect(page.getByText("Targets saved")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("spinbutton", { name: /^Calories/ })).toHaveValue("3000");
    await page.goto("/dashboard");
    await expect(page.getByRole("region", { name: "Key metrics" }).getByText("/ 3,000 kcal")).toBeVisible();
  });
});
