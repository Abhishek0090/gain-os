import { expect, test } from "@playwright/test";
import { completeOnboarding, newCredentials, register } from "./helpers";

test("budget: purchases, linked value, category totals, monthly budget", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page); // monthly budget 5000
  await page.goto("/budget");

  const summary = page.getByRole("region", { name: "Budget summary" });
  await expect(summary.getByText("₹0")).toBeVisible();
  await expect(page.getByText("Not enough data yet")).toBeVisible();

  // A linked purchase: 1 kg soya chunks for 180.
  await page.getByRole("button", { name: "Add purchase" }).click();
  let dialog = page.getByRole("dialog", { name: "Add a food purchase" });
  await dialog.getByRole("button", { name: "Link a food" }).click();
  await dialog.getByRole("searchbox", { name: "Search foods to link" }).fill("soya");
  await dialog.getByRole("button", { name: "Soya chunks (dry)" }).click();
  await expect(dialog.getByLabel("Product")).toHaveValue("Soya chunks (dry)");
  await dialog.getByLabel("Quantity").fill("1000");
  await dialog.getByLabel(/^Price/).fill("180");
  await expect(dialog.getByText("₹0.35")).toBeVisible(); // per g protein preview
  await dialog.getByRole("button", { name: "Add purchase" }).click();
  await expect(dialog).toBeHidden();

  // An unlinked purchase.
  await page.getByRole("button", { name: "Add purchase" }).click();
  dialog = page.getByRole("dialog", { name: "Add a food purchase" });
  await dialog.getByLabel("Product").fill("Weekly vegetables");
  await dialog.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Vegetables" }).click();
  await dialog.getByLabel(/^Price/).fill("320");
  await dialog.getByRole("button", { name: "Add purchase" }).click();
  await expect(dialog).toBeHidden();

  await expect(summary.getByText("₹500")).toBeVisible();
  await expect(summary.getByText(/10% of ₹5,000/)).toBeVisible();
  await expect(page.getByText("Best value")).toBeVisible();
  await expect(page.getByRole("cell", { name: "₹0.35" })).toBeVisible();
  await expect(page.getByText("₹320 · 64%")).toBeVisible();

  // Set this month's budget.
  await page.getByRole("button", { name: "Set budget" }).click();
  const budget = page.getByRole("dialog");
  await budget.getByLabel(/^Amount/).fill("4000");
  await budget.getByRole("button", { name: "Save budget" }).click();
  await expect(summary.getByText(/13% of ₹4,000/)).toBeVisible();

  // Delete the vegetables.
  await page.getByRole("button", { name: "Delete Weekly vegetables" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(summary.getByText("₹180").first()).toBeVisible();

  // The overview reads the same purchases.
  await page.goto("/dashboard");
  await expect(page.getByText("of ₹4,000 budget")).toBeVisible();
});

test("journal: entries, edit, delete and a pattern summary that stays descriptive", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/journal");
  await expect(page.getByText("No entries yet")).toBeVisible();
  await expect(page.getByText("not medical findings")).toBeVisible();

  const entries: [string, string, "Sat well" | "Didn't sit well"][] = [
    ["08:00", "oats, milk", "Sat well"],
    ["13:00", "rajma, rice", "Didn't sit well"],
    ["20:00", "rajma, roti", "Didn't sit well"],
    ["13:30", "dal, rice", "Sat well"],
    ["09:00", "oats, banana", "Sat well"],
  ];
  for (const [time, foods, tol] of entries) {
    await page.getByRole("button", { name: "New entry" }).click();
    const d = page.getByRole("dialog", { name: "New journal entry" });
    await d.getByLabel("Meal time").fill(time);
    await d.getByLabel("What you ate").fill(foods);
    await d.getByRole("radio", { name: "Energy afterwards 4 of 5" }).click();
    await d.getByRole("radio", { name: tol }).click();
    await d.getByRole("button", { name: "Save entry" }).click();
    await expect(d).toBeHidden();
  }

  await expect(page.getByText("Avg energy")).toBeVisible();
  const poorFoods = page.getByText("Foods you noted alongside").locator("..");
  await expect(poorFoods.getByText("rajma")).toBeVisible();
  await expect(poorFoods.getByText("in 2 of 2 entries")).toBeVisible();

  // Edit, then delete one entry.
  await page.getByRole("button", { name: "Edit entry at 20:00" }).click();
  const edit = page.getByRole("dialog", { name: "Edit journal entry" });
  await edit.getByLabel("Notes").fill("ate late");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("ate late")).toBeVisible();
  await page.getByRole("button", { name: "Delete entry at 20:00" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("ate late")).toBeHidden();
});
