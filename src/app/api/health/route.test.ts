import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("mengembalikan status ok dengan HTTP 200 dan Cache-Control no-store", async () => {
    // Arrange
    const beforeCall = Date.now();

    // Act
    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      timestamp: string;
    };

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.status).toBe("ok");
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(Date.parse(body.timestamp)).toBeGreaterThanOrEqual(beforeCall);
    expect(Object.keys(body).sort()).toEqual(["status", "timestamp"]);
  });
});
