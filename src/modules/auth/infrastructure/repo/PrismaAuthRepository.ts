import { prisma } from "@/libs/prisma";
import {
  buildCreateRefreshTokenQuery,
  buildFindRefreshTokenByHashQuery,
  buildFindUserByIdQuery,
  buildFindUserByUsernameQuery,
  buildRevokeRefreshTokenByHashQuery,
  buildRevokeRefreshTokenByIdQuery,
} from "@/modules/auth/domain/builders/AuthQueryBuilder";
import type {
  AuthUserRecord,
  RefreshTokenRecord,
} from "@/modules/auth/domain/dto/AuthDTO";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import { recordAuditLog } from "@/security/auditLogger";

export class PrismaAuthRepository implements AuthRepositoryInterface {
  public async findUserByUsername(
    username: string,
  ): Promise<AuthUserRecord | null> {
    return prisma.user.findUnique(buildFindUserByUsernameQuery(username));
  }

  public async findUserById(id: number): Promise<AuthUserRecord | null> {
    return prisma.user.findUnique(buildFindUserByIdQuery(id));
  }

  public async createRefreshToken(data: {
    readonly tokenHash: string;
    readonly userId: number;
    readonly expiresAt: Date;
  }): Promise<RefreshTokenRecord> {
    return prisma.refreshToken.create(buildCreateRefreshTokenQuery(data));
  }

  public async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    return prisma.refreshToken.findUnique(
      buildFindRefreshTokenByHashQuery(tokenHash),
    );
  }

  public async revokeRefreshTokenById(
    id: number,
    revokedAt: Date,
  ): Promise<void> {
    await prisma.refreshToken.update(
      buildRevokeRefreshTokenByIdQuery(id, revokedAt),
    );
  }

  public async revokeRefreshTokenByHash(
    tokenHash: string,
    revokedAt: Date,
  ): Promise<void> {
    await prisma.refreshToken.updateMany(
      buildRevokeRefreshTokenByHashQuery(tokenHash, revokedAt),
    );
  }

  public async recordAuthAudit(data: {
    readonly actorId: number | null;
    readonly action: string;
    readonly ipAddress: string;
    readonly metadata?: Record<string, unknown>;
  }): Promise<void> {
    await recordAuditLog({
      actorId: data.actorId,
      action: data.action,
      resource: "auth",
      ipAddress: data.ipAddress,
      metadata: data.metadata,
    });
  }
}
