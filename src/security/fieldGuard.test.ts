import { describe, expect, it } from "vitest";
import { stripSensitiveFields } from "@/security/fieldGuard";

describe("stripSensitiveFields", () => {
  it("should remove passwordHash, ntPassword, and tokenHash recursively", () => {
    // Arrange
    const input = {
      id: 1,
      username: "9a.001",
      passwordHash: "secret-argon2",
      ntPassword: "0CB6948805F797BF2A82807973B89537",
      tokenHash: "sha256-token",
      nested: {
        label: "ok",
        nt_password: "hidden",
        password_hash: "hidden",
        token_hash: "hidden",
      },
      items: [{ name: "a", passwordHash: "drop-me" }],
      createdAt: new Date("2026-12-22T00:00:00.000Z"),
    };

    // Act
    const sanitized = stripSensitiveFields(input) as Record<string, unknown>;

    // Assert
    expect(sanitized.id).toBe(1);
    expect(sanitized.username).toBe("9a.001");
    expect("passwordHash" in sanitized).toBe(false);
    expect("ntPassword" in sanitized).toBe(false);
    expect("tokenHash" in sanitized).toBe(false);

    const nested = sanitized.nested as Record<string, unknown>;
    expect(nested.label).toBe("ok");
    expect("nt_password" in nested).toBe(false);
    expect("password_hash" in nested).toBe(false);
    expect("token_hash" in nested).toBe(false);

    const items = sanitized.items as Record<string, unknown>[];
    expect(items[0]?.name).toBe("a");
    expect(items[0] ? "passwordHash" in items[0] : true).toBe(false);
    expect(sanitized.createdAt).toBeInstanceOf(Date);
  });
});
