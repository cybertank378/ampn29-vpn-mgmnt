import { describe, expect, it, vi } from "vitest";
import {
  DetectReconnectAnomalyUseCase,
  MAX_ANOMALY_REPEATS,
  MAX_DISCONNECT_GAP_MS,
} from "@/modules/active-sessions/application/usecases/DetectReconnectAnomalyUseCase";
import type {
  AnomalySessionWindowRecord,
  AnomalyVpnAccountRecord,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type {
  AnomalyAuditLogger,
  ReconnectAnomalyRepositoryInterface,
} from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";

function makeAccount(
  overrides: Partial<AnomalyVpnAccountRecord> = {},
): AnomalyVpnAccountRecord {
  return {
    id: BigInt(10),
    username: "20260010",
    isActive: true,
    isAutoBlocked: false,
    violationCount: 0,
    lastUnblockedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

function makeDeps(
  sessions: readonly AnomalySessionWindowRecord[],
  accounts: readonly AnomalyVpnAccountRecord[],
) {
  const applyViolationUpdate = vi.fn(async () => {});
  const auditLogger: AnomalyAuditLogger = vi.fn(async () => {});
  const repository: ReconnectAnomalyRepositoryInterface = {
    findSessionsSince: vi.fn(async () => sessions),
    findAccountsByUsernames: vi.fn(async () => accounts),
    applyViolationUpdate,
  };

  return {
    useCase: new DetectReconnectAnomalyUseCase(repository, auditLogger),
    applyViolationUpdate,
    auditLogger,
  };
}

describe("DetectReconnectAnomalyUseCase", () => {
  const now = new Date("2026-12-28T03:00:00.000Z"); // 10:00 WIB

  it("tidak menghitung pelanggaran bila reconnect normal (<= 5 menit)", async () => {
    // Arrange
    const sessions: AnomalySessionWindowRecord[] = [
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:00:00.000Z"),
        acctStopTime: new Date("2026-12-28T01:10:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:14:59.000Z"), // 4m 59s gap
        acctStopTime: new Date("2026-12-28T01:30:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:35:00.000Z"), // exact 5m gap
        acctStopTime: null,
      },
    ];
    const { useCase, applyViolationUpdate, auditLogger } = makeDeps(sessions, [
      makeAccount(),
    ]);

    // Act
    const result = await useCase.execute({ now });

    // Assert
    expect(MAX_DISCONNECT_GAP_MS).toBe(5 * 60 * 1000);
    expect(MAX_ANOMALY_REPEATS).toBe(2);
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.evaluatedAccounts).toBe(1);
      expect(result.value.newlyBlockedCount).toBe(0);
    }
    expect(applyViolationUpdate).not.toHaveBeenCalled();
    expect(auditLogger).not.toHaveBeenCalled();
  });

  it("mencatat violationCount = 1 dan belum memblokir saat 1x disconnect > 5 menit", async () => {
    // Arrange
    const sessions: AnomalySessionWindowRecord[] = [
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:00:00.000Z"),
        acctStopTime: new Date("2026-12-28T01:10:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:17:00.000Z"), // 7m gap
        acctStopTime: null,
      },
    ];
    const { useCase, applyViolationUpdate, auditLogger } = makeDeps(sessions, [
      makeAccount(),
    ]);

    // Act
    const result = await useCase.execute({ now });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.updatedViolationCounts).toBe(1);
      expect(result.value.newlyBlockedCount).toBe(0);
    }
    expect(applyViolationUpdate).toHaveBeenCalledWith({
      id: BigInt(10),
      violationCount: 1,
      isAutoBlocked: false,
      blockReason: null,
      blockedAt: null,
    });
    expect(auditLogger).not.toHaveBeenCalled();
  });

  it("mengaktifkan auto-block dan mencatat AuditLog saat >= 2x disconnect > 5 menit", async () => {
    // Arrange
    const sessions: AnomalySessionWindowRecord[] = [
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:00:00.000Z"),
        acctStopTime: new Date("2026-12-28T01:10:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:18:00.000Z"), // 8m gap
        acctStopTime: new Date("2026-12-28T01:30:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:40:00.000Z"), // 10m gap
        acctStopTime: null,
      },
    ];
    const { useCase, applyViolationUpdate, auditLogger } = makeDeps(sessions, [
      makeAccount({ violationCount: 1 }),
    ]);

    // Act
    const result = await useCase.execute({ now, ipAddress: "127.0.0.1" });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.newlyBlockedCount).toBe(1);
      expect(result.value.newlyBlocked[0]?.violationCount).toBe(2);
      expect(result.value.newlyBlocked[0]?.blockReason).toContain(
        "Auto-blocked: 2x disconnect > 5 menit",
      );
    }
    expect(applyViolationUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: BigInt(10),
        violationCount: 2,
        isAutoBlocked: true,
        isActive: false,
        blockedAt: now,
      }),
    );
    expect(auditLogger).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "VPN_ACCOUNT_AUTO_BLOCKED",
        resource: "vpn_accounts",
        resourceId: "10",
        ipAddress: "127.0.0.1",
      }),
    );
  });

  it("mengabaikan riwayat disconnect sebelum lastUnblockedAt agar tidak langsung terblokir ulang", async () => {
    // Arrange
    const lastUnblockedAt = new Date("2026-12-28T02:00:00.000Z");
    const sessions: AnomalySessionWindowRecord[] = [
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:00:00.000Z"),
        acctStopTime: new Date("2026-12-28T01:10:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:20:00.000Z"), // gap lama (sebelum unblock)
        acctStopTime: new Date("2026-12-28T01:30:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T01:45:00.000Z"), // gap lama ke-2 (sebelum unblock)
        acctStopTime: new Date("2026-12-28T01:55:00.000Z"),
      },
      {
        username: "20260010",
        acctStartTime: new Date("2026-12-28T02:05:00.000Z"), // sesi baru pasca unblock
        acctStopTime: null,
      },
    ];
    const { useCase, applyViolationUpdate, auditLogger } = makeDeps(sessions, [
      makeAccount({ lastUnblockedAt, violationCount: 0 }),
    ]);

    // Act
    const result = await useCase.execute({ now });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.newlyBlockedCount).toBe(0);
      expect(result.value.updatedViolationCounts).toBe(0);
    }
    expect(applyViolationUpdate).not.toHaveBeenCalled();
    expect(auditLogger).not.toHaveBeenCalled();
  });
});
