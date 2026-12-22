export function isRefreshTokenUsable(
  token: { readonly expiresAt: Date; readonly revokedAt: Date | null } | null,
  now: Date = new Date(),
): boolean {
  if (!token) {
    return false;
  }
  return token.revokedAt === null && token.expiresAt > now;
}
