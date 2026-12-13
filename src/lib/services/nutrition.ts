import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { MealType, QuantityUnit } from "@/lib/generated/prisma/enums";
import { MEAL_LABELS, MEAL_ORDER } from "@/lib/config/food";
import type { FoodNutritionBasis } from "./nutrition-calc";

export { MEAL_LABELS, MEAL_ORDER };

export type MacroTotals = { calories: number; proteinG: number; carbsG: number; fatG: number };

export type DayMeal = {
  type: MealType;
  label: string;
  totals: MacroTotals;
  items: DayEntry[];
};

export type DayEntry = {
  id: string;
  name: string;
  quantity: number;
  unit: QuantityUnit;
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** The food's current per-basis values, used to preview edits. */
  food: FoodNutritionBasis & { id: string; servingLabel: string | null; archived: boolean };
};

export const ZERO_TOTALS: MacroTotals = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };

export function sumTotals(rows: MacroTotals[]): MacroTotals {
  return rows.reduce(
    (acc, r) => ({
      calories: acc.calories + r.calories,
      proteinG: acc.proteinG + r.proteinG,
      carbsG: acc.carbsG + r.carbsG,
      fatG: acc.fatG + r.fatG,
    }),
    ZERO_TOTALS,
  );
}

/** Every meal slot for one day, with logged entries (snapshot macros) and per-slot totals. */
export async function getDayNutrition(userId: string, date: Date) {
  const meals = await prisma.meal.findMany({
    where: { userId, date },
    select: {
      type: true,
      entries: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          quantity: true,
          unit: true,
          grams: true,
          calories: true,
          proteinG: true,
          carbsG: true,
          fatG: true,
          food: {
            select: {
              id: true,
              name: true,
              basis: true,
              servingSize: true,
              servingLabel: true,
              calories: true,
              proteinG: true,
              carbsG: true,
              fatG: true,
              archivedAt: true,
            },
          },
        },
      },
    },
  });

  const byType = new Map(meals.map((m) => [m.type, m.entries]));
  const slots: DayMeal[] = MEAL_ORDER.map((type) => {
    const entries = byType.get(type) ?? [];
    return {
      type,
      label: MEAL_LABELS[type],
      totals: sumTotals(entries),
      items: entries.map(({ food: { archivedAt, name, ...food }, ...e }) => ({
        ...e,
        name,
        food: { ...food, archived: archivedAt !== null },
      })),
    };
  });

  return { meals: slots, totals: sumTotals(slots.map((s) => s.totals)), entryCount: slots.reduce((n, s) => n + s.items.length, 0) };
}
