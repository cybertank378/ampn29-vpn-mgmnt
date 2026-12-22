import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import { type AppError, UnauthorizedError } from "@/core/errors/AppError";
import { addDays } from "@/libs/DateUtils";
import type {
  AuthTokenPairDTO,
  LoginInputDTO,
} from "@/modules/auth/domain/dto/AuthDTO";
import { AuthUserEntity } from "@/modules/auth/domain/entities/AuthUserEntity";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import type { PasswordHasherInterface } from "@/modules/auth/domain/interfaces/PasswordHasherInterface";
import {
  toAuthContextPayload,
  toAuthUserPublicDTO,
} from "@/modules/auth/domain/mappers/AuthMapper";
import type { AuthTokenSecrets } from "@/modules/auth/domain/types/AuthTypes";
import { Username } from "@/modules/auth/domain/value-objects/Username";
import {
  hashTokenSha256,
  signAccessToken,
  signRefreshToken,
} from "@/security/tokenService";

export class LoginUseCase extends BaseUseCase<LoginInputDTO, AuthTokenPairDTO> {
  private readonly repository: AuthRepositoryInterface;
  private readonly passwordHasher: PasswordHasherInterface;
  private readonly secrets: AuthTokenSecrets;

  constructor(
    repository: AuthRepositoryInterface,
    passwordHasher: PasswordHasherInterface,
    secrets: AuthTokenSecrets,
  ) {
    super();
    this.repository = repository;
    this.passwordHasher = passwordHasher;
    this.secrets = secrets;
  }

  public async execute(
    input: LoginInputDTO,
  ): Promise<Result<AuthTokenPairDTO, AppError>> {
    const usernameResult = Username.create(input.username);
    if (usernameResult.isErr) {
      return err(usernameResult.error);
    }
    const normalizedUsername = usernameResult.value.value;

    const record = await this.repository.findUserByUsername(normalizedUsername);
    if (!record) {
      await this.repository.recordAuthAudit({
        actorId: null,
        action: "AUTH_LOGIN_FAILED",
        ipAddress: input.ipAddress,
        metadata: { username: normalizedUsername, reason: "USER_NOT_FOUND" },
      });
      return err(new UnauthorizedError("Username atau password salah"));
    }

    const user = AuthUserEntity.fromRecord(record);
    const canLogin = user.assertCanLogin();
    if (canLogin.isErr) {
      await this.repository.recordAuthAudit({
        actorId: user.id,
        action: "AUTH_LOGIN_BLOCKED",
        ipAddress: input.ipAddress,
        metadata: { username: normalizedUsername, reason: "USER_INACTIVE" },
      });
      return err(canLogin.error);
    }

    const isPasswordValid = await this.passwordHasher.verify(
      user.passwordHash,
      input.password,
    );
    if (!isPasswordValid) {
      await this.repository.recordAuthAudit({
        actorId: user.id,
        action: "AUTH_LOGIN_FAILED",
        ipAddress: input.ipAddress,
        metadata: { username: normalizedUsername, reason: "INVALID_PASSWORD" },
      });
      return err(new UnauthorizedError("Username atau password salah"));
    }

    const accessToken = await signAccessToken(
      toAuthContextPayload(user),
      this.secrets.accessSecret,
    );
    const refreshToken = await signRefreshToken(
      user.id,
      this.secrets.refreshSecret,
    );

    await this.repository.createRefreshToken({
      tokenHash: hashTokenSha256(refreshToken),
      userId: user.id,
      expiresAt: addDays(new Date(), 7),
    });

    await this.repository.recordAuthAudit({
      actorId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      ipAddress: input.ipAddress,
      metadata: { username: user.username, role: user.role },
    });

    return ok({
      accessToken,
      refreshToken,
      user: toAuthUserPublicDTO(user),
    });
  }
}
