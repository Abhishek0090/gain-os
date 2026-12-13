import { execSync } from "node:child_process";

/**
 * Removes accounts created by e2e runs. Runs via tsx because Prisma's generated client is ESM.
 * Best-effort: the local `prisma dev` database accepts one connection at a time, so this can fail
 * while the Next server still holds it. Test users are namespaced (@test.gainos.local), so a missed
 * cleanup never touches real accounts; run `npm run test:cleanup` afterwards.
 */
export default function globalTeardown() {
  try {
    execSync("npx tsx scripts/cleanup-test-users.ts", { stdio: "pipe" });
  } catch {
    console.warn("[e2e] Could not remove test accounts now. Run `npm run test:cleanup` once the app server has stopped.");
  }
}
