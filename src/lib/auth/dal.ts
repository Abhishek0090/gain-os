import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { getProfile } from "@/lib/services/profile";
import { UnauthorizedError } from "./errors";

export { UnauthorizedError };

/**
 * Data Access Layer: the only place that turns a request into a trusted user id.
 * Every page, Server Action and Route Handler that touches private data goes through here.
 */

export const getSessionUserId = cache(async (): Promise<string | null> => {
  const session = await auth();
  return session?.user?.id ?? null;
});

export const requireUser = cache(async () => {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, onboardedAt: true },
  });
  if (!user) redirect("/login");
  return user;
});

export const requireOnboardedUser = cache(async () => {
  const user = await requireUser();
  const profile = user.onboardedAt ? await getProfile(user.id) : null;
  if (!profile) redirect("/onboarding");
  return { user, profile };
});

/** For Server Actions and Route Handlers: returns the user id or throws instead of redirecting. */
export async function assertUserId(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) throw new UnauthorizedError();
  return userId;
}
