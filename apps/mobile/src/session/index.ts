/** Wires the real dependencies. Tests build their own store with createSessionStore(). */
import { createLotLineClient } from "@lotline/contracts";

import { networkAwareFetch } from "@/api/errors";
import { deviceRepository } from "@/db";
import { apiBaseUrl, appVersion, defaultDeviceLabel, devicePlatform } from "@/platform/deviceInfo";
import { secretStore } from "@/platform/secrets";

import { createSessionService } from "./service";
import { createSessionStore } from "./store";

const api = createLotLineClient({
  baseUrl: apiBaseUrl(),
  getAccessToken: () => useSession.getState().accessToken,
  fetch: networkAwareFetch(globalThis.fetch.bind(globalThis)),
});

export const useSession = createSessionStore(
  createSessionService({
    api,
    secrets: secretStore,
    repo: deviceRepository,
    now: () => new Date(),
    device: { label: defaultDeviceLabel(), platform: devicePlatform(), appVersion: appVersion() },
  }),
);
