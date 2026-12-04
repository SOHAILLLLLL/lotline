import { describe, expect, it } from "vitest";

import { restoreSession } from "@/auth/restore";
import { session } from "@/auth/session";

import { tokens } from "./fakeServer";

describe("session", () => {
  it("keeps the refresh token for the tab but the access token only in memory", () => {
    session.start(tokens("owner"));
    expect(session.getAccessToken()).toBe("owner-access");
    const stored = window.sessionStorage.getItem("lotline.session") ?? "";
    expect(stored).toContain("owner-refresh");
    expect(stored).not.toContain("owner-access");

    session.resetForTests(); // page reload
    expect(session.getAccessToken()).toBeNull();
    expect(session.getState()).toEqual({
      user: {
        userId: "u-owner",
        fullName: "Rosa Diaz",
        role: "owner",
        facilityId: tokens().facility_id,
      },
      ready: false,
    });
  });

  it("forgets everything on clear", () => {
    session.start(tokens("owner"));
    session.clear();
    expect(window.sessionStorage.getItem("lotline.session")).toBeNull();
    expect(session.getState()).toEqual({ user: null, ready: true });
  });

  it("ignores corrupted storage", () => {
    window.sessionStorage.setItem("lotline.session", "{not json");
    session.resetForTests();
    expect(session.getState()).toEqual({ user: null, ready: true });
  });
});

describe("restoreSession", () => {
  function reloadSignedIn() {
    session.start(tokens("owner"));
    session.resetForTests();
  }

  it("renews the access token after a reload", async () => {
    reloadSignedIn();
    await restoreSession(() => Promise.resolve(Response.json({ access: "a2", refresh: "r2" })));
    expect(session.getAccessToken()).toBe("a2");
    expect(session.getRefreshToken()).toBe("r2");
    expect(session.getState().ready).toBe(true);
  });

  it("signs out when the stored refresh token is no longer valid", async () => {
    reloadSignedIn();
    await restoreSession(() =>
      Promise.resolve(Response.json({ error: { code: "token_not_valid" } }, { status: 401 })),
    );
    expect(session.getState()).toEqual({ user: null, ready: true });
  });

  it.each([502, 503, 429])("stays signed in when the server answers %i", async (status) => {
    reloadSignedIn();
    await restoreSession(() =>
      Promise.resolve(Response.json({ error: { code: "x" } }, { status })),
    );
    expect(session.getState().user?.fullName).toBe("Rosa Diaz");
    expect(session.getRefreshToken()).toBe("owner-refresh");
  });

  it("stays signed in when there is no connection", async () => {
    reloadSignedIn();
    await restoreSession(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(session.getState().user?.fullName).toBe("Rosa Diaz");
    expect(session.getState().ready).toBe(true);
    expect(session.getRefreshToken()).toBe("owner-refresh");
  });

  it("does nothing without a stored session", async () => {
    await restoreSession(() => Promise.reject(new Error("should not be called")));
    expect(session.getState()).toEqual({ user: null, ready: true });
  });
});
