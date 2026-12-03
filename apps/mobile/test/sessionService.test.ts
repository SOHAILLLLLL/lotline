/** FR-ADM-03 device + worker session paths, through the real typed API client. */
import type { DeviceProfile, DeviceRepository } from "@/data/deviceRepository";
import { createDeviceRepository } from "@/data/deviceRepository";
import { createSessionService } from "@/session/service";

import { createFakeApi, errorBody, type FakeApi } from "./fakeApi";
import { createMemorySecrets } from "./memorySecrets";
import { createTestDatabase } from "./sqliteDb";

const NOW = new Date("2026-12-03T12:00:00Z");
const FACILITY_ID = "0190e8a0-0000-7000-8000-00000000000f";
const profile: DeviceProfile = {
  deviceId: "dev-1",
  shortCode: "ULY",
  facilityId: FACILITY_ID,
  facilityName: "South Fork Produce LLC",
  registeredAt: NOW.toISOString(),
};
const luis = { userId: "u-1", fullName: "Luis Ramos", phone: "3125550200", role: "dock_worker" };

function tokens(role: string, extra: Record<string, unknown> = {}) {
  return {
    access: `${role}-access`,
    refresh: `${role}-refresh`,
    facility_id: FACILITY_ID,
    role,
    user_id: "u-1",
    full_name: "Luis Ramos",
    ...extra,
  };
}

async function setup(opts: { registered?: boolean; signedIn?: boolean } = {}) {
  const api: FakeApi = createFakeApi();
  const secrets = createMemorySecrets();
  const repo: DeviceRepository = createDeviceRepository(createTestDatabase().db);
  if (opts.registered === true) {
    await secrets.store.set("deviceId", "dev-1");
    await secrets.store.set("deviceSecret", "s3cret");
    await repo.saveProfile(profile);
  }
  if (opts.signedIn === true) {
    await secrets.store.set("workerRefresh", "old-refresh");
    await repo.startWorkerSession(luis, NOW);
  }
  const service = createSessionService({
    api: api.client,
    secrets: secrets.store,
    repo,
    now: () => NOW,
    device: { label: "Pixel 7", platform: "android", appVersion: "0.1.0" },
  });
  return { api, secrets, repo, service };
}

describe("boot", () => {
  it("needs setup on a fresh phone", async () => {
    const { service } = await setup();
    expect(await service.boot()).toEqual({ status: "needsSetup" });
  });

  it("discards a half-finished registration", async () => {
    const { service, secrets, repo } = await setup();
    await secrets.store.set("deviceId", "dev-1"); // secret saved, profile never written
    expect((await service.boot()).status).toBe("needsSetup");
    expect(secrets.values.size).toBe(0);
    expect(await repo.getProfile()).toBeNull();
  });

  it("is signed out when no worker session exists", async () => {
    const { service } = await setup({ registered: true });
    expect(await service.boot()).toEqual({ status: "signedOut", profile });
  });

  it("restores a signed-in worker without touching the network (Law C-1)", async () => {
    const { service, api } = await setup({ registered: true, signedIn: true });
    expect(await service.boot()).toEqual({ status: "signedIn", profile, worker: luis });
    expect(api.calls).toEqual([]);
  });
});

describe("renewAccess", () => {
  it("returns a new access token and stores the rotated refresh token", async () => {
    const { service, api, secrets } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => ({
      status: 200,
      body: { access: "new-access", refresh: "new-refresh" },
    }));
    expect(await service.renewAccess()).toEqual({ kind: "ok", accessToken: "new-access" });
    expect(api.calls[0]?.body).toEqual({ refresh: "old-refresh" });
    expect(secrets.values.get("workerRefresh")).toBe("new-refresh");
  });

  it("keeps the session when there is no signal", async () => {
    const { service, api, secrets } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => "offline");
    expect(await service.renewAccess()).toEqual({ kind: "offline" });
    expect(secrets.values.get("workerRefresh")).toBe("old-refresh");
  });

  it("signs out when the refresh token is rejected", async () => {
    const { service, api, secrets, repo } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => ({
      status: 401,
      body: errorBody("token_not_valid"),
    }));
    expect(await service.renewAccess()).toEqual({ kind: "signedOut" });
    expect(secrets.values.has("workerRefresh")).toBe(false);
    expect(await repo.getWorkerSession()).toBeNull();
  });

  it("resets the phone when the server says the device is gone", async () => {
    const { service, api, secrets } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => ({
      status: 401,
      body: errorBody("device_revoked"),
    }));
    expect(await service.renewAccess()).toEqual({ kind: "deviceRevoked" });
    expect(secrets.values.size).toBe(0);
  });

  it("signs out when no refresh token is stored", async () => {
    const { service } = await setup({ registered: true });
    expect(await service.renewAccess()).toEqual({ kind: "signedOut" });
  });
});

