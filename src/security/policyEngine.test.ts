import { describe, expect, it } from "vitest";
import { PERMISSIONS } from "@/security/Permissions";
import { hasAllPermissions, hasPermission } from "@/security/policyEngine";

describe("policyEngine", () => {
  it("should grant all permissions to SUPER_ADMIN", () => {
    // Arrange
    const allPermissions = Object.values(PERMISSIONS);

    // Act
    const allowed = hasAllPermissions("SUPER_ADMIN", allPermissions);

    // Assert
    expect(allowed).toBe(true);
  });

  it("should prevent PROKTOR_UJIAN from reading audit logs", () => {
    // Arrange & Act
    const canWriteVpn = hasPermission(
      "PROKTOR_UJIAN",
      PERMISSIONS.VPN_ACCOUNTS_WRITE,
    );
    const canReadAudit = hasPermission(
      "PROKTOR_UJIAN",
      PERMISSIONS.AUDIT_LOGS_READ,
    );

    // Assert
    expect(canWriteVpn).toBe(true);
    expect(canReadAudit).toBe(false);
  });

  it("should restrict PENGAWAS to read, logs, and password reset only", () => {
    // Arrange & Act
    const canReset = hasPermission(
      "PENGAWAS",
      PERMISSIONS.VPN_ACCOUNTS_RESET_PASSWORD,
    );
    const canDelete = hasPermission(
      "PENGAWAS",
      PERMISSIONS.VPN_ACCOUNTS_DELETE,
    );
    const canForceClose = hasPermission(
      "PENGAWAS",
      PERMISSIONS.ACTIVE_SESSIONS_FORCE_CLOSE,
    );

    // Assert
    expect(canReset).toBe(true);
    expect(canDelete).toBe(false);
    expect(canForceClose).toBe(false);
  });
});
