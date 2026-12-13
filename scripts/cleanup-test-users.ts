/** Deletes accounts created by automated tests (emails ending in @test.gainos.local) and their data. */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/lib/generated/prisma/client";
import { deleteUsersAndData } from "../src/lib/db/delete-users";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });

async function main() {
  const users = await prisma.user.findMany({ where: { email: { endsWith: "@test.gainos.local" } }, select: { id: true } });
  const removed = await deleteUsersAndData(prisma, users.map((u) => u.id));
  console.log(`Removed ${removed} test account(s)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
