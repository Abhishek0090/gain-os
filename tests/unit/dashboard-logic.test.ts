import { describe, expect, it } from "vitest";
import { fromDateKey } from "@/lib/dates";
import { progressToTarget, weeklyChange } from "@/lib/services/weight-stats";
import { buildNextSteps, type NextStepInput } from "@/lib/services/next-steps";

const p = (key: string, weightKg: number) => ({ date: fromDateKey(key), weightKg });

describe("weeklyChange", () => {
  it("returns null without two entries", () => {
    expect(weeklyChange([])).toBeNull();
    expect(weeklyChange([p("2026-12-01", 52)])).toBeNull();
  });

  it("uses the entry closest to 7 days before the latest", () => {
    const res = weeklyChange([p("2026-12-01", 52), p("2026-12-04", 52.2), p("2026-12-08", 52.7), p("2026-12-11", 53)]);
    // 12-04 is exactly 7 days before 12-11.
    expect(res).toEqual({ perWeekKg: 0.8, spanDays: 7 });
  });

  it("normalises a 10-day span to a per-week rate", () => {
    expect(weeklyChange([p("2026-12-01", 52), p("2026-12-11", 53)])).toEqual({ perWeekKg: 0.7, spanDays: 10 });
  });

  it("refuses spans that are too short or too long", () => {
    expect(weeklyChange([p("2026-12-09", 52), p("2026-12-11", 53)])).toBeNull();
    expect(weeklyChange([p("2026-11-01", 50), p("2026-12-11", 53)])).toBeNull();
  });

  it("does not depend on input order", () => {
    expect(weeklyChange([p("2026-12-11", 53), p("2026-12-04", 52.2)])).toEqual({ perWeekKg: 0.8, spanDays: 7 });
  });
});

describe("progressToTarget", () => {
  it("computes gained, remaining and a clamped percentage", () => {
    expect(progressToTarget(52, 54, 60)).toEqual({ gained: 2, remaining: 6, pct: 25 });
    expect(progressToTarget(52, 51, 60).pct).toBe(0);
    expect(progressToTarget(52, 61, 60)).toMatchObject({ remaining: 0, pct: 100 });
  });
});

describe("buildNextSteps", () => {
  const base: NextStepInput = {
    weighedToday: true,
    calories: { eaten: 0, target: 2590 },
    protein: { eaten: 0, target: 94 },
    workouts: { done: 0, goal: 3, daysLeftInWeek: 5 },
    spend: { spent: 0, budget: 6000, elapsedDays: 11, totalDays: 31 },
  };

  it("asks for a weigh-in only when today's weight is missing", () => {
    expect(buildNextSteps(base).some((s) => s.id === "weigh")).toBe(false);
    expect(buildNextSteps({ ...base, weighedToday: false })[0].id).toBe("weigh");
  });

  it("reports the remaining calorie and protein gap from real totals", () => {
    const steps = buildNextSteps({ ...base, calories: { eaten: 1590, target: 2590 }, protein: { eaten: 90, target: 94 } });
    expect(steps.find((s) => s.id === "gap")?.text).toBe("1,000 kcal and 4 g protein left to reach today's target.");
  });

  it("marks targets reached", () => {
    const steps = buildNextSteps({ ...base, calories: { eaten: 2600, target: 2590 }, protein: { eaten: 100, target: 94 } });
    expect(steps.find((s) => s.id === "hit")?.tone).toBe("good");
  });

  it("flags when the workout goal can no longer fit in the week", () => {
    const steps = buildNextSteps({ ...base, workouts: { done: 0, goal: 5, daysLeftInWeek: 2 } });
    expect(steps.find((s) => s.id === "workouts")?.tone).toBe("info");
  });

  it("flags spending ahead of budget pace only with real purchases", () => {
    expect(buildNextSteps(base).some((s) => s.id === "spend")).toBe(false);
    const steps = buildNextSteps({ ...base, spend: { spent: 4000, budget: 6000, elapsedDays: 11, totalDays: 31 } });
    expect(steps.some((s) => s.id === "spend")).toBe(true);
  });
});
