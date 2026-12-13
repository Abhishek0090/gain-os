import "server-only";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import type { MuscleGroup } from "@/lib/generated/prisma/enums";
import { addDays } from "@/lib/dates";
import type { ExerciseValues, PlanValues } from "@/lib/validations/workout";
import { personalRecords, setVolume, weeklyFrequency, type SetRecord } from "./workout-stats";

export class WorkoutNotFoundError extends Error {
  constructor(what = "Workout") {
    super(`${what} not found`);
    this.name = "WorkoutNotFoundError";
  }
}

export class ExerciseNotAvailableError extends Error {
  constructor() {
    super("One or more exercises are not available");
    this.name = "ExerciseNotAvailableError";
  }
}

export type ExerciseOption = { id: string; name: string; muscleGroup: MuscleGroup; isCustom: boolean };

type Tx = Prisma.TransactionClient;

const visibleExercise = (userId: string): Prisma.ExerciseWhereInput => ({ OR: [{ userId: null }, { userId }] });

// ---------- Exercises ----------

export async function listExercises(userId: string): Promise<ExerciseOption[]> {
  const rows = await prisma.exercise.findMany({
    where: visibleExercise(userId),
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
    select: { id: true, name: true, muscleGroup: true, userId: true },
  });
  return rows.map((r) => ({ id: r.id, name: r.name, muscleGroup: r.muscleGroup, isCustom: r.userId !== null }));
}

export async function createExercise(userId: string, v: ExerciseValues): Promise<ExerciseOption> {
  const e = await prisma.exercise.create({ data: { userId, name: v.name, muscleGroup: v.muscleGroup, isSeed: false } });
  return { id: e.id, name: e.name, muscleGroup: e.muscleGroup, isCustom: true };
}

/** Every referenced exercise must be a catalogue exercise or the user's own. */
async function assertExercisesVisible(tx: Tx, userId: string, ids: string[]) {
  const unique = [...new Set(ids)];
  const count = await tx.exercise.count({ where: { id: { in: unique }, ...visibleExercise(userId) } });
  if (count !== unique.length) throw new ExerciseNotAvailableError();
}

// ---------- Workouts ----------

export type WorkoutWrite = {
  name: string;
  date: Date;
  durationMin?: number;
  notes?: string;
  planId?: string | null;
  exercises: { exerciseId: string; sets: { reps: number; weightKg: number }[] }[];
};

async function resolvePlanId(tx: Tx, userId: string, planId?: string | null) {
  if (!planId) return null;
  const plan = await tx.workoutPlan.findFirst({ where: { id: planId, userId }, select: { id: true } });
  return plan?.id ?? null;
}

function exerciseRows(v: WorkoutWrite) {
  return v.exercises.map((e, i) => ({
    exerciseId: e.exerciseId,
    order: i + 1,
    sets: { create: e.sets.map((s, j) => ({ setNumber: j + 1, reps: s.reps, weightKg: s.weightKg })) },
  }));
}

export async function createWorkout(userId: string, v: WorkoutWrite) {
  return prisma.$transaction(async (tx) => {
    await assertExercisesVisible(tx, userId, v.exercises.map((e) => e.exerciseId));
    const planId = await resolvePlanId(tx, userId, v.planId);
    return tx.workout.create({
      data: {
        userId,
        planId,
        name: v.name,
        date: v.date,
        durationMin: v.durationMin ?? null,
        notes: v.notes ?? null,
        exercises: { create: exerciseRows(v) },
      },
      select: { id: true },
    });
  });
}

/** Replaces the workout's exercises and sets with the submitted ones. */
export async function updateWorkout(userId: string, workoutId: string, v: WorkoutWrite) {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.workout.findFirst({ where: { id: workoutId, userId }, select: { id: true } });
    if (!existing) throw new WorkoutNotFoundError();
    await assertExercisesVisible(tx, userId, v.exercises.map((e) => e.exerciseId));
    const planId = await resolvePlanId(tx, userId, v.planId);
    await tx.workoutExercise.deleteMany({ where: { workoutId } });
    await tx.workout.update({
      where: { id: workoutId },
      data: {
        planId,
        name: v.name,
        date: v.date,
        durationMin: v.durationMin ?? null,
        notes: v.notes ?? null,
        exercises: { create: exerciseRows(v) },
      },
    });
  });
}

