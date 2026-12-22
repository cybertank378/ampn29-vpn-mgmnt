import type { NextRequest } from "next/server";
import { err, ok, type Result } from "@/core/base/Result";
import { getEnv } from "@/core/env";
import { ForbiddenError, UnauthorizedError } from "@/core/errors/AppError";
import type { AuthContext } from "@/security/AuthContext";
import { ACCESS_TOKEN_COOKIE } from "@/security/cookieConfig";
import { verifyCsrfToken } from "@/security/csrf";
import type { Permission } from "@/security/Permissions";
import { hasPermission } from "@/security/policyEngine";
import { verifyAccessToken } from "@/security/tokenService";

export async function requireAuth(
  request: NextRequest,
  options?: {
    readonly permission?: Permission;
    readonly requireCsrf?: boolean;
  },
): Promise<Result<AuthContext, UnauthorizedError | ForbiddenError>> {
  if (options?.requireCsrf) {
    const csrfResult = verifyCsrfToken(request);
    if (csrfResult.isErr) {
      return err(csrfResult.error);
    }
  }

  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) {
    return err(new UnauthorizedError("Sesi autentikasi tidak ditemukan"));
  }

  const env = getEnv();
  const context = await verifyAccessToken(token, env.JWT_ACCESS_SECRET);
  if (!context) {
    return err(
      new UnauthorizedError("Token sesi tidak valid atau kedaluwarsa"),
    );
  }

  if (options?.permission && !hasPermission(context.role, options.permission)) {
    return err(new ForbiddenError());
  }

  return ok(context);
}