describe("registerDevice", () => {
  function ownerHappyPath(api: FakeApi) {
    api.on("POST", "/api/v1/auth/owner/login", () => ({ status: 200, body: tokens("owner") }));
    api.on("POST", "/api/v1/auth/device/register", () => ({
      status: 201,
      body: { device_id: "dev-9", short_code: "QRT", device_secret: "secret-9" },
    }));
    api.on("GET", "/api/v1/facility", () => ({
      status: 200,
      body: { id: FACILITY_ID, code: "SFP1", legal_name: "South Fork Produce LLC" },
    }));
    api.on("POST", "/api/v1/auth/logout", () => ({ status: 204, body: null }));
  }

  it("registers, stores the secret, and drops the owner's session", async () => {
    const { service, api, secrets, repo } = await setup();
    ownerHappyPath(api);
    const result = await service.registerDevice({
      email: "rosa@example.com",
      password: "pw",
      label: "  ",
    });
    expect(result.kind).toBe("ok");
    expect(secrets.values.get("deviceId")).toBe("dev-9");
    expect(secrets.values.get("deviceSecret")).toBe("secret-9");
    expect(await repo.getProfile()).toEqual({
      deviceId: "dev-9",
      shortCode: "QRT",
      facilityId: FACILITY_ID,
      facilityName: "South Fork Produce LLC",
      registeredAt: NOW.toISOString(),
    });
    const register = api.calls.find((c) => c.path === "/api/v1/auth/device/register");
    expect(register?.auth).toBe("Bearer owner-access");
    expect(register?.body).toEqual({ label: "Pixel 7", platform: "android", app_version: "0.1.0" });
    expect(api.calls.some((c) => c.path === "/api/v1/auth/logout")).toBe(true);
    expect([...secrets.values.values()]).not.toContain("owner-refresh");
  });

  it("asks which facility when the owner has several", async () => {
    const { service, api } = await setup();
    const facilities = [
      { id: "f1", name: "North" },
      { id: "f2", name: "South" },
    ];
    api.on("POST", "/api/v1/auth/owner/login", (body) =>
      (body as { facility_id?: string }).facility_id === undefined
        ? { status: 400, body: errorBody("facility_required", { facilities }) }
        : { status: 401, body: errorBody("invalid_credentials") },
    );
    expect(await service.registerDevice({ email: "a@b.c", password: "x", label: "" })).toEqual({
      kind: "chooseFacility",
      facilities,
    });
    const retry = await service.registerDevice({
      email: "a@b.c",
      password: "x",
      label: "",
      facilityId: "f2",
    });
    expect(retry).toEqual({ kind: "error", reason: "invalidCredentials" });
    expect(api.calls.at(-1)?.body).toMatchObject({ facility_id: "f2" });
  });

  it.each([
    [{ status: 401, body: errorBody("invalid_credentials") }, "invalidCredentials"],
    [{ status: 429, body: errorBody("throttled") }, "throttled"],
    [{ status: 500, body: "oops" }, "unexpected"],
    ["offline" as const, "noConnection"],
  ])("maps owner login failure %#", async (response, reason) => {
    const { service, api } = await setup();
    api.on("POST", "/api/v1/auth/owner/login", () => response);
    expect(await service.registerDevice({ email: "a@b.c", password: "x", label: "" })).toEqual({
      kind: "error",
      reason,
    });
  });

  it.each([
    ["a server error", () => ({ status: 500, body: {} }), { kind: "error", reason: "unexpected" }],
    ["no signal", () => "offline" as const, { kind: "error", reason: "noConnection" }],
  ])(
    "revokes the new device if the facility lookup fails (%s)",
    async (_case, facility, expected) => {
      const { service, api, secrets } = await setup();
      ownerHappyPath(api);
      api.on("GET", "/api/v1/facility", facility);
      api.on("POST", "/api/v1/devices/dev-9/revoke", () => ({ status: 200, body: {} }));
      expect(await service.registerDevice({ email: "a@b.c", password: "x", label: "" })).toEqual(
        expected,
      );
      await new Promise((resolve) => setTimeout(resolve, 0)); // the revoke is fire-and-forget
      const revoke = api.calls.find((c) => c.path === "/api/v1/devices/dev-9/revoke");
      expect(revoke?.auth).toBe("Bearer owner-access");
      expect(secrets.values.size).toBe(0);
    },
  );

  it("reports a forbidden registration as not allowed", async () => {
    const { service, api } = await setup();
    ownerHappyPath(api);
    api.on("POST", "/api/v1/auth/device/register", () => ({
      status: 403,
      body: errorBody("permission_denied"),
    }));
    expect(await service.registerDevice({ email: "a@b.c", password: "x", label: "" })).toEqual({
      kind: "error",
      reason: "notAllowed",
    });
  });
});

