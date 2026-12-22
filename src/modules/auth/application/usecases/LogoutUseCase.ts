import { BaseUseCase } from "@/core/base/BaseUseCase";
import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthRepositoryInterface } from "@/modules/auth/domain/interfaces/AuthRepositoryInterface";
import { hashTokenSha256 } from "@/security/tokenService";

export interface LogoutInputDTO {
  readonly refreshToken?: string;
  readonly actorId: number | null;
  readonly ipAddress: string;
}

export class LogoutUseCase extends BaseUseCase<
  LogoutInputDTO,
  { readonly loggedOut: true }
> {
  private readonly repository: AuthRepositoryInterface;

  constructor(repository: AuthRepositoryInterface) {
    super();
    this.repository = repository;
  }

  public async execute(
    input: LogoutInputDTO,
  ): Promise<Result<{ readonly loggedOut: true }, AppError>> {
    if (input.refreshToken) {
      await this.repository.revokeRefreshTokenByHash(
        hashTokenSha256(input.refreshToken),
        new Date(),
      );
    }

    await this.repository.recordAuthAudit({
      actorId: input.actorId,
      action: "AUTH_LOGOUT",
      ipAddress: input.ipAddress,
    });

    return ok({ loggedOut: true });
  }
}
