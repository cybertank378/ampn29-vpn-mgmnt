import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import type { UserRole } from "@/generated/prisma/enums";
import type { AuthContext } from "@/security/AuthContext";

const ACCESS_TTL_SECONDS = 15 * 60; // 15 menit
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 hari

export const TOKEN_TTLS = {
  ACCESS_SECONDS: ACCESS_TTL_SECONDS,
  REFRESH_SECONDS: REFRESH_TTL_SECONDS,
} as const;

export interface TokenPayload extends AuthContext {
  readonly jti: string;
}

export function hashTokenSha256(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getSecretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  context: AuthContext,
  secret: string,
): Promise<string> {
  return new SignJWT({
    username: context.username,
    email: context.email,
    fullName: context.fullName,
    role: context.role,
    classroomId: context.classroomId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(context.userId))
    .setJti(randomBytes(16).toString("hex"))
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(getSecretKey(secret));
}

export async function signRefreshToken(
  userId: number,
  secret: string,
): Promise<string> {
  return new SignJWT({ type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setJti(randomBytes(24).toString("hex"))
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_SECONDS}s`)
    .sign(getSecretKey(secret));
}

export async function verifyAccessToken(
  token: string,
  secret: string,
): Promise<AuthContext | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secret));
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }

    return {
      userId,
      username: String(payload.username ?? ""),
      email: typeof payload.email === "string" ? payload.email : null,
      fullName: String(payload.fullName ?? ""),
      role: payload.role as UserRole,
      classroomId:
        typeof payload.classroomId === "number" ? payload.classroomId : null,
    };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(
  token: string,
  secret: string,
): Promise<{ readonly userId: number } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secret));
    if (payload.type !== "refresh") {
      return null;
    }
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }
    return { userId };
  } catch {
    return null;
  }
}
