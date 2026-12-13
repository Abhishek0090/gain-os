import type { Tolerance } from "@/lib/generated/prisma/enums";

/**
 * Descriptive counts from the user's own journal. Nothing here infers causes: the UI presents
 * these as "how often you noted X", with a clear note that they are not medical findings.
 */

export type JournalPoint = {
  mealTime: string; // HH:MM
  foods: string;
  appetite: number;
  fullness: number;
  energy: number;
  tolerance: Tolerance;
};

export const MIN_ENTRIES_FOR_PATTERNS = 5;

/** Splits "dal, rice and curd" into ["dal", "rice", "curd"]. */
export function splitFoods(text: string): string[] {
  return [
    ...new Set(
      text
        .toLowerCase()
        .split(/,|;|\n|\band\b|\bwith\b|\+|&/)
        .map((s) => s.replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim())
        .filter((s) => s.length >= 2 && s.length <= 40),
    ),
  ];
}

export type TimeBucket = "morning" | "afternoon" | "evening" | "night";

export function timeBucket(mealTime: string): TimeBucket {
  const h = Number(mealTime.slice(0, 2));
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 22) return "evening";
  return "night";
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export function journalPatterns(entries: JournalPoint[]) {
  const tolerance: Record<Tolerance, number> = { GOOD: 0, OKAY: 0, POOR: 0 };
  for (const e of entries) tolerance[e.tolerance] += 1;

  const buckets: TimeBucket[] = ["morning", "afternoon", "evening", "night"];
  const byTime = buckets.map((bucket) => {
    const xs = entries.filter((e) => timeBucket(e.mealTime) === bucket);
    return {
      bucket,
      count: xs.length,
      energy: avg(xs.map((e) => e.energy)),
      fullness: avg(xs.map((e) => e.fullness)),
      appetite: avg(xs.map((e) => e.appetite)),
      poor: xs.filter((e) => e.tolerance === "POOR").length,
    };
  });

  // How often each food appears overall, and in entries the user marked as not sitting well.
  const foodCounts = new Map<string, { total: number; poor: number; energy: number[] }>();
  for (const e of entries) {
    for (const f of splitFoods(e.foods)) {
      const c = foodCounts.get(f) ?? { total: 0, poor: 0, energy: [] };
      c.total += 1;
      if (e.tolerance === "POOR") c.poor += 1;
      c.energy.push(e.energy);
      foodCounts.set(f, c);
    }
  }
  const foods = [...foodCounts.entries()].map(([food, c]) => ({ food, total: c.total, poor: c.poor, energy: avg(c.energy) }));

  return {
    count: entries.length,
    enoughData: entries.length >= MIN_ENTRIES_FOR_PATTERNS,
    averages: {
      appetite: avg(entries.map((e) => e.appetite)),
      fullness: avg(entries.map((e) => e.fullness)),
      energy: avg(entries.map((e) => e.energy)),
    },
    tolerance,
    byTime,
    /** Foods noted 2+ times, at least once with a "poor" entry, most "poor" notes first. */
    notedWithPoor: foods
      .filter((f) => f.total >= 2 && f.poor >= 1)
      .sort((a, b) => b.poor / b.total - a.poor / a.total || b.poor - a.poor)
      .slice(0, 6),
    mostLogged: [...foods].sort((a, b) => b.total - a.total).slice(0, 8),
  };
}
