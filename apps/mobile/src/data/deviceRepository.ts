/** Device-local persistence used by the session. Works with any Drizzle SQLite driver. */
import { desc, eq } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

import { deviceProfile, recentWorkers, type schema, workerSession } from "@/db/schema";

export type LocalDatabase = BaseSQLiteDatabase<"sync" | "async", unknown, typeof schema>;

export interface DeviceProfile {
  deviceId: string;
  shortCode: string;
  facilityId: string;
  facilityName: string;
  registeredAt: string;
}

/** Someone who signed in on this phone before. */
export interface RecentWorker {
  userId: string;
  fullName: string;
  phone: string;
}

export interface WorkerIdentity extends RecentWorker {
  role: string;
}

export interface DeviceRepository {
  getProfile(): Promise<DeviceProfile | null>;
  saveProfile(profile: DeviceProfile): Promise<void>;
  getWorkerSession(): Promise<WorkerIdentity | null>;
  startWorkerSession(worker: WorkerIdentity, at: Date): Promise<void>;
  endWorkerSession(): Promise<void>;
  listRecentWorkers(limit?: number): Promise<RecentWorker[]>;
  /** Forget everything tied to the registration (device revoked or re-registered). */
  forgetDevice(): Promise<void>;
}

const SINGLE_ROW = 1;

export function createDeviceRepository(db: LocalDatabase): DeviceRepository {
  return {
    async getProfile() {
      const rows = await db.select().from(deviceProfile).where(eq(deviceProfile.id, SINGLE_ROW));
      const row = rows[0];
      if (row === undefined) return null;
      return {
        deviceId: row.deviceId,
        shortCode: row.shortCode,
        facilityId: row.facilityId,
        facilityName: row.facilityName,
        registeredAt: row.registeredAt,
      };
    },

    async saveProfile(profile) {
      const row = { id: SINGLE_ROW, ...profile };
      await db.insert(deviceProfile).values(row).onConflictDoUpdate({
        target: deviceProfile.id,
        set: profile,
      });
    },

    async getWorkerSession() {
      const rows = await db.select().from(workerSession).where(eq(workerSession.id, SINGLE_ROW));
      const row = rows[0];
      if (row === undefined) return null;
      return { userId: row.userId, fullName: row.fullName, phone: row.phone, role: row.role };
    },

    async startWorkerSession(worker, at) {
      const signedInAt = at.toISOString();
      await db
        .insert(workerSession)
        .values({ id: SINGLE_ROW, ...worker, signedInAt })
        .onConflictDoUpdate({ target: workerSession.id, set: { ...worker, signedInAt } });
      const recent = {
        phone: worker.phone,
        userId: worker.userId,
        fullName: worker.fullName,
        lastLoginAt: signedInAt,
      };
      await db
        .insert(recentWorkers)
        .values(recent)
        .onConflictDoUpdate({ target: recentWorkers.phone, set: recent });
    },

    async endWorkerSession() {
      await db.delete(workerSession);
    },

    async listRecentWorkers(limit = 6) {
      const rows = await db
        .select()
        .from(recentWorkers)
        .orderBy(desc(recentWorkers.lastLoginAt))
        .limit(limit);
      return rows.map((r) => ({ userId: r.userId, fullName: r.fullName, phone: r.phone }));
    },

    async forgetDevice() {
      await db.delete(workerSession);
      await db.delete(recentWorkers);
      await db.delete(deviceProfile);
    },
  };
}
