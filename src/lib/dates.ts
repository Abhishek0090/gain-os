/**
 * Calendar-date helpers. Day-level records (meals, weight, workouts) are stored as Postgres DATE,
 * which Prisma maps to a JS Date at 00:00 UTC. These helpers keep every "day" in that form so
 * comparisons never drift with the server's timezone.
 */

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

/** YYYY-MM-DD for "now" in the given IANA timezone. */
export function todayKey(timezone: string = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTimezone(timezone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Today in the user's timezone, as a UTC-midnight Date suitable for DATE columns. */
export function today(timezone: string = DEFAULT_TIMEZONE, now: Date = new Date()): Date {
  return fromDateKey(todayKey(timezone, now));
}

export function fromDateKey(key: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error(`Invalid date key: ${key}`);
  const d = new Date(`${key}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date key: ${key}`);
  return d;
}

export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function endOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
}

export function daysInMonth(date: Date): number {
  return endOfMonth(date).getUTCDate();
}

/** Monday of the ISO week containing date. */
export function startOfWeek(date: Date): Date {
  const day = date.getUTCDay(); // 0 = Sunday
  return addDays(date, day === 0 ? -6 : 1 - day);
}

export function diffInDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function safeTimezone(tz: string) {
  return isValidTimezone(tz) ? tz : DEFAULT_TIMEZONE;
}
