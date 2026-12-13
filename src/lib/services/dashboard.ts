import "server-only";
import { prisma } from "@/lib/db/prisma";
import { addDays, daysInMonth, diffInDays, endOfMonth, startOfMonth, startOfWeek } from "@/lib/dates";
import { formatCurrency } from "@/lib/format";
import { MEAL_LABELS } from "./nutrition";

/** Read models for Overview widgets that don't belong to a single module service yet. */

export async function getWeekWorkoutSummary(userId: string, day: Date) {
  const weekStart = startOfWeek(day);
  const workouts = await prisma.workout.findMany({
    where: { userId, date: { gte: weekStart, lte: addDays(weekStart, 6) } },
    orderBy: { date: "asc" },
    select: {
      date: true,
      durationMin: true,
      exercises: { select: { _count: { select: { sets: true } } } },
    },
  });

  const trainedDays = new Set(workouts.map((w) => diffInDays(w.date, weekStart)));
  return {
    weekStart,
    sessions: workouts.length,
    minutes: workouts.reduce((n, w) => n + (w.durationMin ?? 0), 0),
    sets: workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e._count.sets, 0), 0),
    /** Monday-first flags for the 7 days of this week. */
    days: Array.from({ length: 7 }, (_, i) => trainedDays.has(i)),
  };
}

export async function getMonthSpend(userId: string, day: Date, fallbackBudget: number) {
  const month = startOfMonth(day);
  const [agg, budget] = await Promise.all([
    prisma.foodPurchase.aggregate({
      where: { userId, purchasedOn: { gte: month, lte: endOfMonth(day) } },
      _sum: { price: true },
      _count: true,
    }),
    prisma.monthlyBudget.findUnique({ where: { userId_month: { userId, month } }, select: { amount: true } }),
  ]);

  const spent = Number(agg._sum.price ?? 0);
  const elapsedDays = day.getUTCDate();
  const totalDays = daysInMonth(day);
  return {
    spent,
    budget: budget ? Number(budget.amount) : fallbackBudget,
    purchases: agg._count,
    dailyAverage: agg._count > 0 ? spent / elapsedDays : null,
    elapsedDays,
    totalDays,
  };
}

export type ActivityItem = {
  id: string;
  kind: "food" | "weight" | "workout" | "purchase" | "journal";
  title: string;
  detail: string;
  at: Date;
};

/** The most recent records across modules, newest first. Each query is capped and user-scoped. */
export async function getRecentActivity(userId: string, currency: string, limit = 5): Promise<ActivityItem[]> {
  const take = limit;
  const [food, weight, workouts, purchases, journal] = await Promise.all([
    prisma.foodEntry.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, createdAt: true, calories: true, food: { select: { name: true } }, meal: { select: { type: true } } },
    }),
    prisma.weightEntry.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, createdAt: true, weightKg: true },
    }),
    prisma.workout.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, createdAt: true, name: true, durationMin: true },
    }),
    prisma.foodPurchase.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, createdAt: true, productName: true, price: true },
    }),
    prisma.foodJournal.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, createdAt: true, mealTime: true, foods: true },
    }),
  ]);

  const items: ActivityItem[] = [
    ...food.map((f) => ({
      id: `food-${f.id}`,
      kind: "food" as const,
      title: `Logged ${f.food.name}`,
      detail: `${MEAL_LABELS[f.meal.type]} · ${Math.round(f.calories)} kcal`,
      at: f.createdAt,
    })),
    ...weight.map((w) => ({
      id: `weight-${w.id}`,
      kind: "weight" as const,
      title: "Recorded weight",
      detail: `${Number(w.weightKg).toFixed(1)} kg`,
      at: w.createdAt,
    })),
    ...workouts.map((w) => ({
      id: `workout-${w.id}`,
      kind: "workout" as const,
      title: `Workout: ${w.name}`,
      detail: w.durationMin ? `${w.durationMin} min` : "Duration not recorded",
      at: w.createdAt,
    })),
    ...purchases.map((p) => ({
      id: `purchase-${p.id}`,
      kind: "purchase" as const,
      title: `Bought ${p.productName}`,
      detail: formatCurrency(Number(p.price), currency),
      at: p.createdAt,
    })),
    ...journal.map((j) => ({
      id: `journal-${j.id}`,
      kind: "journal" as const,
      title: "Journal entry",
      detail: `${j.mealTime} · ${j.foods.slice(0, 40)}`,
      at: j.createdAt,
    })),
  ];

  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
