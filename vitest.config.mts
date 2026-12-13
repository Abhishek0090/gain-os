import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside a React Server environment; tests import server modules directly.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    setupFiles: ["dotenv/config"],
    // Integration files share one database; the local `prisma dev` server takes one connection at a time.
    fileParallelism: false,
    env: { DATABASE_POOL_MAX: process.env.DATABASE_POOL_MAX ?? "1" },
  },
});
