import { describe, expect, it, vi } from "vitest";
import { UnblockVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UnblockVpnAccountUseCase";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";

function makeAccountRecord(
  overrides: Partial<VpnAccountRecord> = {},
): VpnAccountRecord {
  return {
    id: BigInt(10),
    username: "20260010",
    fullName: "Siswa Uji",
    ntPassword: "A".repeat(32),
    groupName: "siswa_vpn",
    groupId: 1,
    isActive: false,
    isAutoBlocked: true,
    blockReason: "Auto-blocked: 2x disconnect > 5 menit",
    blockedAt: new Date("2026-12-28T02:00:00.000Z"),
    violationCount: 2,
    lastUnblockedAt: null,
    maxSessions: 1,
    examStartAt: null,
    examEndAt: null,
    version: 3,
    deletedAt: null,
    createdAt: new Date("2026-12-20T00:00:00.000Z"),
    updatedAt: new Date("2026-12-28T02:00:00.000Z"),
    ...overrides,
  };
}

describe("UnblockVpnAccountUseCase", () => {
  it("membuka blokir akun, mereset counter pelanggaran, dan mengisi lastUnblockedAt", async () => {
    // Arrange
    const now = new Date("2026-12-28T03:00:00.000Z");
    const blocked = makeAccountRecord();
    const unblocked = makeAccountRecord({
      isActive: true,
      isAutoBlocked: false,
      blockReason: null,
      blockedAt: null,
      violationCount: 0,
      lastUnblockedAt: now,
      version: 4,
    });
    const unblockSpy = vi.fn(async () => unblocked);
    const repo: VpnAccountRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn(async () => blocked),
      findByUsername: vi.fn(),
      create: vi.fn(),
      updateWithVersion: vi.fn(),
      softDelete: vi.fn(),
      restore: vi.fn(),
      unblock: unblockSpy,
      getSummary: vi.fn(),
    };
    const useCase = new UnblockVpnAccountUseCase(repo);

    // Act
    const result = await useCase.execute({ id: BigInt(10), now });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.account.isAutoBlocked).toBe(false);
      expect(result.value.account.isActive).toBe(true);
      expect(result.value.account.violationCount).toBe(0);
      expect(result.value.account.blockReason).toBeNull();
      expect(result.value.account.lastUnblockedAt).toBe(now.toISOString());
      expect(result.value.previousViolationCount).toBe(2);
    }
    expect(unblockSpy).toHaveBeenCalledWith(BigInt(10), now);
  });

  it("mengembalikan NOT_FOUND jika akun tidak ada", async () => {
    // Arrange
    const repo: VpnAccountRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn(async () => null),
      findByUsername: vi.fn(),
      create: vi.fn(),
      updateWithVersion: vi.fn(),
      softDelete: vi.fn(),
      restore: vi.fn(),
      unblock: vi.fn(),
      getSummary: vi.fn(),
    };
    const useCase = new UnblockVpnAccountUseCase(repo);

    // Act
    const result = await useCase.execute({ id: BigInt(999) });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.code).toBe("NOT_FOUND");
    }
  });

  it("menolak membuka blokir akun yang sudah diarsipkan (soft-deleted)", async () => {
    // Arrange
    const repo: VpnAccountRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn(async () =>
        makeAccountRecord({ deletedAt: new Date("2026-12-27T00:00:00.000Z") }),
      ),
      findByUsername: vi.fn(),
      create: vi.fn(),
      updateWithVersion: vi.fn(),
      softDelete: vi.fn(),
      restore: vi.fn(),
      unblock: vi.fn(),
      getSummary: vi.fn(),
    };
    const useCase = new UnblockVpnAccountUseCase(repo);

    // Act
    const result = await useCase.execute({ id: BigInt(10) });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.code).toBe("DOMAIN_ERROR");
    }
  });
});
