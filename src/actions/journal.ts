"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { fromDateKey, today } from "@/lib/dates";
import { getProfile } from "@/lib/services/profile";
import { createJournalEntry, deleteJournalEntry, JournalEntryNotFoundError, updateJournalEntry } from "@/lib/services/journal";
import { journalSchema } from "@/lib/validations/journal";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

const NOT_FOUND: ActionResult<never> = { ok: false, error: "That entry no longer exists. Refresh the page." };

async function parse(userId: string, input: unknown) {
  const parsed = journalSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, result: validationError(parsed.error) };
  const date = fromDateKey(parsed.data.date);
  const profile = await getProfile(userId);
  if (date.getTime() > today(profile?.timezone).getTime()) {
    return { ok: false as const, result: { ok: false, error: "Journal entries can't be dated in the future.", fieldErrors: { date: ["Pick today or an earlier date"] } } as ActionResult<never> };
  }
  return { ok: true as const, value: { ...parsed.data, date } };
}

function revalidateJournal() {
  revalidatePath("/journal");
  revalidatePath("/dashboard");
}

export async function createJournalAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await assertUserId();
    const parsed = await parse(userId, input);
    if (!parsed.ok) return parsed.result;
    await createJournalEntry(userId, parsed.value);
    revalidateJournal();
    return { ok: true, data: undefined, message: "Entry saved" };
  } catch (err) {
    return unexpectedError(err, "create-journal");
  }
}

export async function updateJournalAction(id: unknown, input: unknown): Promise<ActionResult> {
  if (typeof id !== "string" || id.length === 0 || id.length > 64) return NOT_FOUND;
  try {
    const userId = await assertUserId();
    const parsed = await parse(userId, input);
    if (!parsed.ok) return parsed.result;
    await updateJournalEntry(userId, id, parsed.value);
    revalidateJournal();
    return { ok: true, data: undefined, message: "Entry updated" };
  } catch (err) {
    if (err instanceof JournalEntryNotFoundError) return NOT_FOUND;
    return unexpectedError(err, "update-journal");
  }
}

export async function deleteJournalAction(id: string): Promise<ActionResult> {
  if (typeof id !== "string" || id.length === 0 || id.length > 64) return NOT_FOUND;
  try {
    const userId = await assertUserId();
    await deleteJournalEntry(userId, id);
    revalidateJournal();
    return { ok: true, data: undefined, message: "Entry deleted" };
  } catch (err) {
    if (err instanceof JournalEntryNotFoundError) return NOT_FOUND;
    return unexpectedError(err, "delete-journal");
  }
}
