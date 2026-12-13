import { diffInDays } from "@/lib/dates";

/** Pure weight-trend maths, shared by the dashboard and the weight page. No DB access. */

export type WeightPoint = { date: Date; weightKg: number };

/**
 * Rate of change per 7 days between the latest entry and the entry closest to a week before it.
 * Returns null when no earlier entry falls 4-14 days back: a single entry or a long gap is not a
 * weekly change, and we never fill gaps with invented values.
 */
export function weeklyChange(points: WeightPoint[]): { perWeekKg: number; spanDays: number } | null {
  if (points.length < 2) return null;
  const sorted = [...points].sort((a, b) => a.date.getTime() - b.date.getTime());
  const latest = sorted[sorted.length - 1];

  let best: WeightPoint | null = null;
  let bestDistance = Infinity;
  for (const p of sorted) {
    const span = diffInDays(latest.date, p.date);
    if (span < 4 || span > 14) continue;
    const distance = Math.abs(span - 7);
    if (distance < bestDistance) {
      best = p;
      bestDistance = distance;
    }
  }
  if (!best) return null;

  const spanDays = diffInDays(latest.date, best.date);
  const perWeekKg = ((latest.weightKg - best.weightKg) / spanDays) * 7;
  return { perWeekKg: Math.round(perWeekKg * 100) / 100, spanDays };
}

export function progressToTarget(startKg: number, currentKg: number, targetKg: number) {
  const total = targetKg - startKg;
  const gained = currentKg - startKg;
  const remaining = Math.max(0, targetKg - currentKg);
  const pct = total <= 0 ? 100 : Math.max(0, Math.min(100, Math.round((gained / total) * 100)));
  return { gained, remaining, pct };
}

const DAY_MS = 86_400_000;

export type PeriodAverage = { start: Date; averageKg: number; entries: number; minKg: number; maxKg: number };

/** Monday-start weeks or calendar months, newest first. Only periods with entries are returned. */
export function averagesByPeriod(points: WeightPoint[], period: "week" | "month"): PeriodAverage[] {
  const buckets = new Map<number, number[]>();
  for (const p of points) {
    const d = p.date;
    let start: Date;
    if (period === "month") {
      start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
    } else {
      const dow = d.getUTCDay();
      start = new Date(d.getTime() - (dow === 0 ? 6 : dow - 1) * DAY_MS);
    }
    const key = start.getTime();
    buckets.set(key, [...(buckets.get(key) ?? []), p.weightKg]);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([key, values]) => ({
      start: new Date(key),
      averageKg: Math.round((values.reduce((n, v) => n + v, 0) / values.length) * 100) / 100,
      entries: values.length,
      minKg: Math.min(...values),
      maxKg: Math.max(...values),
    }));
}

export type Trend = { perWeekKg: number; entries: number; spanDays: number; fromDate: Date; toDate: Date };

/**
 * Least-squares slope over the last `windowDays` of entries. Needs at least 4 weigh-ins spanning
 * 10+ days: daily weight swings by 1-2 kg with water and food, so fewer points say nothing reliable.
 */
export function linearTrend(points: WeightPoint[], windowDays = 28): Trend | null {
  if (points.length < 4) return null;
  const sorted = [...points].sort((a, b) => a.date.getTime() - b.date.getTime());
  const last = sorted[sorted.length - 1].date.getTime();
  const recent = sorted.filter((p) => last - p.date.getTime() <= windowDays * DAY_MS);
  if (recent.length < 4) return null;
  const spanDays = (last - recent[0].date.getTime()) / DAY_MS;
  if (spanDays < 10) return null;

  const xs = recent.map((p) => (p.date.getTime() - recent[0].date.getTime()) / DAY_MS);
  const ys = recent.map((p) => p.weightKg);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  return {
    perWeekKg: Math.round((num / den) * 7 * 100) / 100,
    entries: n,
    spanDays: Math.round(spanDays),
    fromDate: recent[0].date,
    toDate: recent[n - 1].date,
  };
}

export type TargetEstimate =
  | { status: "reached" }
  | { status: "insufficient-data" }
  | { status: "not-gaining"; perWeekKg: number }
  | { status: "estimate"; weeks: number; date: Date; perWeekKg: number };

/**
 * Projects the current trend forward. It is an extrapolation, not a promise: the UI labels it
 * as an estimate and hides it when the trend is flat or negative.
 */
export function estimateTargetDate(currentKg: number, targetKg: number, trend: Trend | null, from: Date): TargetEstimate {
  if (currentKg >= targetKg) return { status: "reached" };
  if (!trend) return { status: "insufficient-data" };
  // Below ~50 g/week the projection runs to years and is meaningless.
  if (trend.perWeekKg < 0.05) return { status: "not-gaining", perWeekKg: trend.perWeekKg };
  const weeks = Math.ceil((targetKg - currentKg) / trend.perWeekKg);
  return { status: "estimate", weeks, date: new Date(from.getTime() + weeks * 7 * DAY_MS), perWeekKg: trend.perWeekKg };
}
