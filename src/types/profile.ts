import type { ActivityLevel, DietaryPreference, Gender } from "@/lib/generated/prisma/enums";

/** Plain-number profile safe to pass to Client Components (no Prisma Decimal). */
export type Profile = {
  id: string;
  userId: string;
  age: number;
  gender: Gender | null;
  heightCm: number;
  startWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  workoutsPerWeek: number;
  dietaryPreference: DietaryPreference;
  monthlyFoodBudget: number;
  mealsPerDay: number;
  country: string;
  currency: string;
  timezone: string;
  calorieSurplus: number;
  proteinPerKg: number;
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  targetsOverridden: boolean;
};
