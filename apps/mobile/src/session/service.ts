/**
 * Device + worker session use-cases. Pure TypeScript with injected dependencies so every path
 * (offline, revoked device, PIN lockout) is unit-tested without a phone.
 *
 * Model (FR-ADM-03, Law F-2):
 *  1. An owner/manager signs in once on the phone to register it. The owner's tokens are
 *     discarded straight after, so the shared phone never holds dashboard access.
 *  2. Dock workers sign in with phone + PIN; their tokens are bound to this device.
 *  3. App start never waits for the network (Law C-1): a signed-in worker sees home at once and
 *     the access token is renewed in the background (`renewAccess`), and again whenever the
 *     app returns to the foreground. Automatic refresh-on-401 arrives with sync (M1).
 */
import type { createLotLineClient } from "@lotline/contracts";

import { isNetworkFailure, readApiError } from "@/api/errors";
import type { DeviceProfile, DeviceRepository, WorkerIdentity } from "@/data/deviceRepository";
import type { SecretStore } from "@/platform/secrets";

type Api = ReturnType<typeof createLotLineClient>;

export interface SessionDeps {
  api: Api;
  secrets: SecretStore;
  repo: DeviceRepository;
  now: () => Date;
  device: { label: string; platform: "ios" | "android" | "other"; appVersion: string };
}

export type BootResult =
  | { status: "needsSetup" }
  | { status: "signedOut"; profile: DeviceProfile }
  | { status: "signedIn"; profile: DeviceProfile; worker: WorkerIdentity };

export type RenewResult =
  | { kind: "ok"; accessToken: string }
  | { kind: "offline" }
  | { kind: "signedOut" }
  | { kind: "deviceRevoked" };

export type SetupError =
  "invalidCredentials" | "notAllowed" | "throttled" | "noConnection" | "unexpected";

export type SetupResult =
  | { kind: "ok"; profile: DeviceProfile }
  | { kind: "chooseFacility"; facilities: { id: string; name: string }[] }
  | { kind: "error"; reason: SetupError };

export type LoginError =
  | "notSetUp"
  | "invalidCredentials"
  | "pinLocked"
  | "deviceNotRegistered"
  | "throttled"
  | "noConnection"
  | "unexpected";

export type LoginResult =
  | { kind: "ok"; worker: WorkerIdentity; accessToken: string }
  | { kind: "error"; reason: LoginError; retryAfterSeconds?: number };

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

function facilitiesFrom(details: Record<string, unknown>): { id: string; name: string }[] {
  const list = details.facilities;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { id, name } = item as { id?: unknown; name?: unknown };
    return typeof id === "string" && typeof name === "string" ? [{ id, name }] : [];
  });
}

