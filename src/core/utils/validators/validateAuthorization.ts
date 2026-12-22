import { err, ok, type Result } from "@/core/base/Result";
import { ForbiddenError, UnauthorizedError } from "@/core/errors/AppError";
import type { AuthContext } from "@/security/AuthContext";
import type { Permission } from "@/security/Permissions";
import { hasPermission } from "@/security/policyEngine";

export function validateAuthorization(
  context: AuthContext | null,
  requiredPermission: Permission,
): Result<AuthContext, UnauthorizedError | ForbiddenError> {
  if (!context) {
    return err(new UnauthorizedError());
  }

  if (!hasPermission(context.role, requiredPermission)) {
    return err(new ForbiddenError());
  }

  return ok(context);
}