describe("workerLogin", () => {
  it("signs in, keeps the refresh token in the keystore and remembers the worker", async () => {
    const { service, api, secrets, repo } = await setup({ registered: true });
    api.on("POST", "/api/v1/auth/worker/login", () => ({
      status: 200,
      body: tokens("dock_worker"),
    }));
    const result = await service.workerLogin("3125550200", "4071");
    expect(result).toEqual({ kind: "ok", worker: luis, accessToken: "dock_worker-access" });
    expect(api.calls[0]?.body).toEqual({
      device_id: "dev-1",
      device_secret: "s3cret",
      phone: "3125550200",
      pin: "4071",
    });
    expect(secrets.values.get("workerRefresh")).toBe("dock_worker-refresh");
    expect(await repo.listRecentWorkers()).toEqual([
      { userId: "u-1", fullName: "Luis Ramos", phone: "3125550200" },
    ]);
  });

  it("reports the lockout time", async () => {
    const { service, api } = await setup({ registered: true });
    api.on("POST", "/api/v1/auth/worker/login", () => ({
      status: 403,
      body: errorBody("pin_locked", { retry_after_seconds: 240 }),
    }));
    expect(await service.workerLogin("3125550200", "9999")).toEqual({
      kind: "error",
      reason: "pinLocked",
      retryAfterSeconds: 240,
    });
  });

  it("resets the phone when the server no longer knows the device", async () => {
    const { service, api, secrets, repo } = await setup({ registered: true });
    api.on("POST", "/api/v1/auth/worker/login", () => ({
      status: 401,
      body: errorBody("device_not_registered"),
    }));
    expect(await service.workerLogin("3125550200", "4071")).toEqual({
      kind: "error",
      reason: "deviceNotRegistered",
    });
    expect(secrets.values.size).toBe(0);
    expect(await repo.getProfile()).toBeNull();
  });

  it.each([
    [{ status: 401, body: errorBody("invalid_credentials") }, "invalidCredentials"],
    [{ status: 429, body: errorBody("throttled") }, "throttled"],
    [{ status: 500, body: {} }, "unexpected"],
    ["offline" as const, "noConnection"],
  ])("maps worker login failure %#", async (response, reason) => {
    const { service, api } = await setup({ registered: true });
    api.on("POST", "/api/v1/auth/worker/login", () => response);
    expect(await service.workerLogin("3125550200", "4071")).toEqual({ kind: "error", reason });
  });

  it("says the phone is not set up when its local secrets are missing", async () => {
    const { service, api } = await setup();
    expect(await service.workerLogin("3125550200", "4071")).toEqual({
      kind: "error",
      reason: "notSetUp",
    });
    expect(api.calls).toEqual([]);
  });
});

describe("signOut", () => {
  it("renews first so the server-side revoke works hours after sign-in", async () => {
    const { service, api, secrets, repo } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => ({
      status: 200,
      body: { access: "fresh-access", refresh: "fresh-refresh" },
    }));
    api.on("POST", "/api/v1/auth/logout", () => ({ status: 204, body: null }));
    expect(await service.signOut()).toBe("signedOut");
    expect(api.calls[1]).toMatchObject({
      path: "/api/v1/auth/logout",
      auth: "Bearer fresh-access",
      body: { refresh: "fresh-refresh" },
    });
    expect(secrets.values.has("workerRefresh")).toBe(false);
    expect(await repo.getWorkerSession()).toBeNull();
    expect(await repo.getProfile()).toEqual(profile); // the phone stays registered
  });

  it("still signs out with no signal", async () => {
    const { service, api, secrets } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => "offline");
    expect(await service.signOut()).toBe("signedOut");
    expect(secrets.values.has("workerRefresh")).toBe(false);
    expect(api.calls.some((c) => c.path === "/api/v1/auth/logout")).toBe(false);
  });

  it("reports a revoked device", async () => {
    const { service, api } = await setup({ registered: true, signedIn: true });
    api.on("POST", "/api/v1/auth/refresh", () => ({
      status: 401,
      body: errorBody("device_revoked"),
    }));
    expect(await service.signOut()).toBe("deviceRevoked");
  });
});
