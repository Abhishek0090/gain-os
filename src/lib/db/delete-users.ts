import type { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Deletes users and everything they own, in dependency order, in one transaction.
 *
 * A plain `user.delete` is not enough: diary entries and workout rows point at foods and exercises
 * with NO ACTION, and Postgres checks that while cascading from the user, before the rows that
 * reference a user's own custom food or exercise are gone. Removing the referencing rows first
 * makes the final cascade safe. Shared catalogue foods and exercises are never touched.
 *
 * Takes the client as a parameter so scripts can use it outside the Next.js server.
 */
export async function deleteUsersAndData(client: PrismaClient, userIds: string[]): Promise<number> {
  if (userIds.length === 0) return 0;
  const where = { userId: { in: userIds } };
  const [, , , , removed] = await client.$transaction([
    client.foodEntry.deleteMany({ where }),
    client.workout.deleteMany({ where }), // cascades to workout exercises and sets
    client.workoutPlan.deleteMany({ where }), // cascades to plan exercises
    client.foodPurchase.deleteMany({ where }),
    client.user.deleteMany({ where: { id: { in: userIds } } }), // cascades to the rest
  ]);
  return removed.count;
}
