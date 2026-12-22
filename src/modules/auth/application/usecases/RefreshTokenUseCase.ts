import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import { type AppError, UnauthorizedError } from "@/core/errors/AppError";
import { addDays } from "@/libs/DateUtils";
import type { AuthTokenPairDTO } from "@/modules/auth/domain/dto/AuthDTO";
import { AuthUserEntity } from "@/modules/auth/domain/entities/AuthUserEntity";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import {
  toAuthContextPayload,
  toAuthUserPublicDTO,
} from "@/modules/auth/domain/mappers/AuthMapper";
import { isRefreshTokenUsable } from "@/modules/auth/domain/policies/AuthPolicy";
import type { AuthTokenSecrets } from "@/modules/auth/domain/types/AuthTypes";
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/security/tokenService";

export interface RefreshTokenInputDTO {
  readonly refreshToken: string;
  readonly ipAddress: string;
}

export class RefreshTokenUseCase extends BaseUseCase<
  RefreshTokenInputDTO,
  AuthTokenPairDTO
> {
  private readonly repository: AuthRepositoryInterface;
  private readonly secrets: AuthTokenSecrets;

  constructor(repository: AuthRepositoryInterface, secrets: AuthTokenSecrets) {
    super();
    this.repository = repository;
    this.secrets = secrets;
  }

  public async execute(
    input: RefreshTokenInputDTO,
  ): Promise<Result<AuthTokenPairDTO, AppError>> {
    const verified = await verifyRefreshToken(
      input.refreshToken,
      this.secrets.refreshSecret,
    );
    if (!verified) {
      return err(new UnauthorizedError("Refresh token tidak valid"));
    }

    const tokenHash = hashTokenSha256(input.refreshToken);
    const stored = await this.repository.findRefreshTokenByHash(tokenHash);
    const now = new Date();

    if (!stored || !isRefreshTokenUsable(stored, now)) {
      return err(
        new UnauthorizedError("Refresh token telah kedaluwarsa atau dicabut"),
      );
    }

    const record = await this.repository.findUserById(stored.userId);
    if (!record) {
      await this.repository.revokeRefreshTokenById(stored.id, now);
      return err(new UnauthorizedError("Akun pengguna tidak aktif"));
    }

    const user = AuthUserEntity.fromRecord(record);
    if (user.assertCanLogin().isErr) {
      await this.repository.revokeRefreshTokenById(stored.id, now);
      return err(new UnauthorizedError("Akun pengguna tidak aktif"));
    }

    // Rotasi refresh token: cabut token lama, terbitkan token baru
    await this.repository.revokeRefreshTokenById(stored.id, now);

    const accessToken = await signAccessToken(
      toAuthContextPayload(user),
      this.secrets.accessSecret,
    );
    const nextRefreshToken = await signRefreshToken(
      user.id,
      this.secrets.refreshSecret,
    );

    await this.repository.createRefreshToken({
      tokenHash: hashTokenSha256(nextRefreshToken),
      userId: user.id,
      expiresAt: addDays(now, 7),
    });

    await this.repository.recordAuthAudit({
      actorId: user.id,
      action: "AUTH_TOKEN_REFRESH",
      ipAddress: input.ipAddress,
    });

    return ok({
      accessToken,
      refreshToken: nextRefreshToken,
      user: toAuthUserPublicDTO(user),
    });
  }
}
