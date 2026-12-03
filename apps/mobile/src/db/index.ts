/** Native device database: SQLite file + Drizzle + bundled migrations. */
import { drizzle } from "drizzle-orm/expo-sqlite";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { openDatabaseSync } from "expo-sqlite";

import { createDeviceRepository, type DeviceRepository } from "@/data/deviceRepository";

import migrations from "../../drizzle/migrations";
import { schema } from "./schema";

const sqlite = openDatabaseSync("lotline.db");
// WAL survives app kills better and lets reads run during writes (NFR-OFF-03).
sqlite.execSync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

const db = drizzle(sqlite, { schema });

export const deviceRepository: DeviceRepository = createDeviceRepository(db);

export interface DatabaseState {
  ready: boolean;
  error: Error | null;
}

/** Applies pending migrations once; screens wait for `ready`. */
export function useDatabase(): DatabaseState {
  const { success, error } = useMigrations(db, migrations);
  return { ready: success, error: error ?? null };
}
