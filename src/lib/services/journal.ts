import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { Tolerance } from "@/lib/generated/prisma/enums";
import { addDays } from "@/lib/dates";
import { journalPatterns } from "./journal-stats";

export class JournalEntryNotFoundError extends Error {
  constructor() {
    super("Journal entry not found");
    this.name = "JournalEntryNotFoundError";
  }
}

export type JournalWrite = {
  date: Date;
  mealTime: string;
  foods: string;
  appetite: number;
  fullness: number;
  energy: number;
  tolerance: Tolerance;
  notes?: string;
};

export type JournalRow = JournalWrite & { id: string; notes: string | null };

const select = { id: true, date: true, mealTime: true, foods: true, appetite: true, fullness: true, energy: true, tolerance: true, notes: true } as const;

export async function createJournalEntry(userId: string, v: JournalWrite) {
  return prisma.foodJournal.create({ data: { userId, ...v, notes: v.notes ?? null }, select: { id: true } });
}

export async function updateJournalEntry(userId: string, id: string, v: JournalWrite) {
  const res = await prisma.foodJournal.updateMany({ where: { id, userId }, data: { ...v, notes: v.notes ?? null } });
  if (res.count === 0) throw new JournalEntryNotFoundError();
}

export async function deleteJournalEntry(userId: string, id: string) {
  const res = await prisma.foodJournal.deleteMany({ where: { id, userId } });
  if (res.count === 0) throw new JournalEntryNotFoundError();
}

/** Newest day first; within a day, by meal time. */
export async function listJournalEntries(userId: string, page = 1, pageSize = 20) {
  const p = Math.max(page, 1);
  const [total, rows] = await Promise.all([
    prisma.foodJournal.count({ where: { userId } }),
    prisma.foodJournal.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { mealTime: "desc" }],
      skip: (p - 1) * pageSize,
      take: pageSize,
      select,
    }),
  ]);
  return { items: rows as JournalRow[], total, page: p, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Patterns over the last `days` days of the user's own entries. */
export async function getJournalPatterns(userId: string, today: Date, days = 30) {
  const rows = await prisma.foodJournal.findMany({
    where: { userId, date: { gte: addDays(today, -(days - 1)), lte: today } },
    select: { mealTime: true, foods: true, appetite: true, fullness: true, energy: true, tolerance: true },
    take: 1000,
  });
  return journalPatterns(rows);
}
