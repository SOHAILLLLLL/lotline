/** Test double for "@/session": a real zustand store driven by a jest-mocked service. */
import type { DeviceProfile, WorkerIdentity } from "@/data/deviceRepository";
import type { RenewResult, SessionService } from "@/session/service";
import { createSessionStore } from "@/session/store";

export const service = {
  boot: jest.fn(),
  renewAccess: jest.fn((): Promise<RenewResult> =>
    Promise.resolve({ kind: "ok", accessToken: "renewed" }),
  ),
  registerDevice: jest.fn(),
  workerLogin: jest.fn(),
  signOut: jest.fn((): Promise<"signedOut" | "deviceRevoked"> => Promise.resolve("signedOut")),
  listRecentWorkers: jest.fn(() => Promise.resolve([])),
} satisfies Record<keyof SessionService, jest.Mock>;

export const useSession = createSessionStore(service);

export const profile: DeviceProfile = {
  deviceId: "dev-1",
  shortCode: "ULY",
  facilityId: "fac-1",
  facilityName: "South Fork Produce LLC",
  registeredAt: "2026-12-03T10:00:00.000Z",
};
export const luis: WorkerIdentity = {
  userId: "u-1",
  fullName: "Luis Ramos",
  phone: "3125550200",
  role: "dock_worker",
};
