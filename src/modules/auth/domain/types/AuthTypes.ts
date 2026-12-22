export type AuthRole = "SUPER_ADMIN" | "PROKTOR_UJIAN" | "PENGAWAS";

export type AuthAuditAction =
  | "AUTH_LOGIN_SUCCESS"
  | "AUTH_LOGIN_FAILED"
  | "AUTH_LOGIN_BLOCKED"
  | "AUTH_TOKEN_REFRESH"
  | "AUTH_LOGOUT";

export interface AuthTokenSecrets {
  readonly accessSecret: string;
  readonly refreshSecret: string;
}
