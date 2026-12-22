import { describe, expect, it, vi } from "vitest";
import { RefreshTokenUseCase } from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import type { AuthUserRecord } from "@/modules/auth/domain/dto/AuthDTO";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import { hashTokenSha256, signRefreshToken } from "@/security/tokenService";

describe("RefreshTokenUseCase", () => {
  const secrets = {
    accessSecret: "a".repeat(40),
    refreshSecret: "b".repeat(40),
  };

  const activeUser: AuthUserRecord = {
    id: 7,
    username: "proktor_1",
    email: "proktor@smpn29jkt.sch.id",
    fullName: "Proktor Ujian",
    passwordHash: "$argon2id$mock",
    role: "PROKTOR_UJIAN",
    classroomId: null,
    isActive: true,
  };

  it("should rotate valid refresh token and revoke old token", async () => {
    // Arrange
    const oldToken = await signRefreshToken(
      activeUser.id,
      secrets.refreshSecret,
    );
    const oldHash = hashTokenSha256(oldToken);
    const repo: AuthRepositoryInterface = {
      findUserByUsername: vi.fn(),
      findUserById: vi.fn().mockResolvedValue(activeUser),
      createRefreshToken: vi.fn().mockImplementation(async (data) => ({
        id: 2,
        tokenHash: data.tokenHash,
        userId: data.userId,
        expiresAt: data.expiresAt,
        revokedAt: null,
      })),
      findRefreshTokenByHash: vi.fn().mockResolvedValue({
        id: 1,
        tokenHash: oldHash,
        userId: activeUser.id,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
      }),
      revokeRefreshTokenById: vi.fn().mockResolvedValue(undefined),
      revokeRefreshTokenByHash: vi.fn().mockResolvedValue(undefined),
      recordAuthAudit: vi.fn().mockResolvedValue(undefined),
    };
    const useCase = new RefreshTokenUseCase(repo, secrets);

    // Act
    const result = await useCase.execute({
      refreshToken: oldToken,
      ipAddress: "127.0.0.1",
    });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.refreshToken).not.toBe(oldToken);
      expect(result.value.accessToken.length).toBeGreaterThan(20);
    }
    expect(repo.revokeRefreshTokenById).toHaveBeenCalledWith(
      1,
      expect.any(Date),
    );
    expect(repo.createRefreshToken).toHaveBeenCalledTimes(1);
  });

  it("should reject revoked refresh token with 401 UNAUTHORIZED", async () => {
    // Arrange
    const oldToken = await signRefreshToken(
      activeUser.id,
      secrets.refreshSecret,
    );
    const repo: AuthRepositoryInterface = {
      findUserByUsername: vi.fn(),
      findUserById: vi.fn().mockResolvedValue(activeUser),
      createRefreshToken: vi.fn(),
      findRefreshTokenByHash: vi.fn().mockResolvedValue({
        id: 1,
        tokenHash: hashTokenSha256(oldToken),
        userId: activeUser.id,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: new Date(),
      }),
      revokeRefreshTokenById: vi.fn(),
      revokeRefreshTokenByHash: vi.fn(),
      recordAuthAudit: vi.fn(),
    };
    const useCase = new RefreshTokenUseCase(repo, secrets);

    // Act
    const result = await useCase.execute({
      refreshToken: oldToken,
      ipAddress: "127.0.0.1",
    });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(401);
    }
    expect(repo.createRefreshToken).not.toHaveBeenCalled();
  });
});
