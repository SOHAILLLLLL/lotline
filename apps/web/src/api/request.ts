/** Turn openapi-fetch results into data or a typed error that the UI can explain. */
import { readApiError } from "@lotline/contracts";

import { NetworkError } from "./authFetch";

export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly details: Record<string, unknown> = {},
  ) {
    super(code);
    this.name = "ApiRequestError";
  }
}

interface FetchResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** Await an API call; returns data or throws ApiRequestError ("network" when unreachable). */
export async function call<T>(request: Promise<FetchResult<T>>): Promise<T> {
  let result: FetchResult<T>;
  try {
    result = await request;
  } catch (e) {
    if (e instanceof NetworkError) throw new ApiRequestError("network", 0);
    throw e;
  }
  if (result.response.ok) return result.data as T;
  const { code, details } = readApiError(result.error);
  throw new ApiRequestError(code, result.response.status, details);
}
