"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { fromDateKey, today } from "@/lib/dates";
import { getProfile } from "@/lib/services/profile";
import {
  createExercise,
  createPlan,
  createWorkout,
  deletePlan,
  deleteWorkout,
  ExerciseNotAvailableError,
  updatePlan,
  updateWorkout,
  WorkoutNotFoundError,
  type ExerciseOption,
} from "@/lib/services/workouts";
import { exerciseSchema, planSchema, workoutSchema, type WorkoutValues } from "@/lib/validations/workout";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

function revalidateWorkouts() {
  revalidatePath("/workouts", "layout");
  revalidatePath("/dashboard");
}

function knownError(err: unknown): ActionResult<never> | null {
  if (err instanceof WorkoutNotFoundError) return { ok: false, error: `${err.message}. It may have been deleted.` };
  if (err instanceof ExerciseNotAvailableError) return { ok: false, error: "One of the exercises is no longer available. Pick another." };
  return null;
}

const validId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64;

type Parsed = { ok: true; value: Omit<WorkoutValues, "date"> & { date: Date } } | { ok: false; result: ActionResult<never> };

async function parseWorkout(input: unknown, userId: string): Promise<Parsed> {
  const parsed = workoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, result: validationError(parsed.error) };
  const date = fromDateKey(parsed.data.date);
  const profile = await getProfile(userId);
  if (date.getTime() > today(profile?.timezone).getTime()) {
    return { ok: false, result: { ok: false, error: "Workouts can't be logged for a future date.", fieldErrors: { date: ["Pick today or an earlier date"] } } };
  }
  return { ok: true, value: { ...parsed.data, date } };
}

export async function createWorkoutAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await assertUserId();
    const parsed = await parseWorkout(input, userId);
    if (!parsed.ok) return parsed.result;
    const w = await createWorkout(userId, parsed.value);
    revalidateWorkouts();
    return { ok: true, data: { id: w.id }, message: "Workout saved" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "create-workout");
  }
}

export async function updateWorkoutAction(workoutId: unknown, input: unknown): Promise<ActionResult<{ id: string }>> {
  if (!validId(workoutId)) return { ok: false, error: "Invalid workout." };
  try {
    const userId = await assertUserId();
    const parsed = await parseWorkout(input, userId);
    if (!parsed.ok) return parsed.result;
    await updateWorkout(userId, workoutId, parsed.value);
    revalidateWorkouts();
    return { ok: true, data: { id: workoutId }, message: "Workout updated" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "update-workout");
  }
}

export async function deleteWorkoutAction(workoutId: unknown): Promise<ActionResult> {
  if (!validId(workoutId)) return { ok: false, error: "Invalid workout." };
  try {
    const userId = await assertUserId();
    await deleteWorkout(userId, workoutId);
    revalidateWorkouts();
    return { ok: true, data: undefined, message: "Workout deleted" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "delete-workout");
  }
}

export async function createPlanAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    const p = await createPlan(userId, parsed.data);
    revalidateWorkouts();
    return { ok: true, data: { id: p.id }, message: "Plan created" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "create-plan");
  }
}

export async function updatePlanAction(planId: unknown, input: unknown): Promise<ActionResult<{ id: string }>> {
  if (!validId(planId)) return { ok: false, error: "Invalid plan." };
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    await updatePlan(userId, planId, parsed.data);
    revalidateWorkouts();
    return { ok: true, data: { id: planId }, message: "Plan updated" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "update-plan");
  }
}

export async function deletePlanAction(planId: unknown): Promise<ActionResult> {
  if (!validId(planId)) return { ok: false, error: "Invalid plan." };
  try {
    const userId = await assertUserId();
    await deletePlan(userId, planId);
    revalidateWorkouts();
    return { ok: true, data: undefined, message: "Plan deleted. Workouts you logged with it are kept." };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "delete-plan");
  }
}

export async function createExerciseAction(input: unknown): Promise<ActionResult<ExerciseOption>> {
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    const e = await createExercise(userId, parsed.data);
    return { ok: true, data: e, message: `${e.name} added` };
  } catch (err) {
    return unexpectedError(err, "create-exercise");
  }
}
