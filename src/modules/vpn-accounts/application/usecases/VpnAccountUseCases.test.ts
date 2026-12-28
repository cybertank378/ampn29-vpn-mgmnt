import { describe, expect, it, vi } from "vitest";
import { CreateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/CreateVpnAccountUseCase";
import { DeleteVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/DeleteVpnAccountUseCase";
import { RestoreVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/RestoreVpnAccountUseCase";
import { UpdateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UpdateVpnAccountUseCase";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountEntity } from "@/modules/vpn-accounts/domain/entities/VpnAccountEntity";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { VpnAccountCode } from "@/modules/vpn-accounts/domain/value-objects/VpnAccountCode";
import { stripSensitiveFields } from "@/security/fieldGuard";

function createRecord(
  overrides: Partial<VpnAccountRecord> = {},
): VpnAccountRecord {
  const now = new Date("2026-12-22T00:00:00.000Z");
  return {
    id: BigInt(1),
    username: "20260001",
    fullName: "Budi Santoso",
    ntPassword: "0CB6948805F797BF2A82807973B89537",
    groupName: "siswa_vpn",
    groupId: 1,
    isActive: true,
    isAutoBlocked: false,
    blockReason: null,
    blockedAt: null,
    violationCount: 0,
    lastUnblockedAt: null,
    maxSessions: 1,
    examStartAt: null,
    examEndAt: null,
    version: 1,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockRepo(
  overrides: Partial<VpnAccountRepositoryInterface> = {},
): VpnAccountRepositoryInterface {
  return {
    findPaginated: vi.fn(),
    findById: vi.fn().mockResolvedValue(createRecord()),
    findByUsername: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(async (data) =>
      createRecord({
        username: data.username,
        fullName: data.fullName,
        ntPassword: data.ntPassword,
        groupName: data.groupName,
        isActive: data.isActive,
        maxSessions: data.maxSessions,
      }),
    ),
    updateWithVersion: vi.fn().mockImplementation(async (_id, ver, data) =>
      createRecord({
        version: ver + 1,
        fullName: data.fullName ?? "Budi Santoso",
        isActive: data.isActive ?? true,
        ntPassword: data.ntPassword ?? "0CB6948805F797BF2A82807973B89537",
      }),
    ),
    softDelete: vi
      .fn()
      .mockImplementation(async (_id, now) =>
        createRecord({ deletedAt: now, isActive: false, version: 2 }),
      ),
    restore: vi
      .fn()
      .mockImplementation(async () =>
        createRecord({ deletedAt: null, isActive: false, version: 3 }),
      ),
    getSummary: vi.fn(),
    ...overrides,
  };
}

describe("vpn-accounts domain & use cases", () => {
  it("should validate numeric NIS and reject non-numeric username", () => {
    // Arrange
    const validNis = "20260001";
    const invalidNis = "siswa-abc";

    // Act
    const okResult = VpnAccountCode.create(validNis);
    const errResult = VpnAccountCode.create(invalidNis);

    // Assert
    expect(okResult.isOk).toBe(true);
    expect(errResult.isErr).toBe(true);
  });

  it("should reject maxSessions outside 1-5 and examEndAt <= examStartAt", () => {
    // Arrange
    const start = new Date("2026-12-23T03:00:00.000Z");
    const end = new Date("2026-12-23T02:00:00.000Z");

    // Act
    const badSessions = VpnAccountEntity.validateInvariants({
      fullName: "Budi",
      maxSessions: 6,
      examStartAt: null,
      examEndAt: null,
    });
    const badDates = VpnAccountEntity.validateInvariants({
      fullName: "Budi",
      maxSessions: 1,
      examStartAt: start,
      examEndAt: end,
    });

    // Assert
    expect(badSessions.isErr).toBe(true);
    expect(badDates.isErr).toBe(true);
  });

  it("should hash password to uppercase 32-char NT-Password on create and strip sensitive fields", async () => {
    // Arrange
    const repo = createMockRepo();
    const useCase = new CreateVpnAccountUseCase(repo);

    // Act
    const result = await useCase.execute({
      username: "20260001",
      fullName: "Budi Santoso",
      plainPassword: "test",
      groupName: "siswa_vpn",
    });

    // Assert
    expect(result.isOk).toBe(true);
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "20260001",
        ntPassword: "0CB6948805F797BF2A82807973B89537",
      }),
    );
    if (result.isOk) {
      const sanitized = stripSensitiveFields(result.value) as unknown as Record<
        string,
        unknown
      >;
      expect("ntPassword" in sanitized).toBe(false);
    }
  });

  it("should update account and return 409 on optimistic lock version conflict", async () => {
    // Arrange
    const repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(createRecord({ version: 2 })),
    });
    const useCase = new UpdateVpnAccountUseCase(repo);

    // Act
    const conflictResult = await useCase.execute({
      id: BigInt(1),
      dto: { version: 1, fullName: "Nama Baru" },
    });
    const successResult = await useCase.execute({
      id: BigInt(1),
      dto: { version: 2, fullName: "Nama Baru", plainPassword: "test" },
    });

    // Assert
    expect(conflictResult.isErr).toBe(true);
    if (conflictResult.isErr) {
      expect(conflictResult.error.statusCode).toBe(409);
      expect(conflictResult.error.code).toBe("OPTIMISTIC_LOCK_CONFLICT");
    }
    expect(successResult.isOk).toBe(true);
    expect(repo.updateWithVersion).toHaveBeenCalledWith(
      BigInt(1),
      2,
      expect.objectContaining({
        fullName: "Nama Baru",
        ntPassword: "0CB6948805F797BF2A82807973B89537",
      }),
    );
  });

  it("should soft-delete account and keep it inactive on restore", async () => {
    // Arrange
    const deleteRepo = createMockRepo();
    const restoreRepo = createMockRepo({
      findById: vi
        .fn()
        .mockResolvedValue(
          createRecord({ deletedAt: new Date(), isActive: false, version: 2 }),
        ),
    });

    // Act
    const deleteResult = await new DeleteVpnAccountUseCase(deleteRepo).execute(
      BigInt(1),
    );
    const restoreResult = await new RestoreVpnAccountUseCase(
      restoreRepo,
    ).execute(BigInt(1));

    // Assert
    expect(deleteResult.isOk).toBe(true);
    if (deleteResult.isOk) {
      expect(deleteResult.value.isActive).toBe(false);
      expect(deleteResult.value.deletedAt).not.toBeNull();
    }
    expect(restoreResult.isOk).toBe(true);
    if (restoreResult.isOk) {
      expect(restoreResult.value.deletedAt).toBeNull();
      expect(restoreResult.value.isActive).toBe(false);
    }
  });
});
