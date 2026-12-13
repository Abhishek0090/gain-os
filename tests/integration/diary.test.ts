import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { createUser } from "@/lib/services/users";
import { addFoodEntry, deleteFoodEntry, EntryNotFoundError, getDailyTotals, updateFoodEntry } from "@/lib/services/diary";
import { archiveCustomFood, createCustomFood, FoodNotFoundError, searchFoods, updateCustomFood } from "@/lib/services/foods";
import { getDayNutrition } from "@/lib/services/nutrition";
import { UnitNotSupportedError } from "@/lib/services/nutrition-calc";
import { customFoodSchema } from "@/lib/validations/food";
import { addDays, fromDateKey } from "@/lib/dates";
import { cleanup, track, uniqueEmail } from "./helpers";

const DAY = fromDateKey("2026-11-20");
let alice: string;
let bob: string;
let paneerId: string;

const poha = customFoodSchema.parse({
  name: "Alice's poha",
  category: "GRAINS",
  dietType: "VEG",
  basis: "PER_100G",
  servingSize: 180,
  calories: 130,
  proteinG: 2.6,
  carbsG: 25,
  fatG: 2.4,
});

beforeAll(async () => {
  alice = track((await createUser({ name: "Alice", email: uniqueEmail(), password: "secret123" })).id);
  bob = track((await createUser({ name: "Bob", email: uniqueEmail(), password: "secret123" })).id);
  const paneer = await prisma.food.findUniqueOrThrow({ where: { seedKey: "paneer" } });
  paneerId = paneer.id;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("food search", () => {
  it("finds catalogue foods by any word in the name", async () => {
    const res = await searchFoods(alice, { q: "dahi" });
    expect(res.items.map((f) => f.name)).toContain("Curd / dahi (whole milk)");
    const multi = await searchFoods(alice, { q: "dal toor" });
    expect(multi.items[0]?.name).toMatch(/Toor dal/);
  });

  it("paginates", async () => {
    const page1 = await searchFoods(alice, { pageSize: 5, page: 1 });
    const page2 = await searchFoods(alice, { pageSize: 5, page: 2 });
    expect(page1.items).toHaveLength(5);
    expect(page1.pageCount).toBeGreaterThan(1);
    expect(page2.items[0]?.id).not.toBe(page1.items[0]?.id);
  });

  it("shows custom foods only to their owner", async () => {
    const food = await createCustomFood(alice, poha);
    expect(food.isCustom).toBe(true);
    expect(food.verified).toBe(false);
    expect((await searchFoods(alice, { q: "alice poha" })).items.map((f) => f.id)).toContain(food.id);
    expect((await searchFoods(bob, { q: "alice poha" })).total).toBe(0);
    expect((await searchFoods(alice, { scope: "mine" })).items.every((f) => f.isCustom)).toBe(true);
  });
});

describe("diary", () => {
  it("logs food with server-computed nutrition and per-meal totals", async () => {
    await addFoodEntry(alice, { date: DAY, mealType: "LUNCH", foodId: paneerId, quantity: 150, unit: "G" });
    const day = await getDayNutrition(alice, DAY);
    const lunch = day.meals.find((m) => m.type === "LUNCH")!;
    expect(lunch.items).toHaveLength(1);
    expect(lunch.items[0]).toMatchObject({ name: "Paneer", grams: 150, calories: 397.5, proteinG: 27.5 });
    expect(day.totals.calories).toBe(397.5);
    expect(day.meals.find((m) => m.type === "BREAKFAST")!.items).toHaveLength(0);
  });

  it("refuses units the food can't convert", async () => {
    await expect(addFoodEntry(alice, { date: DAY, mealType: "LUNCH", foodId: paneerId, quantity: 1, unit: "PIECE" })).rejects.toThrow(UnitNotSupportedError);
  });

  it("edits quantity and moves an entry between meals", async () => {
    const created = await addFoodEntry(alice, { date: DAY, mealType: "BREAKFAST", foodId: paneerId, quantity: 100, unit: "G" });
    await updateFoodEntry(alice, { entryId: created.id, mealType: "DINNER", quantity: 50, unit: "G" });
    const day = await getDayNutrition(alice, DAY);
    expect(day.meals.find((m) => m.type === "BREAKFAST")!.items).toHaveLength(0);
    expect(day.meals.find((m) => m.type === "DINNER")!.items[0]).toMatchObject({ quantity: 50, calories: 132.5 });
    // The emptied breakfast slot is cleaned up.
    expect(await prisma.meal.count({ where: { userId: alice, date: DAY, type: "BREAKFAST" } })).toBe(0);
  });

  it("deletes entries and keeps totals in step", async () => {
    const created = await addFoodEntry(alice, { date: DAY, mealType: "SNACK", foodId: paneerId, quantity: 10, unit: "G" });
    const before = (await getDayNutrition(alice, DAY)).totals.calories;
    await deleteFoodEntry(alice, created.id);
    expect((await getDayNutrition(alice, DAY)).totals.calories).toBeCloseTo(before - 26.5, 5);
  });

  it("never lets one user touch another user's entries or foods", async () => {
    const entry = await addFoodEntry(alice, { date: DAY, mealType: "SNACK", foodId: paneerId, quantity: 20, unit: "G" });
    await expect(updateFoodEntry(bob, { entryId: entry.id, mealType: "SNACK", quantity: 999, unit: "G" })).rejects.toThrow(EntryNotFoundError);
    await expect(deleteFoodEntry(bob, entry.id)).rejects.toThrow(EntryNotFoundError);

    const aliceFood = await createCustomFood(alice, { ...poha, name: "Private recipe" });
    await expect(addFoodEntry(bob, { date: DAY, mealType: "LUNCH", foodId: aliceFood.id, quantity: 100, unit: "G" })).rejects.toThrow(FoodNotFoundError);
    await expect(updateCustomFood(bob, aliceFood.id, poha)).rejects.toThrow(FoodNotFoundError);
    await expect(archiveCustomFood(bob, aliceFood.id)).rejects.toThrow(FoodNotFoundError);
    expect((await getDayNutrition(bob, DAY)).entryCount).toBe(0);
  });

  it("keeps logged history when a custom food is edited or removed", async () => {
    const food = await createCustomFood(alice, { ...poha, name: "Changing recipe" });
    const d = addDays(DAY, -1);
    await addFoodEntry(alice, { date: d, mealType: "BREAKFAST", foodId: food.id, quantity: 100, unit: "G" });

    await updateCustomFood(alice, food.id, { ...poha, name: "Changing recipe", calories: 999 });
    const afterEdit = await getDayNutrition(alice, d);
    expect(afterEdit.totals.calories).toBe(130);

    await archiveCustomFood(alice, food.id);
    expect((await searchFoods(alice, { q: "changing recipe" })).total).toBe(0);
    expect((await getDayNutrition(alice, d)).meals[0].items[0]).toMatchObject({ name: "Changing recipe", calories: 130 });
    await expect(addFoodEntry(alice, { date: d, mealType: "LUNCH", foodId: food.id, quantity: 1, unit: "G" })).rejects.toThrow(FoodNotFoundError);
  });

  it("reports daily totals for a range including empty days", async () => {
    const days = await getDailyTotals(alice, addDays(DAY, -3), DAY);
    expect(days).toHaveLength(4);
    expect(days.at(-1)!.logged).toBe(true);
    expect(days[0].logged).toBe(false);
    expect(days[0].calories).toBe(0);
  });

  it("enforces positive quantities in the database too", async () => {
    const meal = await prisma.meal.findFirstOrThrow({ where: { userId: alice } });
    await expect(
      prisma.foodEntry.create({
        data: { userId: alice, mealId: meal.id, foodId: paneerId, quantity: -1, unit: "G", grams: -1, calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      }),
    ).rejects.toThrow();
  });
});
