import { describe, expect, it } from "vitest";

import { createLotLineClient, type TokenPair } from "../src";

describe("createLotLineClient", () => {
  it("sends the bearer token and returns typed data", async () => {
    const seen: Request[] = [];
    const tokens: TokenPair = {
      access: "a",
      refresh: "r",
      facility_id: "0190e8a0-0000-7000-8000-000000000000",
      role: "owner",
      user_id: "0190e8a0-0000-7000-8000-000000000001",
      full_name: "Rosa Diaz",
    };
    const client = createLotLineClient({
      baseUrl: "https://api.example.test",
      getAccessToken: () => "token-123",
      fetch: (input: RequestInfo | URL) => {
        seen.push(input as Request);
        return Promise.resolve(Response.json(tokens));
      },
    });

    const { data } = await client.POST("/api/v1/auth/owner/login", {
      body: { email: "rosa@example.com", password: "dock-door-7-salmon" },
    });

    expect(data?.role).toBe("owner");
    expect(seen[0]?.url).toBe("https://api.example.test/api/v1/auth/owner/login");
    expect(seen[0]?.headers.get("Authorization")).toBe("Bearer token-123");
  });
});
