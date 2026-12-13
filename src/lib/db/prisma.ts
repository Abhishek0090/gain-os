import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Single Prisma client per server process. In development the instance is kept on globalThis
 * so hot reloads don't open a new connection pool on every change.
 */
function createClient() {
  // Optional cap on pool size. The local `prisma dev` server accepts one connection at a time,
  // so set DATABASE_POOL_MAX=1 there; managed Postgres can use the driver default.
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, ...(max ? { max } : {}) });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
