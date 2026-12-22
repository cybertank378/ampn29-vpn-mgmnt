import { describe, expect, it, vi } from "vitest";
import { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import type { AuthUserRecord } from "@/modules/auth/domain/dto/AuthDTO";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import type { PasswordHasherInterface } from "@/modules/auth/domain/interfaces/PasswordHasherInterface";

function createMockRepository(
  user: AuthUserRecord | null,
): AuthRepositoryInterface {
  return {
    findUserByUsername: vi.fn().mockResolvedValue(user),
    findUserById: vi.fn().mockResolvedValue(user),
    createRefreshToken: vi.fn().mockImplementation(async (data) => ({
      id: 1,
      tokenHash: data.tokenHash,
      userId: data.userId,
      expiresAt: data.expiresAt,
      revokedAt: null,
    })),
    findRefreshTokenByHash: vi.fn().mockResolvedValue(null),
    revokeRefreshTokenById: vi.fn().mockResolvedValue(undefined),
    revokeRefreshTokenByHash: vi.fn().mockResolvedValue(undefined),
    recordAuthAudit: vi.fn().mockResolvedValue(undefined),
  };
}

describe("LoginUseCase", () => {
  const secrets = {
    accessSecret: "a".repeat(40),
    refreshSecret: "b".repeat(40),
  };

  const activeUser: AuthUserRecord = {
    id: 10,
    username: "admin_it",
    email: "admin@smpn29jkt.sch.id",
    fullName: "Admin IT",
    passwordHash: "$argon2id$mock-hash",
    role: "SUPER_ADMIN",
    classroomId: null,
    isActive: true,
  };

  it("should issue token pair and record audit log for valid username credentials", async () => {
    // Arrange
    const repo = createMockRepository(activeUser);
    const hasher: PasswordHasherInterface = {
      hash: vi.fn(),
      verify: vi.fn().mockResolvedValue(true),
    };
    const useCase = new LoginUseCase(repo, hasher, secrets);

    // Act
    const result = await useCase.execute({
      username: "Admin_IT",
      password: "ValidPassword!",
      ipAddress: "127.0.0.1",
    });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.accessToken.length).toBeGreaterThan(20);
      expect(result.value.refreshToken.length).toBeGreaterThan(20);
      expect(result.value.user.username).toBe("admin_it");
    }
    expect(repo.createRefreshToken).toHaveBeenCalledTimes(1);
    expect(repo.recordAuthAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "AUTH_LOGIN_SUCCESS" }),
    );
  });

  it("should reject invalid password with 401 UNAUTHORIZED", async () => {
    // Arrange
    const repo = createMockRepository(activeUser);
    const hasher: PasswordHasherInterface = {
      hash: vi.fn(),
      verify: vi.fn().mockResolvedValue(false),
    };
    const useCase = new LoginUseCase(repo, hasher, secrets);

    // Act
    const result = await useCase.execute({
      username: "admin_it",
      password: "WrongPassword",
      ipAddress: "127.0.0.1",
    });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(401);
      expect(result.error.code).toBe("UNAUTHORIZED");
    }
    expect(repo.createRefreshToken).not.toHaveBeenCalled();
  });

  it("should reject inactive account with 403 FORBIDDEN", async () => {
    // Arrange
    const repo = createMockRepository({ ...activeUser, isActive: false });
    const hasher: PasswordHasherInterface = {
      hash: vi.fn(),
      verify: vi.fn().mockResolvedValue(true),
    };
    const useCase = new LoginUseCase(repo, hasher, secrets);

    // Act
    const result = await useCase.execute({
      username: "admin_it",
      password: "ValidPassword!",
      ipAddress: "127.0.0.1",
    });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(403);
      expect(result.error.code).toBe("FORBIDDEN");
    }
  });
});
