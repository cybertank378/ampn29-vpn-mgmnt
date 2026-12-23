import { describe, expect, it } from "vitest";
import { listAuditLogsQuerySchema } from "@/modules/audit-logs/infrastructure/validators/auditLog.validator";

describe("auditLog.validator", () => {
  it("positive: menerima filter action, resource, actorId, dan actorUsername valid", () => {
    // Arrange
    const query = {
      page: "1",
      limit: "25",
      action: "VPN_ACCOUNT_IMPORT",
      resource: "vpn_accounts",
      actorId: "1",
      actorUsername: "admin_it",
    };

    // Act
    const result = listAuditLogsQuerySchema.safeParse(query);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.actorId).toBe(1);
      expect(result.data.limit).toBe(25);
    }
  });

  it("negative: menolak actorId non-positif dan limit > 100", () => {
    // Arrange
    const badActor = { actorId: "0" };
    const badLimit = { limit: "200" };

    // Act
    const r1 = listAuditLogsQuerySchema.safeParse(badActor);
    const r2 = listAuditLogsQuerySchema.safeParse(badLimit);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });
});
