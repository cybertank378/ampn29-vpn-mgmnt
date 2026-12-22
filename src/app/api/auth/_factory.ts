import { getEnv } from "@/core/env";
import { AuthService } from "@/modules/auth/application/services/AuthService";
import { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import { LogoutUseCase } from "@/modules/auth/application/usecases/LogoutUseCase";
import { RefreshTokenUseCase } from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import { Argon2PasswordHasher } from "@/modules/auth/infrastructure/Argon2PasswordHasher";
import { AuthController } from "@/modules/auth/infrastructure/http/AuthController";
import { PrismaAuthRepository } from "@/modules/auth/infrastructure/repo/PrismaAuthRepository";

export function createAuthController(): AuthController {
  const env = getEnv();
  const repository = new PrismaAuthRepository();
  const passwordHasher = new Argon2PasswordHasher();

  const secrets = {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
  };

  const authService = new AuthService({
    loginUseCase: new LoginUseCase(repository, passwordHasher, secrets),
    refreshTokenUseCase: new RefreshTokenUseCase(repository, secrets),
    logoutUseCase: new LogoutUseCase(repository),
  });

  return new AuthController({
    authService,
    accessSecret: env.JWT_ACCESS_SECRET,
    cookieSecure: env.COOKIE_SECURE,
  });
}
