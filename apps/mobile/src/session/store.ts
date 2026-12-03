/** App-wide session state (zustand). Screens read it; the service does the work. */
import { create } from "zustand";

import type { DeviceProfile, WorkerIdentity } from "@/data/deviceRepository";

import type { LoginResult, SessionService, SetupResult } from "./service";

export type SessionStatus = "booting" | "needsSetup" | "signedOut" | "signedIn";

export interface SessionState {
  status: SessionStatus;
  profile: DeviceProfile | null;
  worker: WorkerIdentity | null;
  /** In memory only. Null until renewed, and while offline. */
  accessToken: string | null;
  /** True after a renewal attempt found no signal. */
  offline: boolean;
  /** Shown on the setup screen when the server disconnected this phone. */
  deviceWasRevoked: boolean;
  boot: () => Promise<void>;
  /** Get a fresh access token in the background (start-up, back to foreground). */
  renewAccess: () => Promise<void>;
  registerDevice: (input: Parameters<SessionService["registerDevice"]>[0]) => Promise<SetupResult>;
  workerLogin: (phone: string, pin: string) => Promise<LoginResult>;
  signOut: () => Promise<void>;
}

const revokedState = {
  status: "needsSetup",
  profile: null,
  worker: null,
  accessToken: null,
  deviceWasRevoked: true,
} as const;

export function createSessionStore(service: SessionService) {
  return create<SessionState>()((set, get) => ({
    status: "booting",
    profile: null,
    worker: null,
    accessToken: null,
    offline: false,
    deviceWasRevoked: false,

    async boot() {
      const result = await service.boot();
      if (result.status === "signedIn") {
        // Show home immediately; the network is never on the start-up path (Law C-1).
        set({ status: "signedIn", profile: result.profile, worker: result.worker });
        void get()
          .renewAccess()
          .catch(() => undefined);
      } else if (result.status === "signedOut") {
        set({ status: "signedOut", profile: result.profile, worker: null, accessToken: null });
      } else {
        set({ status: "needsSetup", profile: null, worker: null, accessToken: null });
      }
    },

    async renewAccess() {
      if (get().status !== "signedIn") return;
      const result = await service.renewAccess();
      switch (result.kind) {
        case "ok":
          set({ accessToken: result.accessToken, offline: false });
          break;
        case "offline":
          set({ offline: true });
          break;
        case "signedOut":
          set({ status: "signedOut", worker: null, accessToken: null, offline: false });
          break;
        case "deviceRevoked":
          set(revokedState);
          break;
      }
    },

    async registerDevice(input) {
      const result = await service.registerDevice(input);
      if (result.kind === "ok") {
        set({ status: "signedOut", profile: result.profile, deviceWasRevoked: false });
      }
      return result;
    },

    async workerLogin(phone, pin) {
      const result = await service.workerLogin(phone, pin);
      if (result.kind === "ok") {
        set({
          status: "signedIn",
          worker: result.worker,
          accessToken: result.accessToken,
          offline: false,
        });
      } else if (result.reason === "deviceNotRegistered") {
        set(revokedState); // the server no longer knows this phone
      } else if (result.reason === "notSetUp") {
        set({ ...revokedState, deviceWasRevoked: false }); // local data is missing, nobody revoked it
      }
      return result;
    },

    async signOut() {
      try {
        if ((await service.signOut()) === "deviceRevoked") {
          set(revokedState);
          return;
        }
      } catch (error) {
        console.warn("signOut: clearing the session failed", error); // Law D-7: log, don't trap the worker
      } finally {
        // The worker must always be able to leave, even if the phone's storage misbehaves.
        if (get().status === "signedIn") {
          set({ status: "signedOut", worker: null, accessToken: null, offline: false });
        }
      }
    },
  }));
}

export type SessionStore = ReturnType<typeof createSessionStore>;
