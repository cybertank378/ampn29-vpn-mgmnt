import { describe, expect, it } from "vitest";
import { loginSchema } from "@/modules/auth/infrastructure/validators/auth.validator";

describe("auth.validator (loginSchema)", () => {
  it("positive: menerima username dan password valid", () => {
    // Arrange
    const payload = { username: "admin_it", password: "StrongPassword123!" };

    // Act
    const result = loginSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe("admin_it");
    }
  });

  it("positive: memangkas spasi di awal/akhir username", () => {
    // Arrange
    const payload = { username: "  operator.01  ", password: "secret" };

    // Act
    const result = loginSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe("operator.01");
    }
  });

  it("negative: menolak username terlalu pendek atau berisi karakter tidak valid", () => {
    // Arrange
    const tooShort = { username: "ab", password: "secret" };
    const invalidChars = { username: "admin@smpn29!", password: "secret" };

    // Act
    const r1 = loginSchema.safeParse(tooShort);
    const r2 = loginSchema.safeParse(invalidChars);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });

  it("negative: menolak password kosong", () => {
    // Arrange
    const payload = { username: "admin_it", password: "" };

    // Act
    const result = loginSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(false);
  });
});
