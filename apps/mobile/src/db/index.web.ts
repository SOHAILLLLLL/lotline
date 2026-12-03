/**
 * Browser preview only: an in-memory repository so screens render in a browser for design
 * review. The real SQLite + migrations path (db/index.ts) is covered by Jest and runs on device.
 */
import type {
  DeviceProfile,
  DeviceRepository,
  RecentWorker,
  WorkerIdentity,
} from "@/data/deviceRepository";

export type { DatabaseState } from "./index";

let profile: DeviceProfile | null = null;
let worker: WorkerIdentity | null = null;
const recent = new Map<string, RecentWorker & { at: string }>();

export const deviceRepository: DeviceRepository = {
  getProfile: () => Promise.resolve(profile),
  saveProfile: (p) => {
    profile = p;
    return Promise.resolve();
  },
  getWorkerSession: () => Promise.resolve(worker),
  startWorkerSession: (w, at) => {
    worker = w;
    recent.set(w.phone, {
      userId: w.userId,
      fullName: w.fullName,
      phone: w.phone,
      at: at.toISOString(),
    });
    return Promise.resolve();
  },
  endWorkerSession: () => {
    worker = null;
    return Promise.resolve();
  },
  listRecentWorkers: (limit = 6) =>
    Promise.resolve(
      [...recent.values()]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, limit)
        .map(({ userId, fullName, phone }) => ({ userId, fullName, phone })),
    ),
  forgetDevice: () => {
    profile = null;
    worker = null;
    recent.clear();
    return Promise.resolve();
  },
};

export function useDatabase(): { ready: boolean; error: Error | null } {
  return { ready: true, error: null };
}
