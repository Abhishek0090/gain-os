"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { fromDateKey, today } from "@/lib/dates";
import { getProfile } from "@/lib/services/profile";
import {
  deleteWeightEntry,
  upsertWeightEntry,
  updateWeightEntry,
  WeightDateTakenError,
  WeightEntryNotFoundError,
} from "@/lib/services/weight";
import { updateWeightEntrySchema, weightEntrySchema } from "@/lib/validations/weight";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

function revalidateWeight() {
  revalidatePath("/dashboard");
  revalidatePath("/weight");
  revalidatePath("/settings");
}

async function futureDateError(userId: string, date: Date): Promise<ActionResult<never> | null> {
  const profile = await getProfile(userId);
  if (date.getTime() > today(profile?.timezone).getTime()) {
    return { ok: false, error: "Weight can't be logged for a future date.", fieldErrors: { date: ["Pick today or an earlier date"] } };
  }
  return null;
}

/** Records one weigh-in per day; logging the same date again replaces that day's value. */
export async function logWeightAction(input: unknown): Promise<ActionResult> {
  const parsed = weightEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const userId = await assertUserId();
    const date = fromDateKey(parsed.data.date);
    const future = await futureDateError(userId, date);
    if (future) return future;
    await upsertWeightEntry(userId, { date, weightKg: parsed.data.weightKg, note: parsed.data.note });
    revalidateWeight();
    return { ok: true, data: undefined, message: "Weight saved" };
  } catch (err) {
    return unexpectedError(err, "log-weight");
  }
}

export async function updateWeightAction(input: unknown): Promise<ActionResult> {
  const parsed = updateWeightEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const userId = await assertUserId();
    const date = fromDateKey(parsed.data.date);
    const future = await futureDateError(userId, date);
    if (future) return future;
    await updateWeightEntry(userId, { entryId: parsed.data.entryId, date, weightKg: parsed.data.weightKg, note: parsed.data.note });
    revalidateWeight();
    return { ok: true, data: undefined, message: "Entry updated" };
  } catch (err) {
    if (err instanceof WeightDateTakenError) {
      return { ok: false, error: "You already have an entry for that date. Edit that one instead.", fieldErrors: { date: ["Another entry uses this date"] } };
    }
    if (err instanceof WeightEntryNotFoundError) return { ok: false, error: "That entry no longer exists. Refresh the page." };
    return unexpectedError(err, "update-weight");
  }
}

export async function deleteWeightAction(entryId: unknown): Promise<ActionResult> {
  if (typeof entryId !== "string" || entryId.length === 0 || entryId.length > 64) return { ok: false, error: "Invalid entry." };
  try {
    const userId = await assertUserId();
    await deleteWeightEntry(userId, entryId);
    revalidateWeight();
    return { ok: true, data: undefined, message: "Entry deleted" };
  } catch (err) {
    if (err instanceof WeightEntryNotFoundError) return { ok: false, error: "That entry no longer exists. Refresh the page." };
    return unexpectedError(err, "delete-weight");
  }
}
