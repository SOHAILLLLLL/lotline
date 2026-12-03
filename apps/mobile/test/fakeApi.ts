/**
 * A fake LotLine API behind the real typed client: requests go through openapi-fetch exactly
 * as in the app, so a contract change breaks these tests at compile time or run time.
 */
import { createLotLineClient } from "@lotline/contracts";

import { NetworkError } from "@/api/errors";

export type Handler = (
  body: unknown,
  headers: Headers,
) => { status: number; body: unknown } | "offline";

export interface FakeApi {
  client: ReturnType<typeof createLotLineClient>;
  calls: { method: string; path: string; body: unknown; auth: string | null }[];
  on(method: string, path: string, handler: Handler): void;
}

export function errorBody(code: string, details: Record<string, unknown> = {}) {
  return { error: { code, message: code, details } };
}

export function createFakeApi(): FakeApi {
  const handlers = new Map<string, Handler>();
  const calls: FakeApi["calls"] = [];
  const fakeFetch = async (input: RequestInfo | URL): Promise<Response> => {
    const request = input as Request;
    const path = new URL(request.url).pathname;
    const text = await request.text();
    const body: unknown = text === "" ? undefined : JSON.parse(text);
    calls.push({ method: request.method, path, body, auth: request.headers.get("Authorization") });
    const handler = handlers.get(`${request.method} ${path}`);
    if (handler === undefined) throw new Error(`No fake for ${request.method} ${path}`);
    const result = handler(body, request.headers);
    if (result === "offline") throw new NetworkError(new TypeError("Network request failed"));
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return {
    client: createLotLineClient({
      baseUrl: "https://api.test",
      getAccessToken: () => null,
      fetch: fakeFetch,
    }),
    calls,
    on: (method, path, handler) => handlers.set(`${method} ${path}`, handler),
  };
}
