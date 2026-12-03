import { isNetworkFailure, NetworkError, networkAwareFetch, readApiError } from "@/api/errors";
import { appendPhoneDigit, formatUsPhone } from "@/session/phone";

describe("US phone entry", () => {
  it.each([
    ["", ""],
    ["31", "31"],
    ["312", "(312)"],
    ["3125", "(312) 5"],
    ["312555", "(312) 555"],
    ["3125550", "(312) 555-0"],
    ["3125550100", "(312) 555-0100"],
  ])("formats %s as %s", (digits, shown) => {
    expect(formatUsPhone(digits)).toBe(shown);
  });

  it("stops at 10 digits", () => {
    expect(appendPhoneDigit("3125550100", "9")).toBe("3125550100");
    expect(appendPhoneDigit("312", "5")).toBe("3125");
  });
});

describe("API error envelope", () => {
  it("reads code and details", () => {
    expect(
      readApiError({ error: { code: "pin_locked", message: "x", details: { a: 1 } } }),
    ).toEqual({
      code: "pin_locked",
      details: { a: 1 },
    });
  });

  it.each([undefined, null, "boom", { error: "x" }, { error: { code: 3 } }])(
    "falls back to unknown for %p",
    (body) => {
      expect(readApiError(body).code).toBe("unknown");
    },
  );

  it("only treats NetworkError as offline, not every TypeError", () => {
    expect(isNetworkFailure(new NetworkError(new TypeError("x")))).toBe(true);
    expect(isNetworkFailure(new TypeError("a bug in our code"))).toBe(false);
  });
});

describe("networkAwareFetch", () => {
  it("turns transport failures into NetworkError", async () => {
    const fetchFails = networkAwareFetch(() =>
      Promise.reject(new TypeError("Network request failed")),
    );
    await expect(fetchFails("https://api.test/x")).rejects.toBeInstanceOf(NetworkError);
  });

  it("gives up on a stalled connection after the timeout", async () => {
    const hangs: typeof fetch = (input) =>
      new Promise((_resolve, reject) => {
        (input as Request).signal.addEventListener("abort", () => {
          reject(new Error("aborted"));
        });
      });
    await expect(networkAwareFetch(hangs, 20)("https://api.test/x")).rejects.toBeInstanceOf(
      NetworkError,
    );
  });

  it("passes responses through", async () => {
    const ok = networkAwareFetch(() => Promise.resolve(new Response("{}", { status: 401 })));
    expect((await ok("https://api.test/x")).status).toBe(401);
  });
});
