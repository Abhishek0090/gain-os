import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { deleteUsersAndData } from "@/lib/db/delete-users";

const created: string[] = [];

export function uniqueEmail() {
  return `it-${randomUUID()}@test.gainos.local`;
}

export function track(userId: string) {
  created.push(userId);
  return userId;
}

/** Deletes every user created by the test run, with all their data. */
export async function cleanup() {
  await deleteUsersAndData(prisma, created.splice(0));
}
