import { expect, test, type Page } from "@playwright/test";
import { completeOnboarding, newCredentials, register } from "./helpers";

function dateKey(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

async function logWeight(page: Page, kg: string, daysAgo: number) {
  await page.getByRole("button", { name: "Log weight" }).click();
  const dialog = page.getByRole("dialog", { name: "Log your weight" });
  await dialog.getByLabel("Weight (kg)").fill(kg);
  await dialog.getByLabel("Date").fill(dateKey(daysAgo));
  await dialog.getByRole("button", { name: "Save weight" }).click();
  await expect(dialog).toBeHidden();
}

test("weight page: history, trend, edit and delete", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/weight");

  const summary = page.getByRole("region", { name: "Weight summary" });
  // Only the onboarding weigh-in: no trend, no estimate.
  await expect(summary.getByText("Needs 4+ weigh-ins over 10+ days").first()).toBeVisible();

  await logWeight(page, "51.0", 21);
  await logWeight(page, "51.3", 14);
  await logWeight(page, "51.7", 7);

  // 51.0 -> 52.0 over 21 days: an upward trend and a projected target date.
  await expect(summary.getByText("kg/wk")).toBeVisible();
  await expect(summary.getByText(/weeks? at your current rate/)).toBeVisible();
  await expect(summary.getByText("+1.0")).toBeVisible();

  const history = page.getByRole("table");
  await expect(history.getByRole("row")).toHaveCount(5); // header + 4 entries
  await expect(history.getByText("First entry")).toBeVisible();

  // Edit the oldest entry.
  await history.getByRole("button", { name: /^Edit weigh-in on/ }).last().click();
  const edit = page.getByRole("dialog", { name: "Edit weigh-in" });
  await edit.getByLabel("Weight (kg)").fill("50.8");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit).toBeHidden();
  await expect(history.getByText("50.8 kg")).toBeVisible();

  // Moving an entry onto a date that is taken is refused.
  await history.getByRole("button", { name: /^Edit weigh-in on/ }).last().click();
  await edit.getByLabel("Date").fill(dateKey(7));
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit.getByText("Another entry uses this date")).toBeVisible();
  await page.keyboard.press("Escape");

  // Delete one.
  await history.getByRole("button", { name: /^Delete weigh-in on/ }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(history.getByRole("row")).toHaveCount(4);
});

test("workouts: plan, session from plan, records, edit and delete", async ({ page }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/workouts");
  await expect(page.getByText("No workouts yet")).toBeVisible();

  // Create a plan.
  await page.getByRole("link", { name: "New plan" }).click();
  await page.getByLabel("Name").fill("Upper A");
  await page.getByRole("button", { name: "Add exercise" }).click();
  await page.getByPlaceholder("Search exercises").fill("bench");
  await page.getByRole("option", { name: "Bench press" }).click();
  const benchRow = page.getByRole("group", { name: "Bench press" });
  await benchRow.getByLabel("Bench press target sets").fill("2");
  await benchRow.getByLabel("Bench press target reps").fill("8");
  await page.getByRole("button", { name: "Create plan" }).click();
  await expect(page).toHaveURL(/\/workouts$/);
  await expect(page.getByText("Upper A")).toBeVisible();

  // Start a session from it: 2 sets x 8 reps prefilled.
  await page.getByRole("link", { name: "Start workout" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Upper A");
  await expect(page.getByLabel("Bench press set 2 reps")).toHaveValue("8");
  await page.getByLabel("Bench press set 1 weight in kg").fill("40");
  await page.getByLabel("Bench press set 2 weight in kg").fill("45");
  await page.getByRole("button", { name: "Add set" }).click();
  await expect(page.getByLabel("Bench press set 3 weight in kg")).toHaveValue("45");

  // A custom exercise, created inline.
  await page.getByRole("button", { name: "Add exercise" }).click();
  await page.getByPlaceholder("Search exercises").fill("Band pull-apart");
  await page.getByRole("button", { name: 'Create "Band pull-apart"' }).click();
  await page.getByRole("combobox", { name: "Muscle group" }).click();
  await page.getByRole("option", { name: "Shoulders" }).click();
  await page.getByRole("button", { name: "Create and add" }).click();
  await page.getByLabel("Band pull-apart set 1 reps").fill("15");
  await page.getByLabel("Minutes").fill("45");
  await page.getByRole("button", { name: "Save workout" }).click();

  await expect(page).toHaveURL(/\/workouts\/[^/]+$/);
  await expect(page.getByRole("heading", { name: "Upper A", level: 1 })).toBeVisible();
  await expect(page.getByText("from plan Upper A")).toBeVisible();
  // 8x40 + 8x45 + 8x45 = 1040
  await expect(page.getByText("1,040 kg", { exact: true })).toBeVisible();

  // Overview of the module shows the session and a record.
  await page.getByRole("link", { name: "Workouts" }).first().click();
  await expect(page.getByRole("link", { name: /Upper A Bench press/ })).toBeVisible();
  await expect(page.getByText("45 kg × 8")).toBeVisible();

  // Edit: drop to one exercise.
  await page.getByRole("link", { name: /Upper A Bench press/ }).first().click();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Remove Band pull-apart" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/workouts\/[^/]+$/);
  // Pages visited earlier stay mounted but hidden (React Activity), so count only visible matches.
  await expect(page.getByText("Band pull-apart").filter({ visible: true })).toHaveCount(0);

  // Delete.
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/workouts$/);
  await expect(page.getByText("No workouts yet")).toBeVisible();
});

test("workouts can't be opened by another user", async ({ page, browser }) => {
  await register(page, newCredentials());
  await completeOnboarding(page);
  await page.goto("/workouts/new");
  await page.getByLabel("Name").fill("Private");
  await page.getByRole("button", { name: "Add exercise" }).click();
  await page.getByPlaceholder("Search exercises").fill("squat");
  await page.getByRole("option", { name: "Back squat" }).click();
  await page.getByRole("button", { name: "Save workout" }).click();
  await expect(page.getByRole("heading", { name: "Private", level: 1 })).toBeVisible();
  const url = page.url();
  expect(url).not.toMatch(/\/new$/);

  const other = await browser.newPage();
  await register(other, newCredentials());
  await completeOnboarding(other);
  await other.goto(url);
  await expect(other.getByRole("heading", { name: /not found/i })).toBeVisible();
  await other.close();
});
