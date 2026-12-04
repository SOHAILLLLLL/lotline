/**
 * Typed LotLine API client. Types are generated from `openapi.yaml`, which the backend
 * produces (`make schema`). Never hand-edit `schema.d.ts` (Law A-5).
 */
import createClient, { type Client, type Middleware } from "openapi-fetch";

import type { components, paths } from "./schema";

export type { components, paths };
export type Schemas = components["schemas"];
export type TokenPair = Schemas["TokenPair"];
export type ApiErrorBody = { error: { code: string; message: string; details: unknown } };
export { type ApiError, fieldErrors, readApiError } from "./errors";

export interface LotLineClientOptions {
  baseUrl: string;
  /** Returns the current access token, or null when signed out. */
  getAccessToken: () => string | null;
  fetch?: typeof globalThis.fetch;
}

export function createLotLineClient(options: LotLineClientOptions): Client<paths> {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    ...(options.fetch ? { fetch: options.fetch } : {}),
  });
  const auth: Middleware = {
    onRequest({ request }) {
      const token = options.getAccessToken();
      if (token !== null) request.headers.set("Authorization", `Bearer ${token}`);
      return request;
    },
  };
  client.use(auth);
  return client;
}
