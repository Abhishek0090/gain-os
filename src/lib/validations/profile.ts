import { z } from "zod";
import { ActivityLevel, DietaryPreference, Gender } from "@/lib/generated/prisma/enums";
import { NUTRITION_DEFAULTS } from "@/lib/config/nutrition";

const num = (label: string, min: number, max: number) =>
  z.coerce
    .number<number>({ error: `Enter ${label}` })
    .refine(Number.isFinite, `Enter ${label}`)
    .min(min, `${capitalise(label)} must be at least ${min}`)
    .max(max, `${capitalise(label)} must be at most ${max}`);

const int = (label: string, min: number, max: number) => num(label, min, max).int(`${capitalise(label)} must be a whole number`);

/** Fields collected during onboarding. */
export const onboardingSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80),
    age: int("age", 13, 100),
    gender: z.enum(Gender).nullable().optional(),
    heightCm: num("height", 100, 250),
    currentWeightKg: num("current weight", 25, 300),
    targetWeightKg: num("target weight", 25, 300),
    activityLevel: z.enum(ActivityLevel, { error: "Choose an activity level" }),
    workoutsPerWeek: int("workouts per week", 0, 14),
    dietaryPreference: z.enum(DietaryPreference, { error: "Choose a dietary preference" }),
    monthlyFoodBudget: num("monthly budget", 0, 10_000_000),
    mealsPerDay: int("meals per day", 1, 10),
    country: z.string().trim().min(2).max(56).default("India"),
    currency: z.string().trim().length(3, "Use a 3-letter currency code").toUpperCase().default("INR"),
  })
  .refine((v) => v.targetWeightKg > v.currentWeightKg, {
    path: ["targetWeightKg"],
    message: "Target weight should be above your current weight",
  });

/** Formula inputs and optional manual targets, edited in Settings. */
export const targetSettingsSchema = z.object({
  calorieSurplus: int("calorie surplus", NUTRITION_DEFAULTS.minCalorieSurplus, NUTRITION_DEFAULTS.maxCalorieSurplus),
  proteinPerKg: num("protein per kg", NUTRITION_DEFAULTS.minProteinPerKg, NUTRITION_DEFAULTS.maxProteinPerKg),
  targetsOverridden: z.boolean(),
  calorieTarget: int("calorie target", 1000, 6000),
  proteinTargetG: int("protein target", 20, 400),
  carbsTargetG: int("carbs target", 0, 1000),
  fatTargetG: int("fat target", 0, 400),
});

/** Settings profile form: onboarding fields except current weight (that is logged on the Weight page). */
export const profileSettingsSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  age: int("age", 13, 100),
  gender: z.enum(Gender).nullable().optional(),
  heightCm: num("height", 100, 250),
  targetWeightKg: num("target weight", 25, 300),
  activityLevel: z.enum(ActivityLevel),
  workoutsPerWeek: int("workouts per week", 0, 14),
  dietaryPreference: z.enum(DietaryPreference),
  monthlyFoodBudget: num("monthly budget", 0, 10_000_000),
  mealsPerDay: int("meals per day", 1, 10),
  country: z.string().trim().min(2).max(56),
  currency: z.string().trim().length(3, "Use a 3-letter currency code").toUpperCase(),
  timezone: z.string().trim().min(1).max(64),
});

export type OnboardingInput = z.input<typeof onboardingSchema>;
export type OnboardingValues = z.output<typeof onboardingSchema>;
export type TargetSettingsInput = z.input<typeof targetSettingsSchema>;
export type TargetSettingsValues = z.output<typeof targetSettingsSchema>;
export type ProfileSettingsInput = z.input<typeof profileSettingsSchema>;
export type ProfileSettingsValues = z.output<typeof profileSettingsSchema>;

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
