import type { MuscleGroup } from "@/lib/generated/prisma/enums";

/** Pure workout maths: personal records, estimated one-rep max, volume and weekly frequency. */

const DAY_MS = 86_400_000;

/**
 * Epley estimate. Only used for 1-12 reps, where it is reasonably close; beyond that the
 * formula overstates strength, so no estimate is shown.
 */
export function estimatedOneRepMax(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > 12) return null;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function setVolume(sets: { reps: number; weightKg: number }[]) {
  return Math.round(sets.reduce((n, s) => n + s.reps * s.weightKg, 0));
}

export type SetRecord = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  date: Date;
  reps: number;
  weightKg: number;
};

export type PersonalRecord = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  /** Heaviest set; ties go to more reps, then the earlier date (when it was first achieved). */
  heaviest: { weightKg: number; reps: number; date: Date } | null;
  bestOneRepMax: { valueKg: number; weightKg: number; reps: number; date: Date } | null;
  /** For bodyweight work (weight 0): most reps in one set. */
  mostReps: { reps: number; date: Date } | null;
  totalSets: number;
  lastDate: Date;
};

export function personalRecords(sets: SetRecord[]): PersonalRecord[] {
  const byExercise = new Map<string, PersonalRecord>();
  const sorted = [...sets].sort((a, b) => a.date.getTime() - b.date.getTime());

  for (const s of sorted) {
    let pr = byExercise.get(s.exerciseId);
    if (!pr) {
      pr = { exerciseId: s.exerciseId, exerciseName: s.exerciseName, muscleGroup: s.muscleGroup, heaviest: null, bestOneRepMax: null, mostReps: null, totalSets: 0, lastDate: s.date };
      byExercise.set(s.exerciseId, pr);
    }
    pr.totalSets += 1;
    pr.lastDate = s.date;

    if (s.weightKg > 0) {
      const h = pr.heaviest;
      if (!h || s.weightKg > h.weightKg || (s.weightKg === h.weightKg && s.reps > h.reps)) {
        pr.heaviest = { weightKg: s.weightKg, reps: s.reps, date: s.date };
      }
      const e = estimatedOneRepMax(s.weightKg, s.reps);
      if (e !== null && (!pr.bestOneRepMax || e > pr.bestOneRepMax.valueKg)) {
        pr.bestOneRepMax = { valueKg: e, weightKg: s.weightKg, reps: s.reps, date: s.date };
      }
    } else if (!pr.mostReps || s.reps > pr.mostReps.reps) {
      pr.mostReps = { reps: s.reps, date: s.date };
    }
  }

  return [...byExercise.values()].sort((a, b) => b.lastDate.getTime() - a.lastDate.getTime());
}

/** Sessions per Monday-start week for the `weeks` weeks ending with the week containing `today`. Oldest first. */
export function weeklyFrequency(dates: Date[], today: Date, weeks = 8) {
  const dow = today.getUTCDay();
  const thisWeek = today.getTime() - (dow === 0 ? 6 : dow - 1) * DAY_MS;
  const result = Array.from({ length: weeks }, (_, i) => ({ weekStart: new Date(thisWeek - (weeks - 1 - i) * 7 * DAY_MS), sessions: 0 }));
  for (const d of dates) {
    const idx = Math.floor((d.getTime() - result[0].weekStart.getTime()) / (7 * DAY_MS));
    if (idx >= 0 && idx < weeks) result[idx].sessions += 1;
  }
  return result;
}
