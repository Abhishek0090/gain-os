import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { createUser } from "@/lib/services/users";
import { fromDateKey } from "@/lib/dates";
import {
  deleteWeightEntry,
  listWeightEntries,
  updateWeightEntry,
  upsertWeightEntry,
  WeightDateTakenError,
  WeightEntryNotFoundError,
} from "@/lib/services/weight";
import {
  createExercise,
  createPlan,
  createWorkout,
  deletePlan,
  deleteWorkout,
  ExerciseNotAvailableError,
  getLastSets,
  getPersonalRecords,
  getWorkout,
  listExercises,
  listPlans,
  listWorkouts,
  updateWorkout,
  WorkoutNotFoundError,
} from "@/lib/services/workouts";
import { cleanup, track, uniqueEmail } from "./helpers";

let alice: string;
let bob: string;
let bench: string;
let squat: string;

beforeAll(async () => {
  alice = track((await createUser({ name: "Alice", email: uniqueEmail(), password: "secret123" })).id);
  bob = track((await createUser({ name: "Bob", email: uniqueEmail(), password: "secret123" })).id);
  bench = (await prisma.exercise.findUniqueOrThrow({ where: { seedKey: "bench-press" } })).id;
  squat = (await prisma.exercise.findUniqueOrThrow({ where: { seedKey: "back-squat" } })).id;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("weight entries", () => {
  it("lists newest first with the change from the previous entry", async () => {
    await upsertWeightEntry(alice, { date: fromDateKey("2026-12-01"), weightKg: 52 });
    await upsertWeightEntry(alice, { date: fromDateKey("2026-12-03"), weightKg: 52.4 });
    await upsertWeightEntry(alice, { date: fromDateKey("2026-12-05"), weightKg: 52.3 });
    const page1 = await listWeightEntries(alice, 1, 2);
    expect(page1.items.map((r) => r.weightKg)).toEqual([52.3, 52.4]);
    expect(page1.items.map((r) => r.changeKg)).toEqual([-0.1, 0.4]);
    expect(page1.pageCount).toBe(2);
    const page2 = await listWeightEntries(alice, 2, 2);
    expect(page2.items[0]).toMatchObject({ weightKg: 52, changeKg: null });
  });

  it("edits an entry but refuses to move it onto a date that already has one", async () => {
    const { items } = await listWeightEntries(alice, 1, 10);
    const latest = items[0];
    await updateWeightEntry(alice, { entryId: latest.id, date: fromDateKey("2026-12-06"), weightKg: 52.8, note: "edited" });
    expect((await listWeightEntries(alice, 1, 1)).items[0]).toMatchObject({ weightKg: 52.8, note: "edited" });
    await expect(updateWeightEntry(alice, { entryId: latest.id, date: fromDateKey("2026-12-01"), weightKg: 52 })).rejects.toThrow(WeightDateTakenError);
  });

  it("scopes edits and deletes to the owner", async () => {
    const { items } = await listWeightEntries(alice, 1, 1);
    await expect(updateWeightEntry(bob, { entryId: items[0].id, date: fromDateKey("2026-12-09"), weightKg: 99 })).rejects.toThrow(WeightEntryNotFoundError);
    await expect(deleteWeightEntry(bob, items[0].id)).rejects.toThrow(WeightEntryNotFoundError);
    await deleteWeightEntry(alice, items[0].id);
    expect((await listWeightEntries(alice)).total).toBe(2);
  });
});

describe("workouts", () => {
  it("saves sets in order, computes volume and replaces them on edit", async () => {
    const { id } = await createWorkout(alice, {
      name: "Push",
      date: fromDateKey("2026-12-02"),
      durationMin: 50,
      exercises: [
        { exerciseId: bench, sets: [{ reps: 8, weightKg: 40 }, { reps: 6, weightKg: 45 }] },
        { exerciseId: squat, sets: [{ reps: 5, weightKg: 60 }] },
      ],
    });
    const w = (await getWorkout(alice, id))!;
    expect(w.exercises.map((e) => e.name)).toEqual(["Bench press", "Back squat"]);
    expect(w.exercises[0].sets.map((s) => s.setNumber)).toEqual([1, 2]);
    expect(w.volumeKg).toBe(8 * 40 + 6 * 45 + 5 * 60);

    await updateWorkout(alice, id, { name: "Push (edited)", date: fromDateKey("2026-12-02"), exercises: [{ exerciseId: squat, sets: [{ reps: 3, weightKg: 70 }] }] });
    const edited = (await getWorkout(alice, id))!;
    expect(edited.name).toBe("Push (edited)");
    expect(edited.durationMin).toBeNull();
    expect(edited.exercises).toHaveLength(1);
    expect(await prisma.workoutSet.count({ where: { workoutExercise: { workoutId: id } } })).toBe(1);
  });

  it("tracks personal records and last sets", async () => {
    await createWorkout(alice, { name: "Legs", date: fromDateKey("2026-12-05"), exercises: [{ exerciseId: squat, sets: [{ reps: 5, weightKg: 65 }, { reps: 8, weightKg: 55 }] }] });
    const prs = await getPersonalRecords(alice, fromDateKey("2026-12-11"));
    const sq = prs.find((r) => r.exerciseId === squat)!;
    expect(sq.heaviest).toMatchObject({ weightKg: 70, reps: 3 });
    // 70 x (1 + 3/30) = 77 beats 65 x (1 + 5/30) = 75.8.
    expect(sq.bestOneRepMax).toMatchObject({ valueKg: 77, weightKg: 70, reps: 3 });
    const last = await getLastSets(alice, [squat]);
    expect(last.get(squat)).toEqual([{ reps: 5, weightKg: 65 }, { reps: 8, weightKg: 55 }]);
  });

  it("keeps custom exercises, workouts and plans private", async () => {
    const mine = await createExercise(alice, { name: "Alice's curl", muscleGroup: "ARMS" });
    expect((await listExercises(alice)).some((e) => e.id === mine.id)).toBe(true);
    expect((await listExercises(bob)).some((e) => e.id === mine.id)).toBe(false);
    await expect(
      createWorkout(bob, { name: "Sneaky", date: fromDateKey("2026-12-05"), exercises: [{ exerciseId: mine.id, sets: [{ reps: 5, weightKg: 10 }] }] }),
    ).rejects.toThrow(ExerciseNotAvailableError);

    const { items } = await listWorkouts(alice);
    expect(await getWorkout(bob, items[0].id)).toBeNull();
    await expect(deleteWorkout(bob, items[0].id)).rejects.toThrow(WorkoutNotFoundError);
    await expect(updateWorkout(bob, items[0].id, { name: "x", date: fromDateKey("2026-12-05"), exercises: [{ exerciseId: bench, sets: [{ reps: 1, weightKg: 1 }] }] })).rejects.toThrow(WorkoutNotFoundError);
    expect((await listWorkouts(bob)).total).toBe(0);
  });

  it("links workouts to plans, ignores other users' plans and keeps workouts when a plan is deleted", async () => {
    const plan = await createPlan(alice, { name: "Upper A", description: undefined, exercises: [{ exerciseId: bench, targetSets: 3, targetReps: 8 }] });
    const viaBob = await createWorkout(bob, { name: "Bob", date: fromDateKey("2026-12-05"), planId: plan.id, exercises: [{ exerciseId: bench, sets: [{ reps: 5, weightKg: 20 }] }] });
    expect((await getWorkout(bob, viaBob.id))!.planId).toBeNull();

    const w = await createWorkout(alice, { name: "Upper A", date: fromDateKey("2026-12-06"), planId: plan.id, exercises: [{ exerciseId: bench, sets: [{ reps: 8, weightKg: 40 }] }] });
    expect((await listPlans(alice))[0]).toMatchObject({ name: "Upper A", timesUsed: 1 });
    await expect(deletePlan(bob, plan.id)).rejects.toThrow(WorkoutNotFoundError);
    await deletePlan(alice, plan.id);
    const after = (await getWorkout(alice, w.id))!;
    expect(after.planId).toBeNull();
    expect(after.exercises).toHaveLength(1);
  });

  it("enforces set and duration limits in the database", async () => {
    await expect(
      createWorkout(alice, { name: "Bad", date: fromDateKey("2026-12-07"), durationMin: 700, exercises: [{ exerciseId: bench, sets: [{ reps: 5, weightKg: 10 }] }] }),
    ).rejects.toThrow();
    await expect(
      createWorkout(alice, { name: "Bad", date: fromDateKey("2026-12-07"), exercises: [{ exerciseId: bench, sets: [{ reps: 5, weightKg: -5 }] }] }),
    ).rejects.toThrow();
  });
});

describe("account deletion", () => {
  it("removes a user with custom foods, exercises, workouts and plans, and leaves the catalogue alone", async () => {
    const { deleteUsersAndData } = await import("@/lib/db/delete-users");
    const { createCustomFood } = await import("@/lib/services/foods");
    const { addFoodEntry } = await import("@/lib/services/diary");
    const { customFoodSchema } = await import("@/lib/validations/food");

    const carol = (await createUser({ name: "Carol", email: uniqueEmail(), password: "secret123" })).id;
    const food = await createCustomFood(
      carol,
      customFoodSchema.parse({ name: "Carol's dal", category: "PULSES", dietType: "VEG", basis: "PER_100G", servingSize: 150, calories: 120, proteinG: 7, carbsG: 20, fatG: 1 }),
    );
    await addFoodEntry(carol, { date: fromDateKey("2026-12-05"), mealType: "LUNCH", foodId: food.id, quantity: 150, unit: "G" });
    const ex = await createExercise(carol, { name: "Carol's row", muscleGroup: "BACK" });
    await createPlan(carol, { name: "Plan", description: undefined, exercises: [{ exerciseId: ex.id, targetSets: 3, targetReps: 10 }] });
    await createWorkout(carol, { name: "W", date: fromDateKey("2026-12-05"), exercises: [{ exerciseId: ex.id, sets: [{ reps: 10, weightKg: 20 }] }, { exerciseId: bench, sets: [{ reps: 5, weightKg: 40 }] }] });

    // A plain cascade from the user trips over the custom exercise still used by the workout.
    await expect(prisma.user.delete({ where: { id: carol } })).rejects.toThrow();

    expect(await deleteUsersAndData(prisma, [carol])).toBe(1);
    expect(await prisma.user.count({ where: { id: carol } })).toBe(0);
    expect(await prisma.food.count({ where: { userId: carol } })).toBe(0);
    expect(await prisma.exercise.count({ where: { userId: carol } })).toBe(0);
    expect(await prisma.exercise.count({ where: { id: bench } })).toBe(1);
  });
});
