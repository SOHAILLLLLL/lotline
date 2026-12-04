import { session } from "./session";

/**
 * On page load the access token is gone (memory only). Swap the stored refresh token for a new
 * pair before showing the dashboard. Only a 401 signs the user out; with no signal, a server
 * error or throttling we keep the user and let requests retry.
 */
export async function restoreSession(baseFetch: typeof fetch = globalThis.fetch.bind(globalThis)) {
  const refresh = session.getRefreshToken();
  if (refresh === null) {
    session.clear();
    return;
  }
  try {
    const response = await baseFetch("/api/v1/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      access?: unknown;
      refresh?: unknown;
    };
    if (response.ok && typeof body.access === "string" && typeof body.refresh === "string") {
      session.renew(body.access, body.refresh);
    } else if (response.status === 401) {
      session.clear(); // the server rejected the token: sign in again
    } else {
      session.markReady(); // outage or throttling: keep the user; requests will retry
    }
  } catch {
    // No signal: keep the user; the first request refreshes the token (see authFetch).
    session.markReady();
  }
}
