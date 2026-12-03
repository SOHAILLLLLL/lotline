/** TLC normalization. Spec: docs/05-architecture/domain-rules.md#tlc-normalization. */

export const MAX_TLC_LENGTH = 100;

export type TlcErrorCode = "EMPTY_TLC" | "TLC_TOO_LONG";

export class TlcError extends Error {
  constructor(readonly code: TlcErrorCode) {
    super(code);
    this.name = "TlcError";
  }
}

const WHITESPACE = /[\t\n\v\f\r \xa0]/g; // spec step 2 (\xa0 = no-break space)
// eslint-disable-next-line no-control-regex -- removing control characters is the point
const CONTROL = /[\x00-\x1f\x7f]/g;
const SPACES = / {2,}/g;
const LOT_AI_PREFIX = "(10)";

const trimSpaces = (value: string): string => value.replace(/^ +| +$/g, "");

const asciiUpper = (value: string): string =>
  value.replace(/[a-z]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 32));

/** Return the normalized TLC used for matching. Throws TlcError on invalid input. */
export function normalizeTlc(raw: string): string {
  let value = raw.normalize("NFC");
  value = value.replace(WHITESPACE, " ");
  value = value.replace(CONTROL, "");
  value = trimSpaces(value);
  if (value.startsWith(LOT_AI_PREFIX)) {
    value = trimSpaces(value.slice(LOT_AI_PREFIX.length));
  }
  value = value.replace(SPACES, " ");
  value = asciiUpper(value);
  if (value.length === 0) throw new TlcError("EMPTY_TLC");
  // Count Unicode code points, not UTF-16 units, to match the Python implementation.
  if (Array.from(value).length > MAX_TLC_LENGTH) throw new TlcError("TLC_TOO_LONG");
  return value;
}
