import { describe, expect, it } from "vitest";

import { fieldErrors, readApiError } from "../src";

describe("readApiError", () => {
  it("reads code and details", () => {
    expect(
      readApiError({ error: { code: "pin_locked", message: "x", details: { a: 1 } } }),
    ).toEqual({
      code: "pin_locked",
      details: { a: 1 },
    });
  });

  it.each([undefined, null, "boom", { error: "x" }, { error: { code: 3 } }])(
    "falls back to unknown for %j",
    (body) => {
      expect(readApiError(body).code).toBe("unknown");
    },
  );
});

describe("fieldErrors", () => {
  it("flattens nested DRF validation details to dotted paths", () => {
    expect(
      fieldErrors({
        email: ["Enter a valid email address."],
        facility: { postal_code: ["Use a 5-digit ZIP or ZIP+4."], state: "Use the 2-letter code." },
        non_field_errors: ["Something form-wide."],
        ignored: 3,
      }),
    ).toEqual({
      email: "Enter a valid email address.",
      "facility.postal_code": "Use a 5-digit ZIP or ZIP+4.",
      "facility.state": "Use the 2-letter code.",
      non_field_errors: "Something form-wide.",
    });
  });

  it("reports every item of a nested list, with its index", () => {
    expect(
      fieldErrors({ lines: [{}, { quantity: ["Must be > 0"] }, { tlc: ["Required"] }] }),
    ).toEqual({
      "lines.1.quantity": "Must be > 0",
      "lines.2.tlc": "Required",
    });
  });
});
