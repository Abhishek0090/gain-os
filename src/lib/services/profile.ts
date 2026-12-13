import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { UserProfile } from "@/lib/generated/prisma/client";
import { calculateDailyTargets } from "@/lib/services/targets";
import { startOfMonth, today } from "@/lib/dates";
import type { Profile } from "@/types/profile";
import type {
  OnboardingValues,
  ProfileSettingsValues,
  TargetSettingsValues,
} from "@/lib/validations/profile";

export function toProfile(p: UserProfile): Profile {
  return {
    id: p.id,
    userId: p.userId,
    age: p.age,
    gender: p.gender,
    heightCm: Number(p.heightCm),
    startWeightKg: Number(p.startWeightKg),
    targetWeightKg: Number(p.targetWeightKg),
    activityLevel: p.activityLevel,
    workoutsPerWeek: p.workoutsPerWeek,
    dietaryPreference: p.dietaryPreference,
    monthlyFoodBudget: Number(p.monthlyFoodBudget),
    mealsPerDay: p.mealsPerDay,
    country: p.country,
    currency: p.currency,
    timezone: p.timezone,
    calorieSurplus: p.calorieSurplus,
    proteinPerKg: Number(p.proteinPerKg),
    calorieTarget: p.calorieTarget,
    proteinTargetG: p.proteinTargetG,
    carbsTargetG: p.carbsTargetG,
    fatTargetG: p.fatTargetG,
    targetsOverridden: p.targetsOverridden,
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const p = await prisma.userProfile.findUnique({ where: { userId } });
  return p ? toProfile(p) : null;
}

/** Latest logged weight, falling back to the weight entered at onboarding. */
export async function getCurrentWeightKg(userId: string, fallback: number): Promise<number> {
  const latest = await prisma.weightEntry.findFirst({
    where: { userId },
    orderBy: { date: "desc" },
    select: { weightKg: true },
  });
  return latest ? Number(latest.weightKg) : fallback;
}

export async function completeOnboarding(userId: string, v: OnboardingValues, timezone: string) {
  const targets = calculateDailyTargets({
    age: v.age,
    gender: v.gender ?? null,
    heightCm: v.heightCm,
    weightKg: v.currentWeightKg,
    activityLevel: v.activityLevel,
  });
  const day = today(timezone);

  const profileData = {
    age: v.age,
    gender: v.gender ?? null,
    heightCm: v.heightCm,
    startWeightKg: v.currentWeightKg,
    targetWeightKg: v.targetWeightKg,
    activityLevel: v.activityLevel,
    workoutsPerWeek: v.workoutsPerWeek,
    dietaryPreference: v.dietaryPreference,
    monthlyFoodBudget: v.monthlyFoodBudget,
    mealsPerDay: v.mealsPerDay,
    country: v.country,
    currency: v.currency,
    timezone,
    calorieTarget: targets.calories,
    proteinTargetG: targets.proteinG,
    carbsTargetG: targets.carbsG,
    fatTargetG: targets.fatG,
    targetsOverridden: false,
  };

  await prisma.$transaction([
    prisma.userProfile.upsert({
      where: { userId },
      create: { userId, ...profileData },
      update: profileData,
    }),
    prisma.user.update({ where: { id: userId }, data: { name: v.name, onboardedAt: new Date() } }),
    // The weight the user just entered is a real measurement for today.
    prisma.weightEntry.upsert({
      where: { userId_date: { userId, date: day } },
      create: { userId, date: day, weightKg: v.currentWeightKg, note: "Entered during onboarding" },
      update: { weightKg: v.currentWeightKg },
    }),
    prisma.monthlyBudget.upsert({
      where: { userId_month: { userId, month: startOfMonth(day) } },
      create: { userId, month: startOfMonth(day), amount: v.monthlyFoodBudget },
      update: { amount: v.monthlyFoodBudget },
    }),
  ]);

  return targets;
}

export async function updateProfileSettings(userId: string, v: ProfileSettingsValues) {
  const existing = await prisma.userProfile.findUniqueOrThrow({ where: { userId } });
  const weightKg = await getCurrentWeightKg(userId, Number(existing.startWeightKg));

  const recalculated = existing.targetsOverridden
    ? null
    : calculateDailyTargets({
        age: v.age,
        gender: v.gender ?? null,
        heightCm: v.heightCm,
        weightKg,
        activityLevel: v.activityLevel,
        calorieSurplus: existing.calorieSurplus,
        proteinPerKg: Number(existing.proteinPerKg),
      });

  // The Settings budget is the default for every month. Changing it also updates the current
  // month, which onboarding stored separately; past months keep what they had.
  const month = startOfMonth(today(v.timezone));
  const budgetChanged = Number(existing.monthlyFoodBudget) !== v.monthlyFoodBudget;

  await prisma.$transaction([
    ...(budgetChanged
      ? [
          prisma.monthlyBudget.upsert({
            where: { userId_month: { userId, month } },
            create: { userId, month, amount: v.monthlyFoodBudget },
            update: { amount: v.monthlyFoodBudget },
          }),
        ]
      : []),
    prisma.user.update({ where: { id: userId }, data: { name: v.name } }),
    prisma.userProfile.update({
      where: { userId },
      data: {
        age: v.age,
        gender: v.gender ?? null,
        heightCm: v.heightCm,
        targetWeightKg: v.targetWeightKg,
        activityLevel: v.activityLevel,
        workoutsPerWeek: v.workoutsPerWeek,
        dietaryPreference: v.dietaryPreference,
        monthlyFoodBudget: v.monthlyFoodBudget,
        mealsPerDay: v.mealsPerDay,
        country: v.country,
        currency: v.currency,
        timezone: v.timezone,
        ...(recalculated && {
          calorieTarget: recalculated.calories,
          proteinTargetG: recalculated.proteinG,
          carbsTargetG: recalculated.carbsG,
          fatTargetG: recalculated.fatG,
        }),
      },
    }),
  ]);
}

export async function updateTargetSettings(userId: string, v: TargetSettingsValues) {
  const existing = await prisma.userProfile.findUniqueOrThrow({ where: { userId } });

  let targets = {
    calorieTarget: v.calorieTarget,
    proteinTargetG: v.proteinTargetG,
    carbsTargetG: v.carbsTargetG,
    fatTargetG: v.fatTargetG,
  };

  if (!v.targetsOverridden) {
    const weightKg = await getCurrentWeightKg(userId, Number(existing.startWeightKg));
    const t = calculateDailyTargets({
      age: existing.age,
      gender: existing.gender,
      heightCm: Number(existing.heightCm),
      weightKg,
      activityLevel: existing.activityLevel,
      calorieSurplus: v.calorieSurplus,
      proteinPerKg: v.proteinPerKg,
    });
    targets = { calorieTarget: t.calories, proteinTargetG: t.proteinG, carbsTargetG: t.carbsG, fatTargetG: t.fatG };
  }

  await prisma.userProfile.update({
    where: { userId },
    data: {
      calorieSurplus: v.calorieSurplus,
      proteinPerKg: v.proteinPerKg,
      targetsOverridden: v.targetsOverridden,
      ...targets,
    },
  });
  return targets;
}
