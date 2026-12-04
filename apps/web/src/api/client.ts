import { createLotLineClient } from "@lotline/contracts";

import { session } from "@/auth/session";

import { createAuthFetch } from "./authFetch";

/** The dashboard is served from the same origin as the API (Vite proxy in dev, reverse proxy in prod). */
export function createApi(
  baseFetch: typeof fetch = globalThis.fetch.bind(globalThis),
  baseUrl = "",
) {
  return createLotLineClient({
    baseUrl,
    getAccessToken: session.getAccessToken,
    fetch: createAuthFetch(baseFetch, {
      getRefreshToken: session.getRefreshToken,
      onRenewed: (access, refresh) => {
        session.renew(access, refresh);
      },
      onExpired: () => {
        session.clear();
      },
      refreshPath: "/api/v1/auth/refresh",
    }),
  });
}

export type Api = ReturnType<typeof createApi>;
