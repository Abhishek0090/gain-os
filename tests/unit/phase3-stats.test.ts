import { describe, expect, it } from "vitest";
import { addDays, fromDateKey } from "@/lib/dates";
import { averagesByPeriod, estimateTargetDate, linearTrend } from "@/lib/services/weight-stats";
import { estimatedOneRepMax, personalRecords, setVolume, weeklyFrequency, type SetRecord } from "@/lib/services/workout-stats";
import { planSchema, workoutSchema } from "@/lib/validations/workout";

const p = (key: string, weightKg: number) => ({ date: fromDateKey(key), weightKg });

describe("averagesByPeriod", () => {
  const pts = [p("2026-11-30", 52), p("2026-12-02", 52.4), p("2026-12-06", 52.6), p("2026-12-07", 53)];

  it("groups by Monday-start week, newest first", () => {
    const weeks = averagesByPeriod(pts, "week");
    expect(weeks).toHaveLength(2);
    expect(weeks[0]).toMatchObject({ averageKg: 53, entries: 1 });
    expect(weeks[0].start.toISOString().slice(0, 10)).toBe("2026-12-07");
    // 30 Nov (Mon) to 6 Dec (Sun) is one week.
    expect(weeks[1]).toMatchObject({ averageKg: 52.33, entries: 3, minKg: 52, maxKg: 52.6 });
  });

  it("groups by calendar month", () => {
    const months = averagesByPeriod(pts, "month");
    expect(months.map((m) => m.entries)).toEqual([3, 1]);
  });
});

describe("linearTrend", () => {
  it("needs 4+ weigh-ins over 10+ days", () => {
    expect(linearTrend([p("2026-12-01", 52), p("2026-12-05", 52.2), p("2026-12-10", 52.5)])).toBeNull();
    expect(linearTrend([p("2026-12-01", 52), p("2026-12-02", 52.1), p("2026-12-03", 52.2), p("2026-12-04", 52.3)])).toBeNull();
  });

  it("fits a straight line and reports kg per week", () => {
    // Exactly +0.1 kg/day = +0.7 kg/week.
    const pts = Array.from({ length: 8 }, (_, i) => ({ date: addDays(fromDateKey("2026-11-20"), i * 2), weightKg: 52 + i * 0.2 }));
    expect(linearTrend(pts)).toMatchObject({ perWeekKg: 0.7, entries: 8, spanDays: 14 });
  });

  it("ignores entries older than the window", () => {
    const old = [p("2026-01-01", 40), p("2026-01-05", 40)];
    const recent = [p("2026-12-01", 52), p("2026-12-05", 52), p("2026-12-08", 52), p("2026-12-12", 52)];
    expect(linearTrend([...old, ...recent])?.perWeekKg).toBe(0);
  });
});

describe("estimateTargetDate", () => {
  const trend = { perWeekKg: 0.5, entries: 6, spanDays: 21, fromDate: new Date(), toDate: new Date() };
  const from = fromDateKey("2026-12-11");

  it("projects the current rate forward", () => {
    const e = estimateTargetDate(52, 54, trend, from);
    expect(e).toMatchObject({ status: "estimate", weeks: 4 });
    if (e.status === "estimate") expect(e.date.toISOString().slice(0, 10)).toBe("2027-01-08");
  });

  it("declines to estimate without data or without an upward trend", () => {
    expect(estimateTargetDate(52, 60, null, from).status).toBe("insufficient-data");
    expect(estimateTargetDate(52, 60, { ...trend, perWeekKg: -0.2 }, from).status).toBe("not-gaining");
    expect(estimateTargetDate(52, 60, { ...trend, perWeekKg: 0.01 }, from).status).toBe("not-gaining");
    expect(estimateTargetDate(60.2, 60, trend, from).status).toBe("reached");
  });
});