export function createSessionService(deps: SessionDeps) {
  const { api, secrets, repo } = deps;

  async function clearWorker(): Promise<void> {
    await secrets.remove("workerRefresh");
    await repo.endWorkerSession();
  }

  async function forgetDevice(): Promise<void> {
    await clearWorker();
    await secrets.remove("deviceSecret");
    await secrets.remove("deviceId");
    await repo.forgetDevice();
  }

  async function renewAccess(): Promise<RenewResult> {
    const refresh = await secrets.get("workerRefresh");
    if (refresh === null) {
      await clearWorker();
      return { kind: "signedOut" };
    }
    try {
      const { data, error } = await api.POST("/api/v1/auth/refresh", { body: { refresh } });
      if (data !== undefined) {
        await secrets.set("workerRefresh", data.refresh);
        return { kind: "ok", accessToken: data.access };
      }
      const { code } = readApiError(error);
      if (code === "device_revoked" || code === "device_not_registered") {
        await forgetDevice();
        return { kind: "deviceRevoked" };
      }
      await clearWorker(); // refresh token expired or revoked: sign in again
      return { kind: "signedOut" };
    } catch (e) {
      if (isNetworkFailure(e)) return { kind: "offline" };
      throw e;
    }
  }

  return {
    async boot(): Promise<BootResult> {
      const [deviceId, deviceSecret, profile] = await Promise.all([
        secrets.get("deviceId"),
        secrets.get("deviceSecret"),
        repo.getProfile(),
      ]);
      if (deviceId === null || deviceSecret === null || profile === null) {
        await forgetDevice(); // half-finished registration: start clean
        return { status: "needsSetup" };
      }

      const [worker, refresh] = await Promise.all([
        repo.getWorkerSession(),
        secrets.get("workerRefresh"),
      ]);
      if (worker === null || refresh === null) {
        await clearWorker();
        return { status: "signedOut", profile };
      }
      return { status: "signedIn", profile, worker };
    },

    /** Swap the stored refresh token for a new access token (rotating the refresh token). */
    renewAccess,

    async registerDevice(input: {
      email: string;
      password: string;
      label: string;
      facilityId?: string;
    }): Promise<SetupResult> {
      try {
        const login = await api.POST("/api/v1/auth/owner/login", {
          body: {
            email: input.email,
            password: input.password,
            ...(input.facilityId === undefined ? {} : { facility_id: input.facilityId }),
          },
        });
        if (login.data === undefined) {
          const { code, details } = readApiError(login.error);
          if (code === "facility_required") {
            return { kind: "chooseFacility", facilities: facilitiesFrom(details) };
          }
          if (code === "invalid_credentials")
            return { kind: "error", reason: "invalidCredentials" };
          if (code === "throttled") return { kind: "error", reason: "throttled" };
          return { kind: "error", reason: "unexpected" };
        }
        const owner = login.data;
        const headers = bearer(owner.access);

        const registered = await api.POST("/api/v1/auth/device/register", {
          headers,
          body: {
            label: input.label.trim() || deps.device.label,
            platform: deps.device.platform,
            app_version: deps.device.appVersion,
          },
        });
        if (registered.data === undefined) {
          const forbidden = registered.response.status === 403;
          return { kind: "error", reason: forbidden ? "notAllowed" : "unexpected" };
        }
        const device = registered.data;
        // If the facility lookup fails, revoke the device we just created so the owner's device
        // list doesn't fill up with registrations no phone holds a secret for.
        const revokeOrphan = () => {
          void api
            .POST("/api/v1/devices/{device_id}/revoke", {
              headers,
              params: { path: { device_id: device.device_id } },
            })
            .catch(() => undefined);
        };
        const facility = await api.GET("/api/v1/facility", { headers }).catch((e: unknown) => {
          revokeOrphan();
          throw e;
        });
        if (facility.data === undefined) {
          revokeOrphan();
          return { kind: "error", reason: "unexpected" };
        }

        // The owner's dashboard session must not stay on a shared dock phone.
        void api
          .POST("/api/v1/auth/logout", { headers, body: { refresh: owner.refresh } })
          .catch(() => undefined);

        await forgetDevice(); // replace any previous registration completely
        const profile: DeviceProfile = {
          deviceId: device.device_id,
          shortCode: device.short_code,
          facilityId: owner.facility_id,
          facilityName: facility.data.legal_name,
          registeredAt: deps.now().toISOString(),
        };
        await secrets.set("deviceId", profile.deviceId);
        await secrets.set("deviceSecret", device.device_secret);
        await repo.saveProfile(profile);
        return { kind: "ok", profile };
      } catch (e) {
        if (isNetworkFailure(e)) return { kind: "error", reason: "noConnection" };
        throw e;
      }
    },

    async workerLogin(phone: string, pin: string): Promise<LoginResult> {
      const [deviceId, deviceSecret] = await Promise.all([
        secrets.get("deviceId"),
        secrets.get("deviceSecret"),
      ]);
      if (deviceId === null || deviceSecret === null) {
        return { kind: "error", reason: "notSetUp" };
      }
      try {
        const { data, error } = await api.POST("/api/v1/auth/worker/login", {
          body: { device_id: deviceId, device_secret: deviceSecret, phone, pin },
        });
        if (data !== undefined) {
          const worker: WorkerIdentity = {
            userId: data.user_id,
            fullName: data.full_name,
            phone,
            role: data.role,
          };
          await secrets.set("workerRefresh", data.refresh);
          await repo.startWorkerSession(worker, deps.now());
          return { kind: "ok", worker, accessToken: data.access };
        }
        const { code, details } = readApiError(error);
        switch (code) {
          case "invalid_credentials":
            return { kind: "error", reason: "invalidCredentials" };
          case "pin_locked": {
            const retry = details.retry_after_seconds;
            return {
              kind: "error",
              reason: "pinLocked",
              ...(typeof retry === "number" ? { retryAfterSeconds: retry } : {}),
            };
          }
          case "device_not_registered":
            await forgetDevice();
            return { kind: "error", reason: "deviceNotRegistered" };
          case "throttled":
            return { kind: "error", reason: "throttled" };
          default:
            return { kind: "error", reason: "unexpected" };
        }
      } catch (e) {
        if (isNetworkFailure(e)) return { kind: "error", reason: "noConnection" };
        throw e;
      }
    },

    /**
     * End the worker's session. Renews the access token first so the server-side revoke works
     * even hours after sign-in; with no signal the session is still cleared on the phone.
     */
    async signOut(): Promise<"signedOut" | "deviceRevoked"> {
      const renewed = await renewAccess();
      if (renewed.kind === "deviceRevoked") return "deviceRevoked";
      if (renewed.kind === "ok") {
        const refresh = await secrets.get("workerRefresh");
        if (refresh !== null) {
          await api
            .POST("/api/v1/auth/logout", {
              headers: bearer(renewed.accessToken),
              body: { refresh },
            })
            .catch(() => undefined); // best effort
        }
      }
      await clearWorker();
      return "signedOut";
    },

    listRecentWorkers: () => repo.listRecentWorkers(),
  };
}

export type SessionService = ReturnType<typeof createSessionService>;
