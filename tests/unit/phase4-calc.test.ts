import { describe, expect, it } from "vitest";
import { cumulativeByDay, monthPace, purchaseValue, spendByCategory, valueByFood } from "@/lib/services/budget-calc";
import { journalPatterns, splitFoods, timeBucket, type JournalPoint } from "@/lib/services/journal-stats";
import { journalSchema } from "@/lib/validations/journal";
import { monthKey, monthStart, purchaseSchema } from "@/lib/validations/budget";

const soya = { basis: "PER_100G" as const, servingSize: 50, calories: 345, proteinG: 52, carbsG: 33, fatG: 0.5 };
const egg = { basis: "PER_PIECE" as const, servingSize: 50, calories: 78, proteinG: 6.3, carbsG: 0.6, fatG: 5.3 };
const ghee = { basis: "PER_100G" as const, servingSize: 5, calories: 900, proteinG: 0, carbsG: 0, fatG: 99.8 };

describe("purchaseValue", () => {
  it("computes cost per serving and per gram of protein", () => {
    // 1 kg soya chunks for 180: 20 servings, 520 g protein.
    expect(purchaseValue(soya, 1000, "G", 180)).toMatchObject({ servings: 20, proteinG: 520, costPerServing: 9, costPerGramProtein: 0.35 });
  });

  it("works for pieces", () => {
    // 30 eggs for 210: 7 per egg, 189 g protein.
    expect(purchaseValue(egg, 30, "PIECE", 210)).toMatchObject({ servings: 30, costPerServing: 7, costPerGramProtein: 1.11 });
  });

  it("returns null when it can't be computed, and no protein figure for protein-free food", () => {
    expect(purchaseValue(soya, 2, "PIECE", 100)).toBeNull();
    expect(purchaseValue(soya, 0, "G", 100)).toBeNull();
    expect(purchaseValue(ghee, 500, "G", 300)?.costPerGramProtein).toBeNull();
  });
});

describe("valueByFood", () => {
  it("combines purchases by totals and sorts cheapest protein first", () => {
    const rows = valueByFood([
      { foodId: "egg", name: "Egg", food: egg, quantity: 30, unit: "PIECE", price: 210 },
      { foodId: "soya", name: "Soya", food: soya, quantity: 1000, unit: "G", price: 180 },
      { foodId: "soya", name: "Soya", food: soya, quantity: 200, unit: "G", price: 60 },
      { foodId: "ghee", name: "Ghee", food: ghee, quantity: 500, unit: "G", price: 300 },
    ]);
    expect(rows.map((r) => r.foodId)).toEqual(["soya", "egg", "ghee"]);
    // 240 for 624 g protein, not the average of two ratios.
    expect(rows[0]).toMatchObject({ purchases: 2, totalSpent: 240, totalProteinG: 624, costPerGramProtein: 0.38 });
    expect(rows[2].costPerGramProtein).toBeNull();
  });
});

