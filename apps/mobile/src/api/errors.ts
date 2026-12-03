/** Read the API's uniform error envelope: {"error": {code, message, details}}. */

export interface ApiError {
  code: string;
  details: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readApiError(body: unknown): ApiError {
  if (isRecord(body) && isRecord(body.error) && typeof body.error.code === "string") {
    const details = isRecord(body.error.details) ? body.error.details : {};
    return { code: body.error.code, details };
  }
  return { code: "unknown", details: {} };
}

/** The request never got a response: no signal, DNS failure, or our timeout fired. */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super("Network request failed", { cause });
    this.name = "NetworkError";
  }
}

export function isNetworkFailure(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

/** Default: a dock connection that stalls is treated as offline after this long. */
export const REQUEST_TIMEOUT_MS = 8000;

/**
 * Wraps fetch so that only transport failures (and timeouts) become NetworkError. Bugs in our
 * own code keep their real type instead of being reported to workers as "No signal".
 */
export function networkAwareFetch(
  base: typeof fetch,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    try {
      const request = new Request(input, { ...init, signal: controller.signal });
      return await base(request);
    } catch (error) {
      throw new NetworkError(error);
    } finally {
      clearTimeout(timer);
    }
  };
}