export async function deleteWorkout(userId: string, workoutId: string) {
  const res = await prisma.workout.deleteMany({ where: { id: workoutId, userId } });
  if (res.count === 0) throw new WorkoutNotFoundError();
}

const workoutDetailSelect = {
  id: true,
  name: true,
  date: true,
  durationMin: true,
  notes: true,
  planId: true,
  plan: { select: { name: true } },
  exercises: {
    orderBy: { order: "asc" },
    select: {
      id: true,
      exercise: { select: { id: true, name: true, muscleGroup: true } },
      sets: { orderBy: { setNumber: "asc" }, select: { setNumber: true, reps: true, weightKg: true } },
    },
  },
} satisfies Prisma.WorkoutSelect;

export type WorkoutDetail = {
  id: string;
  name: string;
  date: Date;
  durationMin: number | null;
  notes: string | null;
  planId: string | null;
  planName: string | null;
  volumeKg: number;
  exercises: { id: string; exerciseId: string; name: string; muscleGroup: MuscleGroup; sets: { setNumber: number; reps: number; weightKg: number }[] }[];
};

function toDetail(w: Prisma.WorkoutGetPayload<{ select: typeof workoutDetailSelect }>): WorkoutDetail {
  const exercises = w.exercises.map((e) => ({
    id: e.id,
    exerciseId: e.exercise.id,
    name: e.exercise.name,
    muscleGroup: e.exercise.muscleGroup,
    sets: e.sets.map((s) => ({ setNumber: s.setNumber, reps: s.reps, weightKg: Number(s.weightKg) })),
  }));
  return {
    id: w.id,
    name: w.name,
    date: w.date,
    durationMin: w.durationMin,
    notes: w.notes,
    planId: w.planId,
    planName: w.plan?.name ?? null,
    volumeKg: setVolume(exercises.flatMap((e) => e.sets)),
    exercises,
  };
}

export async function getWorkout(userId: string, workoutId: string): Promise<WorkoutDetail | null> {
  const w = await prisma.workout.findFirst({ where: { id: workoutId, userId }, select: workoutDetailSelect });
  return w ? toDetail(w) : null;
}

