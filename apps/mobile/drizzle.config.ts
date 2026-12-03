import type { Config } from "drizzle-kit";

// `pnpm db:generate` writes SQL migrations + drizzle/migrations.js for the device DB.
export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  driver: "expo",
} satisfies Config;
