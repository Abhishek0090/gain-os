"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { createUser, EmailTakenError } from "@/lib/services/users";
import { safeRedirectPath, unexpectedError, validationError } from "@/lib/action-utils";
import type { ActionResult } from "@/types/action";

export async function registerAction(input: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    await createUser(parsed.data);
  } catch (err) {
    if (err instanceof EmailTakenError) {
      return { ok: false, error: err.message, fieldErrors: { email: [err.message] } };
    }
    return unexpectedError(err, "register");
  }

  // signIn redirects (throws NEXT_REDIRECT) on success.
  await signIn("credentials", {
    email: parsed.data.email,
    password: parsed.data.password,
    redirectTo: "/onboarding",
  });
  return { ok: true, data: undefined };
}

export async function loginAction(input: unknown, callbackUrl?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeRedirectPath(callbackUrl),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: "Incorrect email or password." };
    }
    throw err; // re-throw the redirect
  }
  return { ok: true, data: undefined };
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
