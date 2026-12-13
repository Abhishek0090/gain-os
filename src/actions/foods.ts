"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { archiveCustomFood, createCustomFood, FoodNotFoundError, updateCustomFood } from "@/lib/services/foods";
import { customFoodSchema } from "@/lib/validations/food";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";
import type { FoodDTO } from "@/types/food";

const NOT_FOUND: ActionResult<never> = { ok: false, error: "You can only change foods you created." };

export async function createCustomFoodAction(input: unknown): Promise<ActionResult<FoodDTO>> {
  const parsed = customFoodSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    const food = await createCustomFood(userId, parsed.data);
    revalidatePath("/nutrition");
    return { ok: true, data: food, message: `${food.name} added to your foods` };
  } catch (err) {
    return unexpectedError(err, "create-food");
  }
}

export async function updateCustomFoodAction(foodId: unknown, input: unknown): Promise<ActionResult<FoodDTO>> {
  if (typeof foodId !== "string" || foodId.length > 64) return NOT_FOUND;
  const parsed = customFoodSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    const food = await updateCustomFood(userId, foodId, parsed.data);
    revalidatePath("/nutrition");
    return { ok: true, data: food, message: "Food updated. Entries you already logged keep their original values." };
  } catch (err) {
    if (err instanceof FoodNotFoundError) return NOT_FOUND;
    return unexpectedError(err, "update-food");
  }
}

export async function archiveCustomFoodAction(foodId: unknown): Promise<ActionResult> {
  if (typeof foodId !== "string" || foodId.length > 64) return NOT_FOUND;
  try {
    const userId = await assertUserId();
    await archiveCustomFood(userId, foodId);
    revalidatePath("/nutrition");
    return { ok: true, data: undefined, message: "Food removed. Past diary entries are kept." };
  } catch (err) {
    if (err instanceof FoodNotFoundError) return NOT_FOUND;
    return unexpectedError(err, "archive-food");
  }
}