describe("workout stats", () => {
  it("estimates one-rep max only where the formula is reasonable", () => {
    expect(estimatedOneRepMax(100, 1)).toBe(100);
    expect(estimatedOneRepMax(60, 10)).toBe(80);
    expect(estimatedOneRepMax(60, 15)).toBeNull();
    expect(estimatedOneRepMax(0, 5)).toBeNull();
  });

  it("sums volume", () => {
    expect(setVolume([{ reps: 10, weightKg: 40 }, { reps: 8, weightKg: 42.5 }])).toBe(740);
  });

  it("finds heaviest set, best estimated max and bodyweight reps per exercise", () => {
    const base = { exerciseName: "Bench press", muscleGroup: "CHEST" as const };
    const sets: SetRecord[] = [
      { ...base, exerciseId: "bench", date: fromDateKey("2026-11-01"), reps: 10, weightKg: 50 },
      { ...base, exerciseId: "bench", date: fromDateKey("2026-11-08"), reps: 3, weightKg: 60 },
      { ...base, exerciseId: "bench", date: fromDateKey("2026-11-15"), reps: 5, weightKg: 60 },
      { exerciseId: "pushup", exerciseName: "Push-up", muscleGroup: "CHEST", date: fromDateKey("2026-11-02"), reps: 25, weightKg: 0 },
      { exerciseId: "pushup", exerciseName: "Push-up", muscleGroup: "CHEST", date: fromDateKey("2026-11-09"), reps: 30, weightKg: 0 },
    ];
    const prs = personalRecords(sets);
    const bench = prs.find((r) => r.exerciseId === "bench")!;
    expect(bench.heaviest).toMatchObject({ weightKg: 60, reps: 5 });
    expect(bench.heaviest!.date.toISOString().slice(0, 10)).toBe("2026-11-15");
    expect(bench.bestOneRepMax).toMatchObject({ valueKg: 70, weightKg: 60, reps: 5 });
    expect(bench.totalSets).toBe(3);
    const pushup = prs.find((r) => r.exerciseId === "pushup")!;
    expect(pushup.heaviest).toBeNull();
    expect(pushup.mostReps?.reps).toBe(30);
    expect(prs[0].exerciseId).toBe("bench"); // most recently trained first
  });

  it("counts sessions per week, oldest first, with empty weeks", () => {
    const today = fromDateKey("2026-12-11"); // Friday
    const weeks = weeklyFrequency([fromDateKey("2026-12-08"), fromDateKey("2026-12-10"), fromDateKey("2026-11-30"), fromDateKey("2026-10-01")], today, 4);
    expect(weeks.map((w) => w.sessions)).toEqual([0, 0, 1, 2]);
    expect(weeks[3].weekStart.toISOString().slice(0, 10)).toBe("2026-12-07");
  });
});

describe("workout validation", () => {
  const base = { name: "Push", date: "2026-12-11", exercises: [{ exerciseId: "x", sets: [{ reps: 8, weightKg: 40 }] }] };

  it("accepts a session and treats empty duration as not recorded", () => {
    const v = workoutSchema.parse({ ...base, durationMin: "" });
    expect(v.durationMin).toBeUndefined();
    expect(workoutSchema.parse({ ...base, durationMin: Number.NaN }).durationMin).toBeUndefined();
  });

  it("rejects empty sessions, bad reps and negative weight", () => {
    expect(workoutSchema.safeParse({ ...base, exercises: [] }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...base, exercises: [{ exerciseId: "x", sets: [] }] }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...base, exercises: [{ exerciseId: "x", sets: [{ reps: 0, weightKg: 10 }] }] }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...base, exercises: [{ exerciseId: "x", sets: [{ reps: 2.5, weightKg: 10 }] }] }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...base, exercises: [{ exerciseId: "x", sets: [{ reps: 5, weightKg: -1 }] }] }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...base, durationMin: 601 }).success).toBe(false);
  });

  it("validates plans", () => {
    expect(planSchema.safeParse({ name: "A", exercises: [{ exerciseId: "x", targetSets: 3, targetReps: 10 }] }).success).toBe(true);
    expect(planSchema.safeParse({ name: "A", exercises: [{ exerciseId: "x", targetSets: 0, targetReps: 10 }] }).success).toBe(false);
  });
});
