/**
 * fetch wrapper for authenticated API calls:
 * - a 401 on a request that carried a token (or that had none yet because the page loaded
 *   offline) triggers ONE refresh, shared by concurrent requests, then one retry;
 * - if the refresh is refused, the session ends (the app shows the sign-in page).
 */

/** The request never got a response (no connection, DNS, server unreachable). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super("Network request failed", { cause });
    this.name = "NetworkError";
  }
}

export interface AuthFetchDeps {
  getRefreshToken: () => string | null;
  onRenewed: (access: string, refresh: string) => void;
  onExpired: () => void;
  refreshPath: string;
}

async function isNotAuthenticated(response: Response): Promise<boolean> {
  try {
    const body = (await response.clone().json()) as { error?: { code?: unknown } };
    return body.error?.code === "not_authenticated";
  } catch {
    return false;
  }
}

export function createAuthFetch(rawFetch: typeof fetch, deps: AuthFetchDeps): typeof fetch {
  // Only transport failures become NetworkError; bugs keep their own type.
  const base: typeof fetch = async (input, init) => {
    try {
      return await rawFetch(input, init);
    } catch (error) {
      throw new NetworkError(error);
    }
  };
  let inFlight: Promise<string | null> | null = null;

  async function refreshOnce(origin: string): Promise<string | null> {
    const refresh = deps.getRefreshToken();
    if (refresh === null) return null;
    const response = await base(
      new Request(new URL(deps.refreshPath, origin), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      }),
    );
    if (!response.ok) return null;
    const body = (await response.json()) as { access?: unknown; refresh?: unknown };
    if (typeof body.access !== "string" || typeof body.refresh !== "string") return null;
    deps.onRenewed(body.access, body.refresh);
    return body.access;
  }

  function sharedRefresh(origin: string): Promise<string | null> {
    inFlight ??= refreshOnce(origin).finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  return async (input, init) => {
    const request = new Request(input, init);
    const retry = request.clone(); // the body can only be read once
    const response = await base(request);
    if (response.status !== 401 || deps.getRefreshToken() === null) return response;
    if (!request.headers.has("Authorization") && !(await isNotAuthenticated(response))) {
      return response; // e.g. wrong password on a sign-in form: nothing to refresh
    }

    const access = await sharedRefresh(request.url);
    if (access === null) {
      deps.onExpired();
      return response;
    }
    retry.headers.set("Authorization", `Bearer ${access}`);
    return base(retry);
  };
}