export async function listWorkouts(userId: string, page = 1, pageSize = 10) {
  const p = Math.max(page, 1);
  const [total, rows] = await Promise.all([
    prisma.workout.count({ where: { userId } }),
    prisma.workout.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (p - 1) * pageSize,
      take: pageSize,
      select: workoutDetailSelect,
    }),
  ]);
  return { items: rows.map(toDetail), total, page: p, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Records from the last two years of sets. */
export async function getPersonalRecords(userId: string, today: Date) {
  const rows = await prisma.workoutSet.findMany({
    where: { workoutExercise: { workout: { userId, date: { gte: addDays(today, -730) } } } },
    select: {
      reps: true,
      weightKg: true,
      workoutExercise: {
        select: {
          exercise: { select: { id: true, name: true, muscleGroup: true } },
          workout: { select: { date: true } },
        },
      },
    },
  });
  const sets: SetRecord[] = rows.map((r) => ({
    exerciseId: r.workoutExercise.exercise.id,
    exerciseName: r.workoutExercise.exercise.name,
    muscleGroup: r.workoutExercise.exercise.muscleGroup,
    date: r.workoutExercise.workout.date,
    reps: r.reps,
    weightKg: Number(r.weightKg),
  }));
  return personalRecords(sets);
}

export async function getWeeklyFrequency(userId: string, today: Date, weeks = 8) {
  const rows = await prisma.workout.findMany({
    where: { userId, date: { gte: addDays(today, -(weeks * 7 + 7)), lte: today } },
    select: { date: true },
  });
  return weeklyFrequency(rows.map((r) => r.date), today, weeks);
}

/** The most recent sets per exercise, used to prefill a new session with what you lifted last time. */
export async function getLastSets(userId: string, exerciseIds: string[]) {
  if (exerciseIds.length === 0) return new Map<string, { reps: number; weightKg: number }[]>();
  const rows = await prisma.workoutExercise.findMany({
    where: { exerciseId: { in: exerciseIds }, workout: { userId } },
    orderBy: [{ workout: { date: "desc" } }, { workout: { createdAt: "desc" } }],
    take: 200,
    select: { exerciseId: true, sets: { orderBy: { setNumber: "asc" }, select: { reps: true, weightKg: true } } },
  });
  const map = new Map<string, { reps: number; weightKg: number }[]>();
  for (const r of rows) {
    if (!map.has(r.exerciseId)) map.set(r.exerciseId, r.sets.map((s) => ({ reps: s.reps, weightKg: Number(s.weightKg) })));
  }
  return map;
}

// ---------- Plans ----------

export type PlanDetail = {
  id: string;
  name: string;
  description: string | null;
  exercises: { exerciseId: string; name: string; muscleGroup: MuscleGroup; targetSets: number; targetReps: number }[];
  timesUsed: number;
  lastUsed: Date | null;
};

const planSelect = {
  id: true,
  name: true,
  description: true,
  exercises: {
    orderBy: { order: "asc" },
    select: { targetSets: true, targetReps: true, exercise: { select: { id: true, name: true, muscleGroup: true } } },
  },
  workouts: { orderBy: { date: "desc" }, take: 1, select: { date: true } },
  _count: { select: { workouts: true } },
} satisfies Prisma.WorkoutPlanSelect;

function toPlan(p: Prisma.WorkoutPlanGetPayload<{ select: typeof planSelect }>): PlanDetail {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    exercises: p.exercises.map((e) => ({
      exerciseId: e.exercise.id,
      name: e.exercise.name,
      muscleGroup: e.exercise.muscleGroup,
      targetSets: e.targetSets,
      targetReps: e.targetReps,
    })),
    timesUsed: p._count.workouts,
    lastUsed: p.workouts[0]?.date ?? null,
  };
}

export async function listPlans(userId: string): Promise<PlanDetail[]> {
  const rows = await prisma.workoutPlan.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: planSelect });
  return rows.map(toPlan);
}

export async function getPlan(userId: string, planId: string): Promise<PlanDetail | null> {
  const p = await prisma.workoutPlan.findFirst({ where: { id: planId, userId }, select: planSelect });
  return p ? toPlan(p) : null;
}

function planExerciseRows(v: PlanValues) {
  return v.exercises.map((e, i) => ({ exerciseId: e.exerciseId, order: i + 1, targetSets: e.targetSets, targetReps: e.targetReps }));
}

export async function createPlan(userId: string, v: PlanValues) {
  return prisma.$transaction(async (tx) => {
    await assertExercisesVisible(tx, userId, v.exercises.map((e) => e.exerciseId));
    return tx.workoutPlan.create({
      data: { userId, name: v.name, description: v.description ?? null, exercises: { create: planExerciseRows(v) } },
      select: { id: true },
    });
  });
}

export async function updatePlan(userId: string, planId: string, v: PlanValues) {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.workoutPlan.findFirst({ where: { id: planId, userId }, select: { id: true } });
    if (!existing) throw new WorkoutNotFoundError("Plan");
    await assertExercisesVisible(tx, userId, v.exercises.map((e) => e.exerciseId));
    await tx.workoutPlanExercise.deleteMany({ where: { planId } });
    await tx.workoutPlan.update({
      where: { id: planId },
      data: { name: v.name, description: v.description ?? null, exercises: { create: planExerciseRows(v) } },
    });
  });
}

/** Past workouts keep their data; their plan link is cleared (ON DELETE SET NULL). */
export async function deletePlan(userId: string, planId: string) {
  const res = await prisma.workoutPlan.deleteMany({ where: { id: planId, userId } });
  if (res.count === 0) throw new WorkoutNotFoundError("Plan");
}
