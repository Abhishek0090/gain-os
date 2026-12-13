import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { createUser, EmailTakenError, verifyCredentials } from "@/lib/services/users";
import { completeOnboarding, getProfile, updateProfileSettings, updateTargetSettings } from "@/lib/services/profile";
import { calculateDailyTargets } from "@/lib/services/targets";
import { onboardingSchema } from "@/lib/validations/profile";
import { startOfMonth, today } from "@/lib/dates";
import { cleanup, track, uniqueEmail } from "./helpers";

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const onboarding = onboardingSchema.parse({
  name: "Integration User",
  age: 25,
  gender: null,
  heightCm: 175,
  currentWeightKg: 52,
  targetWeightKg: 60,
  activityLevel: "MODERATE",
  workoutsPerWeek: 3,
  dietaryPreference: "VEGETARIAN",
  monthlyFoodBudget: 5000,
  mealsPerDay: 4,
  country: "India",
  currency: "INR",
});

async function newUser() {
  const email = uniqueEmail();
  const user = await createUser({ name: "Tester", email, password: "secret123" });
  track(user.id);
  return { ...user, email };
}

describe("users", () => {
  it("hashes passwords and verifies credentials", async () => {
    const u = await newUser();
    const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(row.passwordHash).not.toContain("secret123");
    expect(row.passwordHash.startsWith("$2")).toBe(true);

    expect(await verifyCredentials(u.email, "secret123")).toMatchObject({ id: u.id });
    expect(await verifyCredentials(u.email, "wrong-pass1")).toBeNull();
    expect(await verifyCredentials(uniqueEmail(), "secret123")).toBeNull();
  });

  it("rejects duplicate emails", async () => {
    const u = await newUser();
    await expect(createUser({ name: "Again", email: u.email, password: "secret123" })).rejects.toBeInstanceOf(EmailTakenError);
  });
});

describe("onboarding", () => {
  it("creates profile, today's weight entry and this month's budget in one go", async () => {
    const u = await newUser();
    const targets = await completeOnboarding(u.id, onboarding, "Asia/Kolkata");

    const expected = calculateDailyTargets({ age: 25, heightCm: 175, weightKg: 52, activityLevel: "MODERATE", gender: null });
    expect(targets).toEqual(expected);

    const profile = await getProfile(u.id);
    expect(profile).toMatchObject({
      startWeightKg: 52,
      targetWeightKg: 60,
      currency: "INR",
      calorieTarget: expected.calories,
      proteinTargetG: expected.proteinG,
      targetsOverridden: false,
    });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(user.onboardedAt).not.toBeNull();
    expect(user.name).toBe("Integration User");

    const day = today("Asia/Kolkata");
    const weights = await prisma.weightEntry.findMany({ where: { userId: u.id } });
    expect(weights).toHaveLength(1);
    expect(weights[0].date.toISOString()).toBe(day.toISOString());
    expect(Number(weights[0].weightKg)).toBe(52);

    const budget = await prisma.monthlyBudget.findUnique({ where: { userId_month: { userId: u.id, month: startOfMonth(day) } } });
    expect(Number(budget?.amount)).toBe(5000);
  });

  it("is safe to run twice (no duplicate weight entries)", async () => {
    const u = await newUser();
    await completeOnboarding(u.id, onboarding, "Asia/Kolkata");
    await completeOnboarding(u.id, { ...onboarding, currentWeightKg: 53 }, "Asia/Kolkata");
    const weights = await prisma.weightEntry.findMany({ where: { userId: u.id } });
    expect(weights).toHaveLength(1);
    expect(Number(weights[0].weightKg)).toBe(53);
  });
});

describe("targets", () => {
  it("recalculates from the formula, or keeps manual values when overridden", async () => {
    const u = await newUser();
    await completeOnboarding(u.id, onboarding, "Asia/Kolkata");

    const formula = await updateTargetSettings(u.id, {
      calorieSurplus: 600,
      proteinPerKg: 2,
      targetsOverridden: false,
      calorieTarget: 1, // ignored when following the formula
      proteinTargetG: 1,
      carbsTargetG: 1,
      fatTargetG: 1,
    });
    const expected = calculateDailyTargets({ age: 25, heightCm: 175, weightKg: 52, activityLevel: "MODERATE", calorieSurplus: 600, proteinPerKg: 2 });
    expect(formula.calorieTarget).toBe(expected.calories);
    expect(formula.proteinTargetG).toBe(104);

    await updateTargetSettings(u.id, {
      calorieSurplus: 600,
      proteinPerKg: 2,
      targetsOverridden: true,
      calorieTarget: 3000,
      proteinTargetG: 120,
      carbsTargetG: 400,
      fatTargetG: 90,
    });
    // A profile edit must not overwrite manual targets.
    await updateProfileSettings(u.id, {
      name: "Renamed",
      age: 26,
      gender: "MALE",
      heightCm: 176,
      targetWeightKg: 62,
      activityLevel: "ACTIVE",
      workoutsPerWeek: 4,
      dietaryPreference: "EGGETARIAN",
      monthlyFoodBudget: 6000,
      mealsPerDay: 5,
      country: "India",
      currency: "INR",
      timezone: "Asia/Kolkata",
    });
    const p = await getProfile(u.id);
    expect(p).toMatchObject({ calorieTarget: 3000, proteinTargetG: 120, targetWeightKg: 62, age: 26, targetsOverridden: true });
  });
});

describe("data isolation", () => {
  it("only returns a profile for its owner", async () => {
    const a = await newUser();
    const b = await newUser();
    await completeOnboarding(a.id, onboarding, "Asia/Kolkata");
    expect(await getProfile(a.id)).not.toBeNull();
    expect(await getProfile(b.id)).toBeNull();
  });
});

describe("database constraints", () => {
  it("rejects out-of-range values even if validation is bypassed", async () => {
    const u = await newUser();
    await expect(
      prisma.weightEntry.create({ data: { userId: u.id, date: today(), weightKg: 5 } }),
    ).rejects.toThrow();
  });
});
