import "server-only";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { addDays } from "@/lib/dates";
import type { WeightPoint } from "./weight-stats";

export class WeightEntryNotFoundError extends Error {
  constructor() {
    super("Weight entry not found");
    this.name = "WeightEntryNotFoundError";
  }
}

export class WeightDateTakenError extends Error {
  constructor() {
    super("There is already an entry for that date");
    this.name = "WeightDateTakenError";
  }
}

/** Entries from the last `days` days up to `until`, oldest first. */
export async function getWeightHistory(userId: string, until: Date, days = 366): Promise<WeightPoint[]> {
  const rows = await prisma.weightEntry.findMany({
    where: { userId, date: { gte: addDays(until, -days), lte: until } },
    orderBy: { date: "asc" },
    select: { date: true, weightKg: true },
  });
  return rows.map((r) => ({ date: r.date, weightKg: Number(r.weightKg) }));
}

/** Logging the same date twice replaces that day's value: one weigh-in per day. */
export async function upsertWeightEntry(userId: string, input: { date: Date; weightKg: number; note?: string | null }) {
  return prisma.weightEntry.upsert({
    where: { userId_date: { userId, date: input.date } },
    create: { userId, date: input.date, weightKg: input.weightKg, note: input.note ?? null },
    update: { weightKg: input.weightKg, note: input.note ?? null },
    select: { id: true },
  });
}

export type WeightRow = { id: string; date: Date; weightKg: number; note: string | null; changeKg: number | null };

/** Newest first, with the change from the previous (older) entry. */
export async function listWeightEntries(userId: string, page = 1, pageSize = 15) {
  const skip = (Math.max(page, 1) - 1) * pageSize;
  const [total, rows] = await Promise.all([
    prisma.weightEntry.count({ where: { userId } }),
    // One extra row so the last row on the page still has a previous value to compare with.
    prisma.weightEntry.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      skip,
      take: pageSize + 1,
      select: { id: true, date: true, weightKg: true, note: true },
    }),
  ]);
  const items: WeightRow[] = rows.slice(0, pageSize).map((r, i) => {
    const prev = rows[i + 1];
    return {
      id: r.id,
      date: r.date,
      weightKg: Number(r.weightKg),
      note: r.note,
      changeKg: prev ? Math.round((Number(r.weightKg) - Number(prev.weightKg)) * 100) / 100 : null,
    };
  });
  return { items, total, page: Math.max(page, 1), pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function updateWeightEntry(userId: string, input: { entryId: string; date: Date; weightKg: number; note?: string | null }) {
  try {
    const res = await prisma.weightEntry.updateMany({
      where: { id: input.entryId, userId },
      data: { date: input.date, weightKg: input.weightKg, note: input.note ?? null },
    });
    if (res.count === 0) throw new WeightEntryNotFoundError();
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") throw new WeightDateTakenError();
    throw err;
  }
}

export async function deleteWeightEntry(userId: string, entryId: string) {
  const res = await prisma.weightEntry.deleteMany({ where: { id: entryId, userId } });
  if (res.count === 0) throw new WeightEntryNotFoundError();
}

export async function getFirstWeightEntry(userId: string) {
  const row = await prisma.weightEntry.findFirst({ where: { userId }, orderBy: { date: "asc" }, select: { date: true, weightKg: true } });
  return row ? { date: row.date, weightKg: Number(row.weightKg) } : null;
}
