/**
 * On-device SQLite schema (Drizzle). M0 stores who this phone belongs to and who signed in.
 * Secrets are NOT stored here (see platform/secrets.ts). Compliance tables (batches, events,
 * outbox) arrive in M2 and will be append-only, like the server (Law B-1).
 * After changing this file run `pnpm db:generate` and commit the new migration.
 */
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Single row (id = 1): the facility this phone is registered to. */
export const deviceProfile = sqliteTable("device_profile", {
  id: integer("id").primaryKey(),
  deviceId: text("device_id").notNull(),
  shortCode: text("short_code").notNull(),
  facilityId: text("facility_id").notNull(),
  facilityName: text("facility_name").notNull(),
  registeredAt: text("registered_at").notNull(),
});

/** Single row (id = 1): the worker currently signed in on this phone. */
export const workerSession = sqliteTable("worker_session", {
  id: integer("id").primaryKey(),
  userId: text("user_id").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  role: text("role").notNull(),
  signedInAt: text("signed_in_at").notNull(),
});

/** Workers who signed in here before: one tap to pick yourself (FR-ADM-03 AC4). */
export const recentWorkers = sqliteTable("recent_workers", {
  phone: text("phone").primaryKey(),
  userId: text("user_id").notNull(),
  fullName: text("full_name").notNull(),
  lastLoginAt: text("last_login_at").notNull(),
});

export const schema = { deviceProfile, workerSession, recentWorkers };
