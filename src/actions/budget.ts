"use server";

import { revalidatePath } from "next/cache";
import { assertUserId } from "@/lib/auth/dal";
import { fromDateKey, today } from "@/lib/dates";
import { getProfile } from "@/lib/services/profile";
import { createPurchase, deletePurchase, PurchaseNotFoundError, setMonthBudget, updatePurchase } from "@/lib/services/budget";
import { FoodNotFoundError } from "@/lib/services/foods";
import { monthlyBudgetSchema, monthStart, purchaseSchema } from "@/lib/validations/budget";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

function revalidateBudget() {
  revalidatePath("/budget");
  revalidatePath("/dashboard");
}

function knownError(err: unknown): ActionResult<never> | null {
  if (err instanceof PurchaseNotFoundError) return { ok: false, error: "That purchase no longer exists. Refresh the page." };
  if (err instanceof FoodNotFoundError) return { ok: false, error: "The linked food is no longer available. Pick another or remove the link.", fieldErrors: { foodId: ["Not available"] } };
  return null;
}

async function parsePurchase(userId: string, input: unknown) {
  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, result: validationError(parsed.error) };
  const purchasedOn = fromDateKey(parsed.data.purchasedOn);
  const profile = await getProfile(userId);
  if (purchasedOn.getTime() > today(profile?.timezone).getTime()) {
    return { ok: false as const, result: { ok: false, error: "Purchases can't be dated in the future.", fieldErrors: { purchasedOn: ["Pick today or an earlier date"] } } as ActionResult<never> };
  }
  return { ok: true as const, value: { ...parsed.data, purchasedOn } };
}

export async function createPurchaseAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await assertUserId();
    const parsed = await parsePurchase(userId, input);
    if (!parsed.ok) return parsed.result;
    await createPurchase(userId, parsed.value);
    revalidateBudget();
    return { ok: true, data: undefined, message: "Purchase added" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "create-purchase");
  }
}

export async function updatePurchaseAction(id: unknown, input: unknown): Promise<ActionResult> {
  if (typeof id !== "string" || id.length === 0 || id.length > 64) return { ok: false, error: "Invalid purchase." };
  try {
    const userId = await assertUserId();
    const parsed = await parsePurchase(userId, input);
    if (!parsed.ok) return parsed.result;
    await updatePurchase(userId, id, parsed.value);
    revalidateBudget();
    return { ok: true, data: undefined, message: "Purchase updated" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "update-purchase");
  }
}

export async function deletePurchaseAction(id: string): Promise<ActionResult> {
  if (typeof id !== "string" || id.length === 0 || id.length > 64) return { ok: false, error: "Invalid purchase." };
  try {
    const userId = await assertUserId();
    await deletePurchase(userId, id);
    revalidateBudget();
    return { ok: true, data: undefined, message: "Purchase deleted" };
  } catch (err) {
    return knownError(err) ?? unexpectedError(err, "delete-purchase");
  }
}

export async function setMonthBudgetAction(input: unknown): Promise<ActionResult> {
  const parsed = monthlyBudgetSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const userId = await assertUserId();
    await setMonthBudget(userId, monthStart(parsed.data.month), parsed.data.amount);
    revalidateBudget();
    return { ok: true, data: undefined, message: "Budget saved" };
  } catch (err) {
    return unexpectedError(err, "set-budget");
  }
}
