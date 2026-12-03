/** Real SQLite (node:sqlite) + Drizzle + the app's real migration files, for repository tests. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { drizzle } from "drizzle-orm/sqlite-proxy";

import { schema } from "@/db/schema";

const MIGRATIONS = join(__dirname, "..", "drizzle");

export function createTestDatabase() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    for (const statement of readFileSync(join(MIGRATIONS, file), "utf-8").split(
      "--> statement-breakpoint",
    )) {
      if (statement.trim() !== "") sqlite.exec(statement);
    }
  }
  const db = drizzle(
    (sql, params, method) => {
      const statement = sqlite.prepare(sql);
      const args = params as (string | number | null)[];
      if (method === "run") {
        statement.run(...args);
        return Promise.resolve({ rows: [] });
      }
      const rows: unknown[][] = statement.all(...args).map((row) => Object.values(row));
      return Promise.resolve({ rows: method === "get" ? (rows[0] ?? []) : rows });
    },
    { schema },
  );
  return { db, sqlite };
}
