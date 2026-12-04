/** Token renewal: refresh once on 401, share it across concurrent calls, retry once. */
import { describe, expect, it, vi } from "vitest";

import { createAuthFetch, NetworkError } from "@/api/authFetch";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function setup(opts: { refresh?: string | null; refreshReply?: () => Response } = {}) {
  let access = "old-access";
  const seen: { path: string; auth: string | null }[] = [];
  const base = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const path = new URL(request.url).pathname;
    seen.push({ path, auth: request.headers.get("Authorization") });
    if (path === "/api/v1/auth/refresh") {
      await new Promise((r) => setTimeout(r, 5));
      return opts.refreshReply?.() ?? json(200, { access: "new-access", refresh: "new-refresh" });
    }
    const auth = request.headers.get("Authorization");
    if (auth === "Bearer new-access") return json(200, { ok: true });
    return json(401, { error: { code: auth === null ? "not_authenticated" : "token_not_valid" } });
  });
  const onRenewed = vi.fn((a: string) => {
    access = a;
  });
  const onExpired = vi.fn();
  const authFetch = createAuthFetch(base, {
    getRefreshToken: () => (opts.refresh === undefined ? "stored-refresh" : opts.refresh),
    onRenewed,
    onExpired,
    refreshPath: "/api/v1/auth/refresh",
  });
  const get = (path: string, withToken = true) =>
    authFetch(
      new Request(
        `http://lotline.test${path}`,
        withToken ? { headers: { Authorization: `Bearer ${access}` } } : {},
      ),
    );
  return { get, seen, onRenewed, onExpired, authFetch };
}

describe("createAuthFetch", () => {
  it("refreshes on 401 and retries once with the new token", async () => {
    const t = setup();
    const response = await t.get("/api/v1/users");
    expect(response.status).toBe(200);
    expect(t.seen.map((s) => s.path)).toEqual([
      "/api/v1/users",
      "/api/v1/auth/refresh",
      "/api/v1/users",
    ]);
    expect(t.seen[2]?.auth).toBe("Bearer new-access");
    expect(t.onRenewed).toHaveBeenCalledWith("new-access", "new-refresh");
  });

  it("shares one refresh between concurrent requests", async () => {
    const t = setup();
    const results = await Promise.all([t.get("/a"), t.get("/b"), t.get("/c")]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(t.seen.filter((s) => s.path === "/api/v1/auth/refresh")).toHaveLength(1);
  });

  it("ends the session when the refresh is refused", async () => {
    const t = setup({ refreshReply: () => json(401, { error: { code: "token_not_valid" } }) });
    expect((await t.get("/api/v1/users")).status).toBe(401);
    expect(t.onExpired).toHaveBeenCalledTimes(1);
  });

  it("passes 401s through when there is nothing to refresh with", async () => {
    const t = setup({ refresh: null });
    expect((await t.get("/api/v1/users")).status).toBe(401);
    expect(t.seen).toHaveLength(1);
  });

  it("does not refresh a failed sign-in (no token, wrong password)", async () => {
    const base = vi.fn(() =>
      Promise.resolve(json(401, { error: { code: "invalid_credentials" } })),
    );
    const authFetch = createAuthFetch(base, {
      getRefreshToken: () => "stored-refresh",
      onRenewed: vi.fn(),
      onExpired: vi.fn(),
      refreshPath: "/api/v1/auth/refresh",
    });
    expect(
      (await authFetch("http://lotline.test/api/v1/auth/owner/login", { method: "POST" })).status,
    ).toBe(401);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("refreshes a token-less request after an offline page load", async () => {
    const t = setup();
    expect((await t.get("/api/v1/facility", false)).status).toBe(200);
    expect(t.seen.map((s) => s.path)).toEqual([
      "/api/v1/facility",
      "/api/v1/auth/refresh",
      "/api/v1/facility",
    ]);
  });

  it("raises NetworkError only for transport failures", async () => {
    const offline = createAuthFetch(() => Promise.reject(new TypeError("Failed to fetch")), {
      getRefreshToken: () => null,
      onRenewed: vi.fn(),
      onExpired: vi.fn(),
      refreshPath: "/x",
    });
    await expect(offline("http://lotline.test/a")).rejects.toBeInstanceOf(NetworkError);
  });
});
