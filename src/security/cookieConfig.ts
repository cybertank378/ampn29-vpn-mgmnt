export const ACCESS_TOKEN_COOKIE = "vpn_access_token";
export const REFRESH_TOKEN_COOKIE = "vpn_refresh_token";
export const CSRF_TOKEN_COOKIE = "vpn_csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";

export interface SessionCookieOptions {
  readonly httpOnly: boolean;
  readonly secure: boolean;
  readonly sameSite: "lax";
  readonly path: string;
  readonly maxAge: number;
}

export function buildSessionCookieOptions(
  secure: boolean,
  maxAgeSeconds: number,
): SessionCookieOptions {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function buildCsrfCookieOptions(
  secure: boolean,
  maxAgeSeconds: number,
): SessionCookieOptions {
  return {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
