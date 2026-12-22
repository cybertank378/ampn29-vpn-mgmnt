import { randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { err, ok, type Result } from "@/core/base/Result";
import { ForbiddenError } from "@/core/errors/AppError";
import { CSRF_HEADER_NAME, CSRF_TOKEN_COOKIE } from "@/security/cookieConfig";

export function generateCsrfToken(): string {
  return randomBytes(32).toString("hex");
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function verifyCsrfToken(
  request: NextRequest,
): Result<true, ForbiddenError> {
  const cookieToken = request.cookies.get(CSRF_TOKEN_COOKIE)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || !safeCompare(cookieToken, headerToken)) {
    return err(new ForbiddenError("Token CSRF tidak valid atau tidak ada"));
  }

  return ok(true);
}
