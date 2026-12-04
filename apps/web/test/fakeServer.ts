/** In-memory fake of the LotLine API, reached through the real client + authFetch. */
import { createApi } from "@/api/client";

export type Reply = { status: number; body?: unknown } | "offline";
export type Handler = (body: unknown, request: Request) => Reply;

export interface Call {
  method: string;
  path: string;
  body: unknown;
  auth: string | null;
}

export function errorBody(code: string, details: Record<string, unknown> = {}) {
  return { error: { code, message: code, details } };
}

export function createFakeServer() {
  const handlers = new Map<string, Handler>();
  const calls: Call[] = [];

  const fakeFetch: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const path = new URL(request.url).pathname;
    const text = await request.text();
    const body: unknown = text === "" ? undefined : JSON.parse(text);
    calls.push({ method: request.method, path, body, auth: request.headers.get("Authorization") });
    const handler = handlers.get(`${request.method} ${path}`);
    if (handler === undefined) throw new Error(`No fake for ${request.method} ${path}`);
    const reply = handler(body, request);
    if (reply === "offline") throw new TypeError("Failed to fetch");
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
      headers: { "Content-Type": "application/json" },
    });
  };

  return {
    calls,
    fetch: fakeFetch,
    api: createApi(fakeFetch, "http://lotline.test"),
    on(method: string, path: string, handler: Handler) {
      handlers.set(`${method} ${path}`, handler);
    },
    callsTo(method: string, path: string) {
      return calls.filter((c) => c.method === method && c.path === path);
    },
  };
}

export type FakeServer = ReturnType<typeof createFakeServer>;

export const FACILITY_ID = "0190e8a0-0000-7000-8000-00000000000f";

export function tokens(role: "owner" | "manager" | "dock_worker" = "owner") {
  return {
    access: `${role}-access`,
    refresh: `${role}-refresh`,
    facility_id: FACILITY_ID,
    role,
    user_id: role === "owner" ? "u-owner" : "u-manager",
    full_name: role === "owner" ? "Rosa Diaz" : "Dana Manager",
  };
}

export const facility = {
  id: FACILITY_ID,
  code: "SFP1",
  legal_name: "South Fork Produce LLC",
  phone: "+13125550100",
  street: "100 Market St",
  city: "Chicago",
  state: "IL",
  postal_code: "60607",
  country: "US",
  timezone: "America/Chicago",
  fda_contact_name: "Rosa Diaz",
  fda_contact_phone: "+13125550101",
  fda_contact_email: "",
  plan: "starter",
  created_at: "2026-12-03T10:00:00Z",
};

export const members = [
  {
    id: "u-owner",
    full_name: "Rosa Diaz",
    phone: null,
    email: "rosa@example.com",
    role: "owner",
    is_active: true,
    created_at: "2026-12-03T10:00:00Z",
  },
  {
    id: "u-luis",
    full_name: "Luis Ramos",
    phone: "+13125550200",
    email: null,
    role: "dock_worker",
    is_active: true,
    created_at: "2026-12-03T10:05:00Z",
  },
];

export const devices = [
  {
    id: "d-1",
    short_code: "QB6",
    label: "Dock phone 1",
    platform: "android",
    app_version: "0.1.0",
    last_seen_at: "2026-12-03T12:00:00Z",
    revoked_at: null,
    created_at: "2026-12-03T10:10:00Z",
  },
];

/** A fake API with every dashboard read endpoint answering normally. */
export function createDashboardServer() {
  const server = createFakeServer();
  server.on("GET", "/api/v1/facility", () => ({ status: 200, body: facility }));
  server.on("GET", "/api/v1/users", () => ({ status: 200, body: members }));
  server.on("GET", "/api/v1/devices", () => ({ status: 200, body: devices }));
  server.on("POST", "/api/v1/auth/logout", () => ({ status: 204 }));
  return server;
}
