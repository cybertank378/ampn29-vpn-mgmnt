import type { UserRole } from "@/generated/prisma/enums";

export interface AuthUserRecord {
  readonly id: number;
  readonly username: string;
  readonly email: string | null;
  readonly fullName: string;
  readonly passwordHash: string;
  readonly role: UserRole;
  readonly classroomId: number | null;
  readonly isActive: boolean;
}

export interface AuthUserPublicDTO {
  readonly id: number;
  readonly username: string;
  readonly email: string | null;
  readonly fullName: string;
  readonly role: UserRole;
  readonly classroomId: number | null;
}

export interface LoginInputDTO {
  readonly username: string;
  readonly password: string;
  readonly ipAddress: string;
}

export interface AuthTokenPairDTO {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly user: AuthUserPublicDTO;
}

export interface RefreshTokenRecord {
  readonly id: number;
  readonly tokenHash: string;
  readonly userId: number;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
}
