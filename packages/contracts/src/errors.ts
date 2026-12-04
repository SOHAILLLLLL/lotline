/** The API's uniform error envelope: {"error": {code, message, details}} (api-spec.md). */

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

/**
 * Flatten DRF validation details into "path → first message", e.g.
 * {facility: {postal_code: ["Use a 5-digit ZIP"]}} → {"facility.postal_code": "Use a 5-digit ZIP"}.
 * Form-wide errors come back under "non_field_errors".
 */
export function fieldErrors(details: Record<string, unknown>, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(details)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (typeof value === "string") {
      result[path] = value;
    } else if (Array.isArray(value)) {
      // A list of messages for this field, or one entry per item of a nested list.
      const firstMessage = value.find((item): item is string => typeof item === "string");
      if (firstMessage !== undefined) result[path] = firstMessage;
      value.forEach((item: unknown, index) => {
        if (isRecord(item)) Object.assign(result, fieldErrors(item, `${path}.${String(index)}`));
      });
    } else if (isRecord(value)) {
      Object.assign(result, fieldErrors(value, path));
    }
  }
  return result;
}
