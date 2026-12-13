"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { fromDateKey, today } from "@/lib/dates";
import { getProfile } from "@/lib/services/profile";
import { addFoodEntry, deleteFoodEntry, EntryNotFoundError, updateFoodEntry } from "@/lib/services/diary";
import { FoodNotFoundError } from "@/lib/services/foods";
import { UnitNotSupportedError } from "@/lib/services/nutrition-calc";
import { addFoodEntrySchema, updateFoodEntrySchema } from "@/lib/validations/food";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

function revalidateNutrition() {
  revalidatePath("/diary");
  revalidatePath("/dashboard");
}

function knownError(err: unknown): ActionResult<never> | null {
  if (err instanceof FoodNotFoundError) return { ok: false, error: "That food is no longer available." };
  if (err instanceof EntryNotFoundError) return { ok: false, error: "That entry no longer exists. Refresh the page." };
  if (err instanceof UnitNotSupportedError) return { ok: false, error: "That unit doesn't work for this food.", fieldErrors: { unit: ["Choose another unit"] } };
  return null;
}

export async function addFoodEntryAction(input: unknown): Promise<ActionResult<{ calories: number; proteinG: number }>> {
  const parsed = addFoodEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const userId = await assertUserId();
    const profile = await getProfile(userId);
    const date = fromDateKey(parsed.data.date);
    if (date.getTime() > today(profile?.timezone).getTime()) {
      return { ok: false, error: "Food can't be logged for a future date." };
    }
    const entry = await addFoodEntry(userId, { ...parsed.data, date });
    revalidateNutrition();
    return { ok: true, data: { calories: entry.calories, proteinG: entry.proteinG }, message: "Added to your diary" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "add-food-entry");
  }
}

export async function updateFoodEntryAction(input: unknown): Promise<ActionResult> {
  const parsed = updateFoodEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const userId = await assertUserId();
    await updateFoodEntry(userId, parsed.data);
    revalidateNutrition();
    return { ok: true, data: undefined, message: "Entry updated" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "update-food-entry");
  }
}

export async function deleteFoodEntryAction(entryId: unknown): Promise<ActionResult> {
  if (typeof entryId !== "string" || entryId.length === 0 || entryId.length > 64) {
    return { ok: false, error: "Invalid entry." };
  }
  try {
    const userId = await assertUserId();
    await deleteFoodEntry(userId, entryId);
    revalidateNutrition();
    return { ok: true, data: undefined, message: "Entry removed" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "delete-food-entry");
  }
}
