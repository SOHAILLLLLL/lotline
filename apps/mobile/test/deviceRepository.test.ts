/** The repository against real SQLite with the app's real migrations (M0-10). */
import { createDeviceRepository, type DeviceProfile } from "@/data/deviceRepository";

import { createTestDatabase } from "./sqliteDb";

const profile: DeviceProfile = {
  deviceId: "dev-1",
  shortCode: "ULY",
  facilityId: "fac-1",
  facilityName: "South Fork Produce LLC",
  registeredAt: "2026-12-03T10:00:00.000Z",
};

const luis = { userId: "u-1", fullName: "Luis Ramos", phone: "3125550200", role: "dock_worker" };
const kim = { userId: "u-2", fullName: "Kim Lee", phone: "3125550300", role: "dock_worker" };

describe("device repository", () => {
  it("stores one profile and overwrites it on re-registration", async () => {
    const repo = createDeviceRepository(createTestDatabase().db);
    expect(await repo.getProfile()).toBeNull();
    await repo.saveProfile(profile);
    await repo.saveProfile({ ...profile, shortCode: "QRT" });
    expect(await repo.getProfile()).toEqual({ ...profile, shortCode: "QRT" });
  });

  it("tracks the signed-in worker and remembers recent workers newest first", async () => {
    const { db, sqlite } = createTestDatabase();
    const repo = createDeviceRepository(db);
    await repo.startWorkerSession(luis, new Date("2026-12-03T06:00:00Z"));
    await repo.startWorkerSession(kim, new Date("2026-12-03T07:00:00Z"));
    await repo.startWorkerSession(luis, new Date("2026-12-03T08:00:00Z"));

    expect(await repo.getWorkerSession()).toEqual(luis);
    expect((await repo.listRecentWorkers()).map((w) => w.fullName)).toEqual([
      "Luis Ramos",
      "Kim Lee",
    ]);
    const sessions = sqlite.prepare("SELECT COUNT(*) AS n FROM worker_session").get() as {
      n: number;
    };
    expect(sessions.n).toBe(1);

    await repo.endWorkerSession();
    expect(await repo.getWorkerSession()).toBeNull();
    expect(await repo.listRecentWorkers()).toHaveLength(2);
  });

  it("limits the recent list", async () => {
    const repo = createDeviceRepository(createTestDatabase().db);
    for (let i = 0; i < 8; i += 1) {
      await repo.startWorkerSession(
        { ...luis, userId: `u${String(i)}`, phone: `31255500${String(i).padStart(2, "0")}` },
        new Date(Date.UTC(2026, 11, 3, i)),
      );
    }
    expect(await repo.listRecentWorkers()).toHaveLength(6);
    expect(await repo.listRecentWorkers(2)).toHaveLength(2);
  });

  it("forgets everything on device reset", async () => {
    const repo = createDeviceRepository(createTestDatabase().db);
    await repo.saveProfile(profile);
    await repo.startWorkerSession(luis, new Date());
    await repo.forgetDevice();
    expect(await repo.getProfile()).toBeNull();
    expect(await repo.getWorkerSession()).toBeNull();
    expect(await repo.listRecentWorkers()).toEqual([]);
  });
});
