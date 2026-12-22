import { describe, expect, it } from "vitest";
import { buildAuditLogWhereClause } from "@/modules/audit-logs/domain/builders/AuditLogQueryBuilder";
import { toAuditLogResponseDTO } from "@/modules/audit-logs/domain/mappers/AuditLogMapper";

describe("audit-logs query builder & sensitive metadata sanitization", () => {
  it("should build filter clause for action, resource, actorUsername, and dates", () => {
    // Arrange
    const dateFrom = new Date("2026-12-22T00:00:00.000Z");
    const dateTo = new Date("2026-12-22T23:59:59.000Z");

    // Act
    const where = buildAuditLogWhereClause({
      page: 1,
      limit: 20,
      action: "VPN_ACCOUNT",
      resource: "vpn_accounts",
      actorUsername: "admin_it",
      dateFrom,
      dateTo,
    });

    // Assert
    expect(where.action?.contains).toBe("VPN_ACCOUNT");
    expect(where.resource?.contains).toBe("vpn_accounts");
    expect(where.actor?.username.contains).toBe("admin_it");
    expect(where.createdAt?.gte).toEqual(dateFrom);
    expect(where.createdAt?.lte).toEqual(dateTo);
  });

  it("should strip passwordHash, ntPassword, and tokenHash from metadata", () => {
    // Arrange
    const record = {
      id: BigInt(5),
      actorId: 1,
      action: "VPN_ACCOUNT_CREATE",
      resource: "vpn_accounts",
      resourceId: "12",
      ipAddress: "127.0.0.1",
      metadata: {
        username: "20260001",
        passwordHash: "secret-hash",
        ntPassword: "0CB6948805F797BF2A82807973B89537",
        tokenHash: "secret-token",
      },
      createdAt: new Date("2026-12-22T01:00:00.000Z"),
      actor: { username: "admin_it", fullName: "Admin IT" },
    };

    // Act
    const dto = toAuditLogResponseDTO(record);
    const meta = dto.metadata as Record<string, unknown>;

    // Assert
    expect(meta.username).toBe("20260001");
    expect("passwordHash" in meta).toBe(false);
    expect("ntPassword" in meta).toBe(false);
    expect("tokenHash" in meta).toBe(false);
  });
});
