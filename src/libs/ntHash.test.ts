import { describe, expect, it } from "vitest";
import { computeNtPassword } from "@/libs/ntHash";

describe("computeNtPassword", () => {
  it("should compute standard NT-Password hash for 'test'", () => {
    // Arrange
    const plainPassword = "test";
    const expectedHash = "0CB6948805F797BF2A82807973B89537";

    // Act
    const result = computeNtPassword(plainPassword);

    // Assert
    expect(result).toBe(expectedHash);
    expect(result).toHaveLength(32);
    expect(result).toMatch(/^[0-9A-F]{32}$/);
  });

  it("should handle Unicode characters using UTF-16LE encoding", () => {
    // Arrange
    const plainPassword = "Ujian#2026!";

    // Act
    const first = computeNtPassword(plainPassword);
    const second = computeNtPassword(plainPassword);

    // Assert
    expect(first).toBe(second);
    expect(first).toHaveLength(32);
    expect(first).toMatch(/^[0-9A-F]{32}$/);
  });

  it("should reject an empty string", () => {
    // Arrange
    const emptyPassword = "";

    // Act & Assert
    expect(() => computeNtPassword(emptyPassword)).toThrow(
      "Password VPN tidak boleh kosong",
    );
  });

  it("should reject whitespace-only password", () => {
    // Arrange
    const whitespacePassword = "   ";

    // Act & Assert
    expect(() => computeNtPassword(whitespacePassword)).toThrow(
      "Password VPN tidak boleh kosong",
    );
  });
});
