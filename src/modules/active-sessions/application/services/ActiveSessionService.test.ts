import { describe, expect, it, vi } from "vitest";
import { ActiveSessionService } from "@/modules/active-sessions/application/services/ActiveSessionService";
import {
  buildActiveSessionWhereClause,
  buildForceCloseSessionQuery,
} from "@/modules/active-sessions/domain/builders/ActiveSessionQueryBuilder";
import type { ActiveSessionRecord } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type { ActiveSessionRepositoryInterface } from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";
import { buildActiveSessionSummary } from "@/modules/active-sessions/domain/mappers/ActiveSessionMapper";

function createSessionRecord(
  overrides: Partial<ActiveSessionRecord> = {},
): ActiveSessionRecord {
  return {
    radAcctId: BigInt(100),
    acctSessionId: "sess-1",
    username: "20260001",
    nasIpAddress: "172.28.0.3",
    framedIpAddress: "10.10.0.15",
    callingStationId: "114.124.1.10",
    acctStartTime: new Date("2026-12-22T01:00:00.000Z"),
    acctUpdateTime: new Date("2026-12-22T01:10:00.000Z"),
    acctStopTime: null,
    acctSessionTime: BigInt(600),
    acctInputOctets: BigInt(2048),
    acctOutputOctets: BigInt(4096),
    acctTerminateCause: null,
    ...overrides,
  };
}

describe("active-sessions query builder, summary & force close", () => {
  it("should default to activeOnly (acctStopTime: null) in query builder", () => {
    // Arrange
    const filter = { page: 1, limit: 20, search: "2026" };

    // Act
    const where = buildActiveSessionWhereClause(filter);
    const closeQuery = buildForceCloseSessionQuery(
      BigInt(100),
      new Date("2026-12-22T02:00:00.000Z"),
    );

    // Assert
    expect(where.acctStopTime).toBeNull();
    expect(closeQuery.data.acctTerminateCause).toBe("Admin-Reset");
  });

  it("should calculate pool utilization against 1022 IPs", () => {
    // Arrange
    const activeCount = 511;

    // Act
    const summary = buildActiveSessionSummary(activeCount);

    // Assert
    expect(summary.poolCapacity).toBe(1022);
    expect(summary.utilizationPercent).toBe(50);
  });

  it("should force close an active session successfully", async () => {
    // Arrange
    const repo: ActiveSessionRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(createSessionRecord()),
      countActive: vi.fn().mockResolvedValue(1),
      forceClose: vi.fn().mockResolvedValue(
        createSessionRecord({
          acctStopTime: new Date("2026-12-22T02:00:00.000Z"),
          acctTerminateCause: "Admin-Reset",
        }),
      ),
    };
    const service = new ActiveSessionService(repo);

    // Act
    const result = await service.forceClose(BigInt(100));

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.isActive).toBe(false);
      expect(result.value.terminateCause).toBe("Admin-Reset");
    }
  });

  it("should reject force close when session is already stopped", async () => {
    // Arrange
    const repo: ActiveSessionRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(
        createSessionRecord({
          acctStopTime: new Date("2026-12-22T01:30:00.000Z"),
          acctTerminateCause: "User-Request",
        }),
      ),
      countActive: vi.fn().mockResolvedValue(0),
      forceClose: vi.fn(),
    };
    const service = new ActiveSessionService(repo);

    // Act
    const result = await service.forceClose(BigInt(100));

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(422);
    }
    expect(repo.forceClose).not.toHaveBeenCalled();
  });
});
