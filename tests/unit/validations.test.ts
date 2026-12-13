import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { onboardingSchema, targetSettingsSchema } from "@/lib/validations/profile";

describe("registerSchema", () => {
  const valid = { name: "Asha", email: " Asha@Example.com ", password: "secret123", confirmPassword: "secret123" };

  it("normalises email", () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe("asha@example.com");
  });

  it("requires matching passwords", () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
  });

  it("rejects weak passwords", () => {
    expect(registerSchema.safeParse({ ...valid, password: "short1", confirmPassword: "short1" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, password: "lettersonly", confirmPassword: "lettersonly" }).success).toBe(false);
  });

  it("login accepts any non-empty password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("onboardingSchema", () => {
  const demo = {
    name: "Demo",
    age: 25,
    gender: null,
    heightCm: 175,
    currentWeightKg: 52,
    targetWeightKg: 60,
    activityLevel: "MODERATE",
    workoutsPerWeek: 3,
    dietaryPreference: "EGGETARIAN",
    monthlyFoodBudget: 6000,
    mealsPerDay: 4,
    country: "India",
    currency: "inr",
  };

  it("accepts the demo profile and uppercases currency", () => {
    const r = onboardingSchema.parse(demo);
    expect(r.currency).toBe("INR");
  });

  it("requires target weight above current weight", () => {
    const r = onboardingSchema.safeParse({ ...demo, targetWeightKg: 50 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["targetWeightKg"]);
  });

  it("rejects NaN from empty number inputs", () => {
    expect(onboardingSchema.safeParse({ ...demo, age: Number.NaN }).success).toBe(false);
  });

  it("enforces ranges matching the database constraints", () => {
    expect(onboardingSchema.safeParse({ ...demo, age: 12 }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...demo, heightCm: 260 }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...demo, mealsPerDay: 2.5 }).success).toBe(false);
  });
});

describe("targetSettingsSchema", () => {
  it("bounds surplus and protein ratio", () => {
    const base = { calorieSurplus: 400, proteinPerKg: 1.8, targetsOverridden: false, calorieTarget: 2600, proteinTargetG: 94, carbsTargetG: 390, fatTargetG: 72 };
    expect(targetSettingsSchema.safeParse(base).success).toBe(true);
    expect(targetSettingsSchema.safeParse({ ...base, calorieSurplus: 1500 }).success).toBe(false);
    expect(targetSettingsSchema.safeParse({ ...base, proteinPerKg: 4 }).success).toBe(false);
  });
});
