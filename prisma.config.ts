import "dotenv/config";
import { defineConfig } from "prisma/config";

const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // `prisma generate` (run by `npm install`) needs no database, so a fresh copy installs before .env exists.
  // Commands that do need one (migrate, seed, studio) report the missing DATABASE_URL themselves.
  ...(url
    ? {
        datasource: {
          url,
          // Only needed when the dev database server cannot create its own shadow DB (e.g. `prisma dev`).
          ...(process.env.SHADOW_DATABASE_URL ? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL } : {}),
        },
      }
    : {}),
});
