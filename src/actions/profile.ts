"use server";

import { revalidatePath } from "next/cache";
import { unstable_update } from "@/auth";
import { assertUserId } from "@/lib/auth/dal";
import { isValidTimezone, DEFAULT_TIMEZONE } from "@/lib/dates";
import { completeOnboarding, updateProfileSettings, updateTargetSettings } from "@/lib/services/profile";
import { onboardingSchema, profileSettingsSchema, targetSettingsSchema } from "@/lib/validations/profile";
import { unexpectedError, validationError } from "@/lib/action-utils";
import type { DailyTargets } from "@/lib/services/targets";
import type { ActionResult } from "@/types/action";

export async function completeOnboardingAction(input: unknown, timezone: unknown): Promise<ActionResult<DailyTargets>> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const tz = typeof timezone === "string" && isValidTimezone(timezone) ? timezone : DEFAULT_TIMEZONE;

  try {
    const userId = await assertUserId();
    const targets = await completeOnboarding(userId, parsed.data, tz);
    await unstable_update({ user: { onboarded: true, name: parsed.data.name } });
    revalidatePath("/", "layout");
    return { ok: true, data: targets };
  } catch (err) {
    return unexpectedError(err, "onboarding");
  }
}

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const parsed = profileSettingsSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  if (!isValidTimezone(parsed.data.timezone)) {
    return { ok: false, error: "Unknown timezone", fieldErrors: { timezone: ["Unknown timezone"] } };
  }

  try {
    const userId = await assertUserId();
    await updateProfileSettings(userId, parsed.data);
    await unstable_update({ user: { name: parsed.data.name } });
    revalidatePath("/", "layout");
    return { ok: true, data: undefined, message: "Profile saved" };
  } catch (err) {
    return unexpectedError(err, "update-profile");
  }
}

export async function updateTargetsAction(input: unknown): Promise<ActionResult<{ calorieTarget: number; proteinTargetG: number; carbsTargetG: number; fatTargetG: number }>> {
  const parsed = targetSettingsSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const userId = await assertUserId();
    const targets = await updateTargetSettings(userId, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: targets, message: "Targets saved" };
  } catch (err) {
    return unexpectedError(err, "update-targets");
  }
}