describe("spending", () => {
  it("groups by category with shares, largest first", () => {
    const rows = spendByCategory([
      { category: "DAIRY", price: 300 },
      { category: "GRAINS", price: 100 },
      { category: "DAIRY", price: 100 },
    ]);
    expect(rows).toEqual([
      { category: "DAIRY", amount: 400, share: 0.8 },
      { category: "GRAINS", amount: 100, share: 0.2 },
    ]);
  });

  it("projects the current month only once something was bought", () => {
    const cur = monthPace({ spent: 2000, budget: 6000, daysInMonth: 30, daysElapsed: 10, isCurrentMonth: true });
    expect(cur).toMatchObject({ dailyAverage: 200, projected: 6000, remaining: 4000, dailyBudget: 200 });
    // 4000 left over 21 days (day 10 included).
    expect(cur.dailyAllowanceLeft).toBe(190.48);
    expect(monthPace({ spent: 0, budget: 6000, daysInMonth: 30, daysElapsed: 10, isCurrentMonth: true }).projected).toBeNull();
    const past = monthPace({ spent: 3100, budget: 3000, daysInMonth: 31, daysElapsed: 31, isCurrentMonth: false });
    expect(past).toMatchObject({ dailyAverage: 100, projected: null, remaining: -100, dailyAllowanceLeft: null });
  });

  it("builds a running total per day", () => {
    expect(cumulativeByDay([{ day: 1, price: 100 }, { day: 3, price: 50 }, { day: 3, price: 25 }, { day: 9, price: 999 }], 4)).toEqual([
      { day: 1, spent: 100 },
      { day: 2, spent: 100 },
      { day: 3, spent: 175 },
      { day: 4, spent: 175 },
    ]);
  });

  it("parses months and purchases", () => {
    expect(monthStart("2026-02").toISOString().slice(0, 10)).toBe("2026-02-01");
    expect(monthKey(new Date(Date.UTC(2026, 11, 11)))).toBe("2026-12");
    expect(purchaseSchema.safeParse({ productName: "Milk", category: "DAIRY", quantity: 1, unit: "ML", price: 0, purchasedOn: "2026-12-01" }).success).toBe(true);
    expect(purchaseSchema.safeParse({ productName: "Milk", category: "DAIRY", quantity: 0, unit: "ML", price: 10, purchasedOn: "2026-12-01" }).success).toBe(false);
    expect(purchaseSchema.safeParse({ productName: "Milk", category: "DAIRY", quantity: 1, unit: "ML", price: -1, purchasedOn: "2026-12-01" }).success).toBe(false);
  });
});

describe("journal", () => {
  it("splits foods written in different ways", () => {
    expect(splitFoods("Rajma, rice and curd")).toEqual(["rajma", "rice", "curd"]);
    expect(splitFoods("dal + roti; Dal\nchai with biscuits")).toEqual(["dal", "roti", "chai", "biscuits"]);
  });

  it("buckets meal times", () => {
    expect(["06:00", "12:00", "18:30", "23:15", "02:00"].map(timeBucket)).toEqual(["morning", "afternoon", "evening", "night", "night"]);
  });

  const entry = (mealTime: string, foods: string, energy: number, tolerance: JournalPoint["tolerance"]): JournalPoint => ({ mealTime, foods, appetite: 3, fullness: 4, energy, tolerance });

  it("only reports patterns with enough entries", () => {
    expect(journalPatterns([entry("08:00", "oats", 3, "GOOD")]).enoughData).toBe(false);
  });

  it("counts foods noted next to entries that didn't sit well, without implying cause", () => {
    const p = journalPatterns([
      entry("08:00", "oats, milk", 4, "GOOD"),
      entry("13:00", "rajma, rice", 2, "POOR"),
      entry("20:00", "rajma, roti", 3, "POOR"),
      entry("13:00", "dal, rice", 4, "GOOD"),
      entry("09:00", "oats, banana", 5, "GOOD"),
      entry("21:00", "paneer, roti", 3, "OKAY"),
    ]);
    expect(p.enoughData).toBe(true);
    expect(p.tolerance).toEqual({ GOOD: 3, OKAY: 1, POOR: 2 });
    expect(p.averages.energy).toBe(3.5);
    expect(p.notedWithPoor[0]).toMatchObject({ food: "rajma", poor: 2, total: 2 });
    expect(p.notedWithPoor.map((f) => f.food)).toEqual(["rajma", "rice", "roti"]);
    expect(p.byTime.find((b) => b.bucket === "morning")).toMatchObject({ count: 2, energy: 4.5, poor: 0 });
  });

  it("validates entries", () => {
    const base = { date: "2026-12-11", mealTime: "08:30", foods: "oats", appetite: 3, fullness: 3, energy: 3, tolerance: "GOOD" };
    expect(journalSchema.safeParse(base).success).toBe(true);
    expect(journalSchema.safeParse({ ...base, mealTime: "24:00" }).success).toBe(false);
    expect(journalSchema.safeParse({ ...base, energy: 6 }).success).toBe(false);
    expect(journalSchema.safeParse({ ...base, tolerance: "BAD" }).success).toBe(false);
  });
});
