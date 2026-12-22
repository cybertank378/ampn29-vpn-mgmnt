import { describe, expect, it } from "vitest";
import {
  mapAuthErrorMessage,
  sanitizeNextPath,
  validateLoginForm,
} from "@/sections/auth/helpers/authUiHelpers";

describe("authUiHelpers", () => {
  it("should validate valid login form and reject invalid username or empty password", () => {
    // Arrange
    const validInput = { username: "admin_it", password: "SecretPassword!" };
    const invalidInput = { username: "a!", password: "" };

    // Act
    const validResult = validateLoginForm(validInput);
    const invalidResult = validateLoginForm(invalidInput);

    // Assert
    expect(validResult.success).toBe(true);
    expect(invalidResult.success).toBe(false);
    if (!invalidResult.success) {
      expect(invalidResult.fieldErrors.username).toBeDefined();
      expect(invalidResult.fieldErrors.password).toBeDefined();
    }
  });

  it("should map HTTP error codes 400, 401, 403, and 429 to Indonesian messages", () => {
    // Arrange & Act
    const msg400 = mapAuthErrorMessage("VALIDATION_ERROR", 400);
    const msg401 = mapAuthErrorMessage("UNAUTHORIZED", 401);
    const msg403 = mapAuthErrorMessage("FORBIDDEN", 403);
    const msg429 = mapAuthErrorMessage("RATE_LIMITED", 429);

    // Assert
    expect(msg400).toContain("tidak valid");
    expect(msg401).toContain("salah");
    expect(msg403).toContain("dinonaktifkan");
    expect(msg429).toContain("Terlalu banyak percobaan");
  });

  it("should allow only safe relative /dashboard redirect paths", () => {
    // Arrange & Act
    const validDashboard = sanitizeNextPath("/dashboard/vpn-accounts?page=2");
    const externalUrl = sanitizeNextPath("https://evil.example/dashboard");
    const protocolRelative = sanitizeNextPath("//evil.example/dashboard");
    const nonDashboard = sanitizeNextPath("/login");
    const prefixSpoof = sanitizeNextPath("/dashboard-fake");
    const empty = sanitizeNextPath(null);

    // Assert
    expect(validDashboard).toBe("/dashboard/vpn-accounts?page=2");
    expect(externalUrl).toBe("/dashboard");
    expect(protocolRelative).toBe("/dashboard");
    expect(nonDashboard).toBe("/dashboard");
    expect(prefixSpoof).toBe("/dashboard");
    expect(empty).toBe("/dashboard");
  });
});
