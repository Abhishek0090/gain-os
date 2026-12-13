import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { createUser } from "@/lib/services/users";
import { fromDateKey } from "@/lib/dates";
import {
  createPurchase,
  deletePurchase,
  getMonthBudget,
  getMonthPurchases,
  getProteinValue,
  listPurchases,
  PurchaseNotFoundError,
  setMonthBudget,
  updatePurchase,
} from "@/lib/services/budget";
import { createCustomFood, FoodNotFoundError } from "@/lib/services/foods";
import { createJournalEntry, deleteJournalEntry, getJournalPatterns, JournalEntryNotFoundError, listJournalEntries, updateJournalEntry } from "@/lib/services/journal";
import { customFoodSchema } from "@/lib/validations/food";
import { completeOnboarding, updateProfileSettings } from "@/lib/services/profile";
import { onboardingSchema } from "@/lib/validations/profile";
import { cleanup, track, uniqueEmail } from "./helpers";

const DEC = fromDateKey("2026-12-01");
let alice: string;
let bob: string;
let soyaId: string;

beforeAll(async () => {
  alice = track((await createUser({ name: "Alice", email: uniqueEmail(), password: "secret123" })).id);
  bob = track((await createUser({ name: "Bob", email: uniqueEmail(), password: "secret123" })).id);
  soyaId = (await prisma.food.findUniqueOrThrow({ where: { seedKey: "soya-chunks" } })).id;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const purchase = (over: Partial<Parameters<typeof createPurchase>[1]> = {}) => ({
  productName: "Soya chunks 1 kg",
  category: "PROTEIN" as const,
  quantity: 1000,
  unit: "G" as const,
  price: 180,
  purchasedOn: fromDateKey("2026-12-05"),
  foodId: soyaId,
  ...over,
});

describe("budget", () => {
  it("records purchases by month and computes protein value from linked foods", async () => {
    await createPurchase(alice, purchase());
    await createPurchase(alice, purchase({ productName: "Vegetables", category: "VEGETABLES", foodId: null, quantity: 2, unit: "SERVING", price: 120 }));
    await createPurchase(alice, purchase({ purchasedOn: fromDateKey("2026-11-28"), price: 170 }));

    const dec = await getMonthPurchases(alice, DEC);
    expect(dec.map((p) => p.price).sort()).toEqual([120, 180]);
    expect((await listPurchases(alice, DEC)).total).toBe(2);

    const value = await getProteinValue(alice, fromDateKey("2026-12-11"));
    expect(value).toHaveLength(1);
    // 350 for 1040 g protein over the two linked purchases.
    expect(value[0]).toMatchObject({ name: "Soya chunks (dry)", purchases: 2, totalSpent: 350, costPerGramProtein: 0.34 });
  });

  it("only links foods the user can see", async () => {
    const privateFood = await createCustomFood(
      alice,
      customFoodSchema.parse({ name: "Alice's mix", category: "OTHER", dietType: "VEG", basis: "PER_100G", servingSize: 100, calories: 100, proteinG: 5, carbsG: 10, fatG: 2 }),
    );
    await expect(createPurchase(bob, purchase({ foodId: privateFood.id }))).rejects.toThrow(FoodNotFoundError);
  });

  it("scopes edits and deletes to the owner", async () => {
    const [p] = (await listPurchases(alice, DEC)).items;
    await expect(updatePurchase(bob, p.id, purchase({ price: 1 }))).rejects.toThrow(PurchaseNotFoundError);
    await expect(deletePurchase(bob, p.id)).rejects.toThrow(PurchaseNotFoundError);
    await updatePurchase(alice, p.id, purchase({ productName: p.productName, price: 200 }));
    expect((await getMonthPurchases(alice, DEC)).find((x) => x.id === p.id)?.price).toBe(200);
    await deletePurchase(alice, p.id);
    expect((await listPurchases(bob, DEC)).total).toBe(0);
  });

  it("uses the profile default until a month has its own budget", async () => {
    expect(await getMonthBudget(alice, DEC, 5000)).toEqual({ amount: 5000, isSet: false });
    await setMonthBudget(alice, DEC, 4500);
    expect(await getMonthBudget(alice, DEC, 5000)).toEqual({ amount: 4500, isSet: true });
    expect((await getMonthBudget(bob, DEC, 5000)).isSet).toBe(false);
  });

  it("updates the current month when the default budget changes in Settings", async () => {
    const carol = track((await createUser({ name: "Carol", email: uniqueEmail(), password: "secret123" })).id);
    const values = onboardingSchema.parse({
      name: "Carol", age: 25, gender: null, heightCm: 175, currentWeightKg: 52, targetWeightKg: 60, activityLevel: "MODERATE",
      workoutsPerWeek: 3, dietaryPreference: "VEGETARIAN", monthlyFoodBudget: 5000, mealsPerDay: 4, country: "India", currency: "INR",
    });
    await completeOnboarding(carol, values, "Asia/Kolkata");
    const month = await prisma.monthlyBudget.findFirstOrThrow({ where: { userId: carol } });
    await updateProfileSettings(carol, { ...values, monthlyFoodBudget: 7000, timezone: "Asia/Kolkata" });
    expect(Number((await prisma.monthlyBudget.findUniqueOrThrow({ where: { id: month.id } })).amount)).toBe(7000);
  });

  it("rejects negative prices in the database", async () => {
    await expect(createPurchase(alice, purchase({ price: -5 }))).rejects.toThrow();
  });
});

describe("journal", () => {
  const base = { date: fromDateKey("2026-12-10"), mealTime: "13:00", foods: "rajma, rice", appetite: 4, fullness: 4, energy: 2, tolerance: "POOR" as const };

  it("stores, lists, edits and deletes entries for the owner only", async () => {
    const { id } = await createJournalEntry(alice, base);
    await createJournalEntry(alice, { ...base, mealTime: "08:00", foods: "oats", tolerance: "GOOD", energy: 4 });
    const list = await listJournalEntries(alice);
    expect(list.items.map((e) => e.mealTime)).toEqual(["13:00", "08:00"]);

    await expect(updateJournalEntry(bob, id, { ...base, foods: "hacked" })).rejects.toThrow(JournalEntryNotFoundError);
    await expect(deleteJournalEntry(bob, id)).rejects.toThrow(JournalEntryNotFoundError);
    expect((await listJournalEntries(bob)).total).toBe(0);

    await updateJournalEntry(alice, id, { ...base, notes: "felt heavy" });
    expect((await listJournalEntries(alice)).items[0].notes).toBe("felt heavy");
  });

  it("computes patterns from the last 30 days only", async () => {
    for (let i = 0; i < 4; i++) await createJournalEntry(alice, { ...base, date: fromDateKey("2026-12-0" + (i + 2)), tolerance: i % 2 ? "GOOD" : "POOR" });
    await createJournalEntry(alice, { ...base, date: fromDateKey("2026-09-01") });
    const p = await getJournalPatterns(alice, fromDateKey("2026-12-11"));
    expect(p.count).toBe(6);
    expect(p.enoughData).toBe(true);
    expect(p.notedWithPoor[0]?.food).toBe("rajma");
  });

  it("enforces scales and time format in the database", async () => {
    await expect(createJournalEntry(alice, { ...base, energy: 9 })).rejects.toThrow();
    await expect(createJournalEntry(alice, { ...base, mealTime: "25:00" })).rejects.toThrow();
  });
});
