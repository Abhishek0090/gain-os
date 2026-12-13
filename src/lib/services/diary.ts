import "server-only";
import { prisma } from "@/lib/db/prisma";
import { addDays } from "@/lib/dates";
import { computeNutrition } from "./nutrition-calc";
import { getLoggableFood } from "./foods";
import type { MealType, QuantityUnit } from "@/lib/generated/prisma/enums";

export class EntryNotFoundError extends Error {
  constructor() {
    super("Entry not found");
    this.name = "EntryNotFoundError";
  }
}

/** Logs a food to a meal slot. Nutrition is computed here from the stored food, never taken from the client. */
export async function addFoodEntry(
  userId: string,
  input: { date: Date; mealType: MealType; foodId: string; quantity: number; unit: QuantityUnit },
) {
  const food = await getLoggableFood(userId, input.foodId);
  const n = computeNutrition(food, input.quantity, input.unit);

  return prisma.$transaction(async (tx) => {
    const meal = await tx.meal.upsert({
      where: { userId_date_type: { userId, date: input.date, type: input.mealType } },
      create: { userId, date: input.date, type: input.mealType },
      update: {},
      select: { id: true },
    });
    return tx.foodEntry.create({
      data: {
        userId,
        mealId: meal.id,
        foodId: food.id,
        quantity: input.quantity,
        unit: input.unit,
        ...n,
      },
      select: { id: true, calories: true, proteinG: true },
    });
  });
}

/**
 * Changes quantity, unit or meal slot. Recomputes from the food's current values, which is what
 * the user sees in the edit preview. A food archived since logging can still be edited.
 */
export async function updateFoodEntry(
  userId: string,
  input: { entryId: string; mealType: MealType; quantity: number; unit: QuantityUnit },
) {
  const entry = await prisma.foodEntry.findFirst({
    where: { id: input.entryId, userId },
    select: { id: true, mealId: true, food: true, meal: { select: { date: true, type: true } } },
  });
  if (!entry) throw new EntryNotFoundError();

  const n = computeNutrition(entry.food, input.quantity, input.unit);

  await prisma.$transaction(async (tx) => {
    let mealId = entry.mealId;
    if (input.mealType !== entry.meal.type) {
      const meal = await tx.meal.upsert({
        where: { userId_date_type: { userId, date: entry.meal.date, type: input.mealType } },
        create: { userId, date: entry.meal.date, type: input.mealType },
        update: {},
        select: { id: true },
      });
      mealId = meal.id;
    }
    await tx.foodEntry.update({
      where: { id: entry.id },
      data: { mealId, quantity: input.quantity, unit: input.unit, ...n },
    });
    if (mealId !== entry.mealId) await deleteMealIfEmpty(tx, entry.mealId);
  });
}

export async function deleteFoodEntry(userId: string, entryId: string) {
  await prisma.$transaction(async (tx) => {
    const entry = await tx.foodEntry.findFirst({ where: { id: entryId, userId }, select: { id: true, mealId: true } });
    if (!entry) throw new EntryNotFoundError();
    await tx.foodEntry.delete({ where: { id: entry.id } });
    await deleteMealIfEmpty(tx, entry.mealId);
  });
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function deleteMealIfEmpty(tx: Tx, mealId: string) {
  await tx.meal.deleteMany({ where: { id: mealId, notes: null, entries: { none: {} } } });
}

/** Calorie and protein totals for each day in [from, to], including days with nothing logged. */
export async function getDailyTotals(userId: string, from: Date, to: Date) {
  const meals = await prisma.meal.findMany({
    where: { userId, date: { gte: from, lte: to } },
    select: { date: true, entries: { select: { calories: true, proteinG: true } } },
  });
  const byDay = new Map<number, { calories: number; proteinG: number }>();
  for (const m of meals) {
    const key = m.date.getTime();
    const acc = byDay.get(key) ?? { calories: 0, proteinG: 0 };
    for (const e of m.entries) {
      acc.calories += e.calories;
      acc.proteinG += e.proteinG;
    }
    byDay.set(key, acc);
  }
  const days: { date: Date; calories: number; proteinG: number; logged: boolean }[] = [];
  for (let d = from; d.getTime() <= to.getTime(); d = addDays(d, 1)) {
    const t = byDay.get(d.getTime());
    days.push({ date: d, calories: t?.calories ?? 0, proteinG: t?.proteinG ?? 0, logged: !!t && (t.calories > 0 || t.proteinG > 0) });
  }
  return days;
}
