import { describe, expect, it } from "vitest";
import { err, ok } from "@/core/base/Result";

describe("Result", () => {
  it("should wrap and map ok values", () => {
    // Arrange
    const initial = ok(10);

    // Act
    const mapped = initial.map((n) => n * 2);

    // Assert
    expect(initial.isOk).toBe(true);
    expect(initial.isErr).toBe(false);
    expect(mapped.isOk).toBe(true);
    expect(mapped.unwrapOr(0)).toBe(20);
  });

  it("should preserve error without running map callback", () => {
    // Arrange
    const failure = err<number, string>("GAGAL");

    // Act
    const mapped = failure.map((n) => n * 2);

    // Assert
    expect(failure.isErr).toBe(true);
    expect(failure.isOk).toBe(false);
    expect(mapped.isErr).toBe(true);
    if (mapped.isErr) {
      expect(mapped.error).toBe("GAGAL");
    }
    expect(mapped.unwrapOr(99)).toBe(99);
  });
});
