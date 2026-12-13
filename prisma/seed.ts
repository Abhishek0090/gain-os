/**
 * Development seed. Creates:
 *  - shared catalogue foods and exercises (userId = null, isSeed = true)
 *  - one demo account with editable profile defaults
 * It never creates logged meals or a weight history. The demo account gets a single
 * weight entry for today, the same one onboarding would create.
 *
 * Run: npx prisma db seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/lib/generated/prisma/client";
import { calculateDailyTargets } from "../src/lib/services/targets";
import { startOfMonth, today } from "../src/lib/dates";
import { SEED_FOODS } from "./seed-data/foods";
import { normalizeFoodName } from "../src/lib/services/nutrition-calc";
import { SEED_EXERCISES } from "./seed-data/exercises";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const DEMO = {
  email: "demo@gainos.app",
  password: process.env.DEMO_PASSWORD ?? "GainOS-demo-2026",
  name: "Demo User",
  age: 25,
  heightCm: 175,
  weightKg: 52,
  targetWeightKg: 60,
  country: "India",
  currency: "INR",
  timezone: "Asia/Kolkata",
} as const;

async function seedCatalogue() {
  for (const f of SEED_FOODS) {
    const data = { ...f, nameNormalized: normalizeFoodName(f.name), isSeed: true, verified: false, userId: null };
    await prisma.food.upsert({ where: { seedKey: f.seedKey }, create: data, update: data });
  }
  for (const e of SEED_EXERCISES) {
    await prisma.exercise.upsert({
      where: { seedKey: e.seedKey },
      create: { ...e, isSeed: true },
      update: { name: e.name, muscleGroup: e.muscleGroup },
    });
  }
  console.log(`Catalogue: ${SEED_FOODS.length} foods, ${SEED_EXERCISES.length} exercises`);
}

async function seedDemoUser() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO !== "true") {
    console.log("Skipping demo user in production (set SEED_DEMO=true to create it).");
    return;
  }
  const targets = calculateDailyTargets({
    age: DEMO.age,
    heightCm: DEMO.heightCm,
    weightKg: DEMO.weightKg,
    activityLevel: "MODERATE",
  });
  const passwordHash = await bcrypt.hash(DEMO.password, 12);
  const user = await prisma.user.upsert({
    where: { email: DEMO.email },
    create: { email: DEMO.email, name: DEMO.name, passwordHash, onboardedAt: new Date() },
    update: {},
  });
  const profile = {
    age: DEMO.age,
    heightCm: DEMO.heightCm,
    startWeightKg: DEMO.weightKg,
    targetWeightKg: DEMO.targetWeightKg,
    activityLevel: "MODERATE" as const,
    workoutsPerWeek: 3,
    dietaryPreference: "EGGETARIAN" as const,
    monthlyFoodBudget: 6000,
    mealsPerDay: 4,
    country: DEMO.country,
    currency: DEMO.currency,
    timezone: DEMO.timezone,
    calorieTarget: targets.calories,
    proteinTargetG: targets.proteinG,
    carbsTargetG: targets.carbsG,
    fatTargetG: targets.fatG,
  };
  await prisma.userProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...profile }, update: {} });

  const day = today(DEMO.timezone);
  await prisma.weightEntry.upsert({
    where: { userId_date: { userId: user.id, date: day } },
    create: { userId: user.id, date: day, weightKg: DEMO.weightKg, note: "Starting weight (demo profile)" },
    update: {},
  });
  await prisma.monthlyBudget.upsert({
    where: { userId_month: { userId: user.id, month: startOfMonth(day) } },
    create: { userId: user.id, month: startOfMonth(day), amount: profile.monthlyFoodBudget },
    update: {},
  });
  console.log(`Demo user: ${DEMO.email} (existing demo data is left unchanged)`);
}

async function main() {
  await seedCatalogue();
  await seedDemoUser();
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
