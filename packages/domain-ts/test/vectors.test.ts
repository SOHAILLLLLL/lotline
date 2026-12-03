/** M0-11 / Law B-3: the same JSON vectors the Python implementation runs. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { Gs1Error, gtinCheckDigitOk, normalizeTlc, parseGs1, TlcError } from "../src";

interface VectorFile<E> {
  cases: { name: string; input: string; expected: E }[];
}

const load = <E>(name: string): VectorFile<E> =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/test-vectors/${name}`, import.meta.url)),
      "utf-8",
    ),
  ) as VectorFile<E>;

const tlc = load<{ normalized?: string; error?: string }>("tlc.json");
const gs1 = load<Record<string, unknown> & { error?: string; ai?: string | null }>("gs1.json");

describe("TLC normalization vectors", () => {
  it.each(tlc.cases)("$name", ({ input, expected }) => {
    if (expected.error !== undefined) {
      expect(() => normalizeTlc(input)).toThrow(TlcError);
      try {
        normalizeTlc(input);
      } catch (e) {
        expect((e as TlcError).code).toBe(expected.error);
      }
    } else {
      expect(normalizeTlc(input)).toBe(expected.normalized);
    }
  });

  it("is idempotent on every valid vector output", () => {
    for (const c of tlc.cases) {
      if (c.expected.normalized !== undefined) {
        expect(normalizeTlc(c.expected.normalized)).toBe(c.expected.normalized);
      }
    }
  });
});

describe("GS1 parsing vectors", () => {
  it.each(gs1.cases)("$name", ({ input, expected }) => {
    if (expected.error !== undefined) {
      let caught: unknown;
      try {
        parseGs1(input);
      } catch (e) {
        caught = e;
      }
      expect(caught).toBeInstanceOf(Gs1Error);
      expect([(caught as Gs1Error).code, (caught as Gs1Error).ai]).toEqual([
        expected.error,
        expected.ai,
      ]);
    } else {
      expect(parseGs1(input)).toEqual(expected);
    }
  });

  it("accepts exactly one check digit per GTIN body", () => {
    const body = "1061414100041";
    const valid = [...Array(10).keys()].filter((d) => gtinCheckDigitOk(`${body}${String(d)}`));
    expect(valid).toEqual([5]);
  });
});
