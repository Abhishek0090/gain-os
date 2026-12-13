import type { QuantityUnit, ServingBasis } from "@/lib/generated/prisma/enums";

/**
 * Pure nutrition maths shared by the server (authoritative snapshot on save) and the client
 * (live preview). Values are stored per 100 g/ml or per piece/serving; quantities can be entered
 * in any unit that the basis can convert.
 */

export type FoodNutritionBasis = {
  basis: ServingBasis;
  /** Grams or ml in one piece/serving (or the default portion for per-100 foods). */
  servingSize: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type Nutrition = { grams: number; calories: number; proteinG: number; carbsG: number; fatG: number };

/** Units offered for each basis. The first entry is the natural default. */
export const UNITS_FOR_BASIS: Record<ServingBasis, QuantityUnit[]> = {
  PER_100G: ["G", "SERVING"],
  PER_100ML: ["ML", "SERVING"],
  PER_PIECE: ["PIECE", "G"],
  PER_SERVING: ["SERVING", "G"],
};

export const UNIT_LABELS: Record<QuantityUnit, string> = { G: "g", ML: "ml", PIECE: "piece", SERVING: "serving" };

export const BASIS_LABELS: Record<ServingBasis, string> = {
  PER_100G: "per 100 g",
  PER_100ML: "per 100 ml",
  PER_PIECE: "per piece",
  PER_SERVING: "per serving",
};

export class UnitNotSupportedError extends Error {
  constructor(basis: ServingBasis, unit: QuantityUnit) {
    super(`Unit ${unit} is not supported for foods stored ${BASIS_LABELS[basis]}`);
    this.name = "UnitNotSupportedError";
  }
}

export function isUnitSupported(basis: ServingBasis, unit: QuantityUnit) {
  return UNITS_FOR_BASIS[basis].includes(unit);
}

/** Weight in grams (or ml) for a quantity in the given unit. */
export function resolveGrams(food: Pick<FoodNutritionBasis, "basis" | "servingSize">, quantity: number, unit: QuantityUnit): number {
  if (!isUnitSupported(food.basis, unit)) throw new UnitNotSupportedError(food.basis, unit);
  return unit === "PIECE" || unit === "SERVING" ? quantity * food.servingSize : quantity;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeNutrition(food: FoodNutritionBasis, quantity: number, unit: QuantityUnit): Nutrition {
  if (!(quantity > 0) || !Number.isFinite(quantity)) throw new RangeError("Quantity must be a positive number");
  const grams = resolveGrams(food, quantity, unit);
  const per100 = food.basis === "PER_100G" || food.basis === "PER_100ML";
  const factor = per100 ? grams / 100 : grams / food.servingSize;
  return {
    grams: round1(grams),
    calories: round1(food.calories * factor),
    proteinG: round1(food.proteinG * factor),
    carbsG: round1(food.carbsG * factor),
    fatG: round1(food.fatG * factor),
  };
}

/** Energy implied by the macros (4/4/9 kcal per g). Used to flag custom foods whose numbers don't add up. */
export function caloriesFromMacros(m: { proteinG: number; carbsG: number; fatG: number }) {
  return m.proteinG * 4 + m.carbsG * 4 + m.fatG * 9;
}

/** Lower-case, accent-free, punctuation-free name used for search. */
export function normalizeFoodName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function searchTokens(query: string): string[] {
  return normalizeFoodName(query).split(" ").filter(Boolean).slice(0, 6);
}
