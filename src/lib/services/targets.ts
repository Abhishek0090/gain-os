import type { ActivityLevel, Gender } from "@/lib/generated/prisma/enums";
import {
  ACTIVITY_MULTIPLIERS,
  BMR_SEX_CONSTANT,
  KCAL_PER_GRAM,
  NUTRITION_DEFAULTS,
} from "@/lib/config/nutrition";

export type TargetInput = {
  age: number;
  gender?: Gender | null;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  calorieSurplus?: number;
  proteinPerKg?: number;
};

export type DailyTargets = {
  bmr: number;
  maintenance: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

/** Basal metabolic rate, Mifflin-St Jeor (1990). */
export function calculateBmr({ age, gender, heightCm, weightKg }: Pick<TargetInput, "age" | "gender" | "heightCm" | "weightKg">): number {
  const sexConstant =
    gender === "MALE" ? BMR_SEX_CONSTANT.MALE : gender === "FEMALE" ? BMR_SEX_CONSTANT.FEMALE : BMR_SEX_CONSTANT.UNSPECIFIED;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + sexConstant;
}

/**
 * Estimated daily targets for a weight-gain phase.
 * calories = BMR x activity multiplier + surplus
 * protein  = proteinPerKg x body weight
 * fat      = fatCalorieShare of calories
 * carbs    = remaining calories
 * These are estimates, not prescriptions; the UI labels them as such.
 */
export function calculateDailyTargets(input: TargetInput): DailyTargets {
  const surplus = input.calorieSurplus ?? NUTRITION_DEFAULTS.calorieSurplus;
  const proteinPerKg = input.proteinPerKg ?? NUTRITION_DEFAULTS.proteinPerKg;

  const bmr = calculateBmr(input);
  const maintenance = bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];
  const calories = roundTo(maintenance + surplus, 10);

  const proteinG = Math.round(proteinPerKg * input.weightKg);
  const fatG = Math.round((calories * NUTRITION_DEFAULTS.fatCalorieShare) / KCAL_PER_GRAM.fat);
  const remaining = calories - proteinG * KCAL_PER_GRAM.protein - fatG * KCAL_PER_GRAM.fat;
  const carbsG = Math.max(0, Math.round(remaining / KCAL_PER_GRAM.carbs));

  return {
    bmr: Math.round(bmr),
    maintenance: Math.round(maintenance),
    calories,
    proteinG,
    carbsG,
    fatG,
  };
}

/** Body mass index (kg/m^2), one decimal place. */
export function calculateBmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

function roundTo(value: number, step: number) {
  return Math.round(value / step) * step;
}
