/** GS1 element-string parser. Spec: docs/05-architecture/domain-rules.md#gs1-parsing. */

export const FNC1 = "\u001d";

export type Gs1ErrorCode =
  | "NOT_GS1"
  | "UNSUPPORTED_AI"
  | "BAD_LENGTH"
  | "NOT_NUMERIC"
  | "INVALID_CHARACTER"
  | "BAD_CHECK_DIGIT"
  | "DUPLICATE_AI";

export class Gs1Error extends Error {
  constructor(
    readonly code: Gs1ErrorCode,
    readonly ai: string | null = null,
  ) {
    super(ai === null ? code : `${code} (AI ${ai})`);
    this.name = "Gs1Error";
  }
}

interface AiSpec {
  readonly kind: "numeric" | "charset";
  readonly minLen: number;
  readonly maxLen: number;
  readonly checkDigit: boolean;
}

const numeric = (length: number, checkDigit = false): AiSpec => ({
  kind: "numeric",
  minLen: length,
  maxLen: length,
  checkDigit,
});
const charset = (maxLen: number): AiSpec => ({
  kind: "charset",
  minLen: 1,
  maxLen,
  checkDigit: false,
});

const AI_SPECS: ReadonlyMap<string, AiSpec> = new Map<string, AiSpec>([
  ["00", numeric(18)],
  ["01", numeric(14, true)],
  ["02", numeric(14, true)],
  ["10", charset(20)],
  ["11", numeric(6)],
  ["13", numeric(6)],
  ["15", numeric(6)],
  ["17", numeric(6)],
  ["21", charset(20)],
  ["37", { kind: "numeric", minLen: 1, maxLen: 8, checkDigit: false }],
  ["400", charset(30)],
  ["414", numeric(13)],
  ...[0, 1, 2, 3, 4, 5].flatMap((d): [string, AiSpec][] => [
    [`310${String(d)}`, numeric(6)],
    [`320${String(d)}`, numeric(6)],
  ]),
]);

export interface Gs1Summary {
  gtin: string | null;
  lot: string | null;
  pack_date: string | null;
  best_before: string | null;
  expiry: string | null;
  count: string | null;
  serial: string | null;
  sscc: string | null;
}

const SUMMARY_FIELDS: Readonly<Record<string, keyof Gs1Summary>> = {
  "00": "sscc",
  "01": "gtin",
  "10": "lot",
  "13": "pack_date",
  "15": "best_before",
  "17": "expiry",
  "21": "serial",
  "37": "count",
};

export interface Gs1Element {
  ai: string;
  value: string;
}

export interface Gs1Result extends Gs1Summary {
  elements: Gs1Element[];
}

const GS1_CHARSET = /^[!"%&'()*+,\-./0-9:;<=>?A-Z_a-z]+$/;
const DIGITS = /^[0-9]+$/;
const SYMBOLOGY_ID = /^\][A-Za-z][0-9A-Za-z]/;
const PAREN_ELEMENT = /\(([0-9]{2,4})\)([^(]*)/gy;
const LEADING_DIGITS = /[0-9]{2,4}/y;

export function gtinCheckDigitOk(digits: string): boolean {
  const body = digits.slice(0, -1);
  const check = Number(digits.slice(-1));
  let total = 0;
  Array.from(body)
    .reverse()
    .forEach((d, i) => {
      total += Number(d) * (i % 2 === 0 ? 3 : 1);
    });
  return (10 - (total % 10)) % 10 === check;
}

function specFor(ai: string): AiSpec {
  const spec = AI_SPECS.get(ai);
  if (spec === undefined) throw new Gs1Error("UNSUPPORTED_AI", ai);
  return spec;
}

function validate(ai: string, value: string): void {
  const spec = specFor(ai);
  if (value.length < spec.minLen || value.length > spec.maxLen)
    throw new Gs1Error("BAD_LENGTH", ai);
  if (spec.kind === "numeric" && !DIGITS.test(value)) throw new Gs1Error("NOT_NUMERIC", ai);
  if (spec.kind === "charset" && !GS1_CHARSET.test(value))
    throw new Gs1Error("INVALID_CHARACTER", ai);
  if (spec.checkDigit && !gtinCheckDigitOk(value)) throw new Gs1Error("BAD_CHECK_DIGIT", ai);
}

function parseParenthesized(text: string): [string, string][] {
  const pairs: [string, string][] = [];
  PAREN_ELEMENT.lastIndex = 0;
  let position = 0;
  for (let match = PAREN_ELEMENT.exec(text); match !== null; match = PAREN_ELEMENT.exec(text)) {
    pairs.push([match[1] ?? "", match[2] ?? ""]);
    position = PAREN_ELEMENT.lastIndex;
  }
  if (pairs.length === 0 || position !== text.length) throw new Gs1Error("NOT_GS1");
  for (const [ai] of pairs) specFor(ai);
  return pairs;
}

function readAi(text: string, position: number): string {
  for (const length of [2, 3, 4]) {
    const candidate = text.slice(position, position + length);
    if (candidate.length === length && AI_SPECS.has(candidate)) return candidate;
  }
  LEADING_DIGITS.lastIndex = position;
  const unknown = LEADING_DIGITS.exec(text);
  if (position === 0 || unknown === null) throw new Gs1Error("NOT_GS1");
  throw new Gs1Error("UNSUPPORTED_AI", unknown[0]);
}

function parseRaw(text: string): [string, string][] {
  if (!/^[0-9]/.test(text)) throw new Gs1Error("NOT_GS1");
  const pairs: [string, string][] = [];
  let position = 0;
  while (position < text.length) {
    if (text[position] === FNC1) {
      position += 1;
      continue;
    }
    const ai = readAi(text, position);
    position += ai.length;
    const spec = specFor(ai);
    let value: string;
    if (spec.minLen === spec.maxLen) {
      value = text.slice(position, position + spec.maxLen);
      position += value.length;
    } else {
      const fnc1 = text.indexOf(FNC1, position);
      const end = fnc1 === -1 ? text.length : fnc1;
      value = text.slice(position, end);
      position = end;
    }
    pairs.push([ai, value]);
  }
  return pairs;
}

/** Parse a GS1 element string. Throws Gs1Error with a stable `code`. */
export function parseGs1(raw: string): Gs1Result {
  const text = raw.replace(SYMBOLOGY_ID, "");
  if (text.length === 0) throw new Gs1Error("NOT_GS1");
  const pairs = text.startsWith("(") ? parseParenthesized(text) : parseRaw(text);

  const seen = new Set<string>();
  for (const [ai, value] of pairs) {
    if (seen.has(ai)) throw new Gs1Error("DUPLICATE_AI", ai);
    seen.add(ai);
    validate(ai, value);
  }

  const result: Gs1Result = {
    elements: pairs.map(([ai, value]) => ({ ai, value })),
    gtin: null,
    lot: null,
    pack_date: null,
    best_before: null,
    expiry: null,
    count: null,
    serial: null,
    sscc: null,
  };
  for (const [ai, value] of pairs) {
    const field = SUMMARY_FIELDS[ai];
    if (field !== undefined) result[field] = value;
  }
  return result;
}
