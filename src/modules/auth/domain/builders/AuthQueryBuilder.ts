const AUTH_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  passwordHash: true,
  role: true,
  classroomId: true,
  isActive: true,
} as const;

const REFRESH_TOKEN_SELECT = {
  id: true,
  tokenHash: true,
  userId: true,
  expiresAt: true,
  revokedAt: true,
} as const;

export function buildFindUserByUsernameQuery(username: string) {
  return {
    where: { username: username.trim().toLowerCase() },
    select: AUTH_USER_SELECT,
  };
}

export function buildFindUserByIdQuery(id: number) {
  return {
    where: { id },
    select: AUTH_USER_SELECT,
  };
}

export function buildCreateRefreshTokenQuery(data: {
  readonly tokenHash: string;
  readonly userId: number;
  readonly expiresAt: Date;
}) {
  return {
    data: {
      tokenHash: data.tokenHash,
      userId: data.userId,
      expiresAt: data.expiresAt,
    },
    select: REFRESH_TOKEN_SELECT,
  };
}

export function buildFindRefreshTokenByHashQuery(tokenHash: string) {
  return {
    where: { tokenHash },
    select: REFRESH_TOKEN_SELECT,
  };
}

export function buildRevokeRefreshTokenByIdQuery(id: number, revokedAt: Date) {
  return {
    where: { id },
    data: { revokedAt },
  };
}

export function buildRevokeRefreshTokenByHashQuery(
  tokenHash: string,
  revokedAt: Date,
) {
  return {
    where: { tokenHash, revokedAt: null },
    data: { revokedAt },
  };
}
