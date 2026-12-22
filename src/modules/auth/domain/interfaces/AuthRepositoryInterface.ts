import type {
  AuthUserRecord,
  RefreshTokenRecord,
} from "@/modules/auth/domain/dto/AuthDTO";

export interface AuthRepositoryInterface {
  findUserByUsername(username: string): Promise<AuthUserRecord | null>;
  findUserById(id: number): Promise<AuthUserRecord | null>;
  createRefreshToken(data: {
    readonly tokenHash: string;
    readonly userId: number;
    readonly expiresAt: Date;
  }): Promise<RefreshTokenRecord>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshTokenById(id: number, revokedAt: Date): Promise<void>;
  revokeRefreshTokenByHash(tokenHash: string, revokedAt: Date): Promise<void>;
  recordAuthAudit(data: {
    readonly actorId: number | null;
    readonly action: string;
    readonly ipAddress: string;
    readonly metadata?: Record<string, unknown>;
  }): Promise<void>;
}
