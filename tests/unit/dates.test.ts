import { describe, expect, it } from "vitest";
import { addDays, daysInMonth, diffInDays, fromDateKey, isValidTimezone, startOfMonth, startOfWeek, toDateKey, today, todayKey } from "@/lib/dates";

describe("date helpers", () => {
  it("returns the local calendar day for a timezone", () => {
    // 2026-03-01 20:00 UTC is already 2 March in India (UTC+5:30) but still 1 March in New York.
    const now = new Date("2026-03-01T20:00:00Z");
    expect(todayKey("Asia/Kolkata", now)).toBe("2026-03-02");
    expect(todayKey("America/New_York", now)).toBe("2026-03-01");
  });

  it("represents days as UTC midnight", () => {
    const d = today("Asia/Kolkata", new Date("2026-03-01T20:00:00Z"));
    expect(d.toISOString()).toBe("2026-03-02T00:00:00.000Z");
  });

  it("falls back to the default timezone for unknown zones", () => {
    expect(isValidTimezone("Not/AZone")).toBe(false);
    expect(todayKey("Not/AZone", new Date("2026-03-01T20:00:00Z"))).toBe("2026-03-02");
  });

  it("round-trips date keys and rejects bad input", () => {
    expect(toDateKey(fromDateKey("2026-12-11"))).toBe("2026-12-11");
    expect(() => fromDateKey("11-12-2026")).toThrow();
  });

  it("does month and week arithmetic", () => {
    const d = fromDateKey("2026-02-18"); // Wednesday
    expect(toDateKey(startOfMonth(d))).toBe("2026-02-01");
    expect(daysInMonth(d)).toBe(28);
    expect(toDateKey(startOfWeek(d))).toBe("2026-02-16");
    expect(toDateKey(startOfWeek(fromDateKey("2026-02-22")))).toBe("2026-02-16"); // Sunday
    expect(toDateKey(addDays(d, 14))).toBe("2026-03-04");
    expect(diffInDays(fromDateKey("2026-03-04"), d)).toBe(14);
  });
});
