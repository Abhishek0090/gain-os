import { expect, test, type Page } from "@playwright/test";
import { completeOnboarding, newCredentials, register } from "./helpers";

async function openAddFood(page: Page, meal: string) {
  await page.getByRole("button", { name: `Add food to ${meal}` }).click();
  return page.getByRole("dialog");
}

test("log, edit and delete a food in the diary; totals and overview follow", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/diary");

  const lunch = page.getByRole("region", { name: "Lunch" });
  await expect(lunch.getByText("Nothing logged")).toBeVisible();

  // Add 150 g paneer to lunch.
  let dialog = await openAddFood(page, "Lunch");
  await dialog.getByRole("searchbox", { name: "Search foods" }).fill("paneer");
  await dialog.getByRole("button", { name: /^Paneer/ }).click();
  await dialog.getByLabel("Quantity").fill("150");
  await expect(dialog.getByText("398 kcal")).toBeVisible(); // live preview: 265 kcal/100 g x 1.5
  await dialog.getByRole("button", { name: "Add to diary" }).click();
  await expect(dialog).toBeHidden();

  await expect(lunch.getByText("Paneer")).toBeVisible();
  await expect(lunch.getByText("398 kcal · 27.5 g protein")).toBeVisible();
  const summary = page.getByRole("complementary", { name: "Day summary" });
  await expect(summary.getByRole("img", { name: /398 of 2590 kcal eaten/ })).toBeVisible();

  // Edit to 100 g and move to dinner.
  await lunch.getByRole("button", { name: "Edit Paneer" }).click();
  dialog = page.getByRole("dialog", { name: "Edit Paneer" });
  await dialog.getByLabel("Quantity").fill("100");
  await dialog.getByRole("combobox", { name: "Meal" }).click();
  await page.getByRole("option", { name: "Dinner" }).click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  const dinner = page.getByRole("region", { name: "Dinner" });
  await expect(dinner.getByText("265 kcal · 18.3 g protein")).toBeVisible();
  await expect(lunch.getByText("Nothing logged")).toBeVisible();

  // The overview reads the same entries.
  await page.goto("/dashboard");
  await expect(page.getByRole("region", { name: "Key metrics" }).getByText("265")).toBeVisible();

  // Delete it again.
  await page.goto("/diary");
  await dinner.getByRole("button", { name: "Delete Paneer" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(dinner.getByText("Nothing logged")).toBeVisible();
  await expect(summary.getByRole("img", { name: /^0 of 2590 kcal eaten/ })).toBeVisible();
});

test("pieces and servings convert to grams", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/diary");

  const dialog = await openAddFood(page, "Breakfast");
  await dialog.getByRole("searchbox", { name: "Search foods" }).fill("roti");
  await dialog.getByRole("button", { name: /^Roti/ }).click();
  await dialog.getByLabel("Quantity").fill("3");
  await dialog.getByRole("button", { name: "Add to diary" }).click();
  await expect(dialog).toBeHidden();

  const breakfast = page.getByRole("region", { name: "Breakfast" });
  await expect(breakfast.getByText("3 piece (120 g)")).toBeVisible();
  await expect(breakfast.getByText("300 kcal · 10.5 g protein")).toBeVisible();
});

test("create a custom food while logging, then find it on the Nutrition page", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/diary");

  const dialog = await openAddFood(page, "Evening snacks");
  await dialog.getByRole("searchbox", { name: "Search foods" }).fill("Masala makhana");
  await dialog.getByRole("button", { name: 'Create "Masala makhana" as a custom food' }).click();
  await expect(dialog.getByLabel("Food name")).toHaveValue("Masala makhana");
  await dialog.getByLabel(/^Calories/).fill("450");
  await dialog.getByLabel(/^Protein/).fill("10");
  await dialog.getByLabel(/^Carbs/).fill("60");
  await dialog.getByLabel(/^Fat/).fill("18");
  await dialog.getByRole("button", { name: "Save and continue" }).click();

  await expect(dialog.getByRole("heading", { name: "Masala makhana" })).toBeVisible();
  await dialog.getByLabel("Quantity").fill("50");
  await dialog.getByRole("button", { name: "Add to diary" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("region", { name: "Evening snacks" }).getByText("225 kcal · 5 g protein")).toBeVisible();

  await page.goto("/nutrition?scope=mine");
  await expect(page.getByText("Masala makhana")).toBeVisible();
  await expect(page.getByText("Your food").first()).toBeVisible();
});

test("the food search API requires a session", async ({ request }) => {
  const res = await request.get("/api/foods?q=paneer");
  expect(res.status()).toBe(401);
});
