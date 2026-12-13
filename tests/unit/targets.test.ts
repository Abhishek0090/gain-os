import { describe, expect, it } from "vitest";
import { calculateBmi, calculateBmr, calculateDailyTargets } from "@/lib/services/targets";

describe("calculateBmr (Mifflin-St Jeor)", () => {
  it("uses +5 for male", () => {
    // 10*70 + 6.25*175 - 5*25 + 5 = 1673.75
    expect(calculateBmr({ age: 25, gender: "MALE", heightCm: 175, weightKg: 70 })).toBeCloseTo(1673.75);
  });

  it("uses -161 for female", () => {
    // 10*55 + 6.25*160 - 5*30 - 161 = 1239
    expect(calculateBmr({ age: 30, gender: "FEMALE", heightCm: 160, weightKg: 55 })).toBeCloseTo(1239);
  });

  it("uses the midpoint constant when gender is not given", () => {
    const male = calculateBmr({ age: 25, gender: "MALE", heightCm: 175, weightKg: 52 });
    const female = calculateBmr({ age: 25, gender: "FEMALE", heightCm: 175, weightKg: 52 });
    const neutral = calculateBmr({ age: 25, gender: null, heightCm: 175, weightKg: 52 });
    expect(neutral).toBeCloseTo((male + female) / 2);
  });
});

describe("calculateDailyTargets", () => {
  const demo = { age: 25, heightCm: 175, weightKg: 52, activityLevel: "MODERATE" as const };

  it("matches the hand-calculated demo profile", () => {
    // BMR = 520 + 1093.75 - 125 - 78 = 1410.75; x1.55 = 2186.66; +400 = 2586.66 -> 2590
    const t = calculateDailyTargets(demo);
    expect(t.bmr).toBe(1411);
    expect(t.maintenance).toBe(2187);
    expect(t.calories).toBe(2590);
    expect(t.proteinG).toBe(94); // 1.8 * 52 = 93.6
    expect(t.fatG).toBe(72); // 25% of 2590 / 9 = 71.9
    // (2590 - 94*4 - 72*9) / 4 = 391.5 -> 392
    expect(t.carbsG).toBe(392);
  });

  it("macro calories add up to the calorie target within rounding", () => {
    const t = calculateDailyTargets(demo);
    const fromMacros = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9;
    expect(Math.abs(fromMacros - t.calories)).toBeLessThanOrEqual(10);
  });

  it("respects a custom surplus and protein ratio", () => {
    const base = calculateDailyTargets(demo);
    const custom = calculateDailyTargets({ ...demo, calorieSurplus: 600, proteinPerKg: 2.2 });
    expect(custom.calories - base.calories).toBe(200);
    expect(custom.proteinG).toBe(Math.round(2.2 * 52));
  });

  it("increases calories with activity", () => {
    const sedentary = calculateDailyTargets({ ...demo, activityLevel: "SEDENTARY" });
    const active = calculateDailyTargets({ ...demo, activityLevel: "VERY_ACTIVE" });
    expect(active.calories).toBeGreaterThan(sedentary.calories);
  });

  it("never returns negative carbs", () => {
    const t = calculateDailyTargets({ ...demo, calorieSurplus: 0, proteinPerKg: 3, activityLevel: "SEDENTARY", weightKg: 300 });
    expect(t.carbsG).toBeGreaterThanOrEqual(0);
  });
});

describe("calculateBmi", () => {
  it("computes kg/m^2 to one decimal", () => {
    expect(calculateBmi(52, 175)).toBe(17);
    expect(calculateBmi(70, 180)).toBe(21.6);
  });
});
