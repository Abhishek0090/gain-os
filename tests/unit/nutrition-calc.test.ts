import { describe, expect, it } from "vitest";
import {
  caloriesFromMacros,
  computeNutrition,
  isUnitSupported,
  normalizeFoodName,
  resolveGrams,
  searchTokens,
  UnitNotSupportedError,
  UNITS_FOR_BASIS,
} from "@/lib/services/nutrition-calc";
import { customFoodSchema, addFoodEntrySchema } from "@/lib/validations/food";

const paneer = { basis: "PER_100G" as const, servingSize: 100, calories: 265, proteinG: 18.3, carbsG: 1.2, fatG: 20.8 };
const milk = { basis: "PER_100ML" as const, servingSize: 250, calories: 58, proteinG: 3.1, carbsG: 4.7, fatG: 3.0 };
const roti = { basis: "PER_PIECE" as const, servingSize: 40, calories: 100, proteinG: 3.5, carbsG: 21, fatG: 0.5 };
const whey = { basis: "PER_SERVING" as const, servingSize: 30, calories: 120, proteinG: 24, carbsG: 3, fatG: 1.5 };

describe("computeNutrition", () => {
  it("scales per-100 g foods by weight", () => {
    expect(computeNutrition(paneer, 150, "G")).toEqual({ grams: 150, calories: 397.5, proteinG: 27.5, carbsG: 1.8, fatG: 31.2 });
  });

  it("treats a serving of a per-100 food as its usual portion", () => {
    expect(computeNutrition(milk, 1, "SERVING")).toEqual({ grams: 250, calories: 145, proteinG: 7.8, carbsG: 11.8, fatG: 7.5 });
    expect(computeNutrition(milk, 200, "ML").calories).toBe(116);
  });

  it("multiplies per-piece foods and converts grams back to pieces", () => {
    expect(computeNutrition(roti, 3, "PIECE")).toEqual({ grams: 120, calories: 300, proteinG: 10.5, carbsG: 63, fatG: 1.5 });
    expect(computeNutrition(roti, 20, "G").calories).toBe(50);
  });

  it("handles fractional servings", () => {
    expect(computeNutrition(whey, 1.5, "SERVING")).toMatchObject({ grams: 45, calories: 180, proteinG: 36 });
    expect(computeNutrition(whey, 15, "G").proteinG).toBe(12);
  });

  it("rejects units the basis can't convert", () => {
    expect(() => computeNutrition(paneer, 1, "PIECE")).toThrow(UnitNotSupportedError);
    expect(() => computeNutrition(milk, 100, "G")).toThrow(UnitNotSupportedError);
    expect(() => resolveGrams(roti, 1, "ML")).toThrow(UnitNotSupportedError);
  });

  it("rejects non-positive or non-finite quantities", () => {
    expect(() => computeNutrition(paneer, 0, "G")).toThrow(RangeError);
    expect(() => computeNutrition(paneer, -5, "G")).toThrow(RangeError);
    expect(() => computeNutrition(paneer, Number.NaN, "G")).toThrow(RangeError);
  });

  it("offers a natural default unit first for every basis", () => {
    expect(UNITS_FOR_BASIS.PER_100G[0]).toBe("G");
    expect(UNITS_FOR_BASIS.PER_100ML[0]).toBe("ML");
    expect(UNITS_FOR_BASIS.PER_PIECE[0]).toBe("PIECE");
    expect(isUnitSupported("PER_SERVING", "G")).toBe(true);
  });
});

describe("helpers", () => {
  it("normalises names for search", () => {
    expect(normalizeFoodName("Curd / Dahi (whole milk)")).toBe("curd dahi whole milk");
    expect(normalizeFoodName("  Crème   Brûlée ")).toBe("creme brulee");
    expect(searchTokens("Toor  DAL!")).toEqual(["toor", "dal"]);
    expect(searchTokens("   ")).toEqual([]);
  });

  it("computes 4/4/9 energy from macros", () => {
    expect(caloriesFromMacros({ proteinG: 10, carbsG: 10, fatG: 10 })).toBe(170);
  });
});

describe("food validation", () => {
  const base = { name: "Homemade poha", category: "GRAINS", dietType: "VEG", basis: "PER_100G", servingSize: 180, calories: 130, proteinG: 2.6, carbsG: 25, fatG: 2.4 };

  it("accepts a valid custom food and drops empty optionals", () => {
    const v = customFoodSchema.parse({ ...base, fiberG: "", servingLabel: "  ", source: "" });
    expect(v.fiberG).toBeUndefined();
    expect(v.servingLabel).toBeUndefined();
    expect(v.source).toBeUndefined();
  });

  it("rejects macros that weigh more than 100 g per 100 g", () => {
    const r = customFoodSchema.safeParse({ ...base, proteinG: 60, carbsG: 50 });
    expect(r.success).toBe(false);
  });

  it("rejects macros heavier than one piece", () => {
    const r = customFoodSchema.safeParse({ ...base, basis: "PER_PIECE", servingSize: 10, proteinG: 8, carbsG: 5 });
    expect(r.success).toBe(false);
  });

  it("rejects negative values and zero serving size", () => {
    expect(customFoodSchema.safeParse({ ...base, fatG: -1 }).success).toBe(false);
    expect(customFoodSchema.safeParse({ ...base, servingSize: 0 }).success).toBe(false);
  });

  it("validates diary entries", () => {
    expect(addFoodEntrySchema.safeParse({ date: "2026-12-11", mealType: "LUNCH", foodId: "abc", quantity: "150", unit: "G" }).success).toBe(true);
    expect(addFoodEntrySchema.safeParse({ date: "11/12/2026", mealType: "LUNCH", foodId: "abc", quantity: 1, unit: "G" }).success).toBe(false);
    expect(addFoodEntrySchema.safeParse({ date: "2026-12-11", mealType: "BRUNCH", foodId: "abc", quantity: 1, unit: "G" }).success).toBe(false);
    expect(addFoodEntrySchema.safeParse({ date: "2026-12-11", mealType: "LUNCH", foodId: "abc", quantity: 0, unit: "G" }).success).toBe(false);
  });
});
