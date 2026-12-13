import type { ActivityLevel } from "@/lib/generated/prisma/enums";

/**
 * Defaults for the daily target formula. Users can override calorieSurplus and proteinPerKg
 * in Settings, or override the final targets directly.
 */
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  SEDENTARY: "Sedentary (desk job, little exercise)",
  LIGHT: "Light (exercise 1-3 days/week)",
  MODERATE: "Moderate (exercise 3-5 days/week)",
  ACTIVE: "Active (exercise 6-7 days/week)",
  VERY_ACTIVE: "Very active (physical job or twice-daily training)",
};

export const NUTRITION_DEFAULTS = {
  /** kcal added on top of maintenance for a lean bulk */
  calorieSurplus: 400,
  /** grams of protein per kg of current body weight */
  proteinPerKg: 1.8,
  /** share of calories from fat */
  fatCalorieShare: 0.25,
  minCalorieSurplus: 0,
  maxCalorieSurplus: 1000,
  minProteinPerKg: 0.8,
  maxProteinPerKg: 3,
} as const;

/** Mifflin-St Jeor sex constant. Unspecified/other uses the midpoint of the two published constants. */
export const BMR_SEX_CONSTANT = {
  MALE: 5,
  FEMALE: -161,
  UNSPECIFIED: -78,
} as const;

export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;
