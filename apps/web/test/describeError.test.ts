import { describe, expect, it } from "vitest";

import { describeError } from "@/api/describeError";
import { ApiRequestError } from "@/api/request";
import i18n from "@/i18n";

describe("describeError", () => {
  it.each([
    ["network", "Can't reach LotLine. Check your internet connection and try again."],
    ["throttled", "Too many attempts. Wait a minute, then try again."],
    ["permission_denied", "Your role doesn't allow this."],
    ["validation_error", "Please fix the highlighted fields."],
    ["something_else", "Something went wrong. Try again; if it keeps happening, contact support."],
  ])("explains %s", (code, message) => {
    expect(describeError(new ApiRequestError(code, 400), i18n.t)).toBe(message);
  });

  it("has a fallback for non-API errors", () => {
    expect(describeError(new Error("boom"), i18n.t)).toMatch(/^Something went wrong/);
  });
});
