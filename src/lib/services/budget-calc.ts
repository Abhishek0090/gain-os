import type { FoodCategory, QuantityUnit } from "@/lib/generated/prisma/enums";
import { computeNutrition, isUnitSupported, type FoodNutritionBasis } from "./nutrition-calc";

/**
 * Pure budget maths. Value figures (cost per serving, per gram of protein) are only produced when a
 * purchase is linked to a food and its unit converts to grams; otherwise they are null, never guessed.
 */

export type PurchaseValue = {
  grams: number;
  servings: number;
  proteinG: number;
  calories: number;
  costPerServing: number;
  /** null when the food has no protein. */
  costPerGramProtein: number | null;
  costPer100Kcal: number | null;
};

export function purchaseValue(food: FoodNutritionBasis, quantity: number, unit: QuantityUnit, price: number): PurchaseValue | null {
  if (!(quantity > 0) || !(price >= 0) || !isUnitSupported(food.basis, unit)) return null;
  const n = computeNutrition(food, quantity, unit);
  const servings = n.grams / food.servingSize;
  if (!(servings > 0)) return null;
  return {
    grams: n.grams,
    servings: Math.round(servings * 10) / 10,
    proteinG: n.proteinG,
    calories: n.calories,
    costPerServing: round2(price / servings),
    costPerGramProtein: n.proteinG > 0 ? round2(price / n.proteinG) : null,
    costPer100Kcal: n.calories > 0 ? round2((price / n.calories) * 100) : null,
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export type ValueRow = {
  foodId: string;
  name: string;
  purchases: number;
  totalSpent: number;
  totalProteinG: number;
  costPerServing: number;
  costPerGramProtein: number | null;
};

/** Combines a food's purchases: totals first, then ratios, so a big cheap pack outweighs a small dear one. */
export function valueByFood(
  rows: { foodId: string; name: string; food: FoodNutritionBasis; quantity: number; unit: QuantityUnit; price: number }[],
): ValueRow[] {
  const acc = new Map<string, { name: string; purchases: number; spent: number; protein: number; servings: number }>();
  for (const r of rows) {
    const v = purchaseValue(r.food, r.quantity, r.unit, r.price);
    if (!v) continue;
    const a = acc.get(r.foodId) ?? { name: r.name, purchases: 0, spent: 0, protein: 0, servings: 0 };
    a.purchases += 1;
    a.spent += r.price;
    a.protein += v.proteinG;
    a.servings += v.grams / r.food.servingSize;
    acc.set(r.foodId, a);
  }
  return [...acc.entries()]
    .map(([foodId, a]) => ({
      foodId,
      name: a.name,
      purchases: a.purchases,
      totalSpent: round2(a.spent),
      totalProteinG: Math.round(a.protein),
      costPerServing: round2(a.spent / a.servings),
      costPerGramProtein: a.protein > 0 ? round2(a.spent / a.protein) : null,
    }))
    .sort((x, y) => (x.costPerGramProtein ?? Infinity) - (y.costPerGramProtein ?? Infinity));
}

export function spendByCategory(rows: { category: FoodCategory; price: number }[]) {
  const total = rows.reduce((n, r) => n + r.price, 0);
  const map = new Map<FoodCategory, number>();
  for (const r of rows) map.set(r.category, (map.get(r.category) ?? 0) + r.price);
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount: round2(amount), share: total > 0 ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Month-to-date pace. For the current month the average uses days elapsed; for a past month, all days.
 * The projection is only offered for the current month and only once something was bought.
 */
export function monthPace(input: { spent: number; budget: number; daysInMonth: number; daysElapsed: number; isCurrentMonth: boolean }) {
  const days = input.isCurrentMonth ? Math.max(1, input.daysElapsed) : input.daysInMonth;
  const dailyAverage = input.spent > 0 ? round2(input.spent / days) : null;
  const projected = input.isCurrentMonth && input.spent > 0 ? Math.round((input.spent / days) * input.daysInMonth) : null;
  const remaining = round2(input.budget - input.spent);
  const daysLeft = input.isCurrentMonth ? input.daysInMonth - input.daysElapsed + 1 : 0;
  return {
    dailyAverage,
    projected,
    remaining,
    dailyBudget: input.budget > 0 ? round2(input.budget / input.daysInMonth) : null,
    /** What is left to spend per remaining day, including today. */
    dailyAllowanceLeft: input.isCurrentMonth && daysLeft > 0 ? round2(Math.max(0, remaining) / daysLeft) : null,
    usedShare: input.budget > 0 ? input.spent / input.budget : null,
  };
}

/** Cumulative spend per day of the month, for the pace chart. Days after `throughDay` are omitted. */
export function cumulativeByDay(rows: { day: number; price: number }[], throughDay: number) {
  const perDay = new Array(throughDay + 1).fill(0) as number[];
  for (const r of rows) if (r.day >= 1 && r.day <= throughDay) perDay[r.day] += r.price;
  let running = 0;
  return Array.from({ length: throughDay }, (_, i) => {
    running += perDay[i + 1];
    return { day: i + 1, spent: round2(running) };
  });
}
