import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import type {
  LogoutInputDTO,
  LogoutUseCase,
} from "@/modules/auth/application/usecases/LogoutUseCase";
import type {
  RefreshTokenInputDTO,
  RefreshTokenUseCase,
} from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import type {
  AuthTokenPairDTO,
  LoginInputDTO,
} from "@/modules/auth/domain/dto/AuthDTO";

export class AuthService {
  private readonly loginUseCase: LoginUseCase;
  private readonly refreshTokenUseCase: RefreshTokenUseCase;
  private readonly logoutUseCase: LogoutUseCase;

  constructor(deps: {
    readonly loginUseCase: LoginUseCase;
    readonly refreshTokenUseCase: RefreshTokenUseCase;
    readonly logoutUseCase: LogoutUseCase;
  }) {
    this.loginUseCase = deps.loginUseCase;
    this.refreshTokenUseCase = deps.refreshTokenUseCase;
    this.logoutUseCase = deps.logoutUseCase;
  }

  public login(
    input: LoginInputDTO,
  ): Promise<Result<AuthTokenPairDTO, AppError>> {
    return this.loginUseCase.execute(input);
  }

  public refreshToken(
    input: RefreshTokenInputDTO,
  ): Promise<Result<AuthTokenPairDTO, AppError>> {
    return this.refreshTokenUseCase.execute(input);
  }

  public logout(
    input: LogoutInputDTO,
  ): Promise<Result<{ readonly loggedOut: true }, AppError>> {
    return this.logoutUseCase.execute(input);
  }
}
