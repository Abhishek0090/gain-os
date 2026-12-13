import "server-only";
import { z } from "zod";
import type { ActionResult } from "@/types/action";
import { UnauthorizedError } from "@/lib/auth/errors";

export function validationError(error: z.ZodError): ActionResult<never> {
  return {
    ok: false,
    error: "Please check the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  };
}

/** Converts unexpected errors into a safe message; details stay in the server log. */
export function unexpectedError(err: unknown, context: string): ActionResult<never> {
  if (err instanceof UnauthorizedError) return { ok: false, error: "Your session has expired. Please sign in again." };
  console.error(`[action:${context}]`, err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

/** Allow only same-origin relative paths as post-login redirects. */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
