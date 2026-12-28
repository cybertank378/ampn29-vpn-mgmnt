export interface VpnAccountRecord {
  readonly id: bigint;
  readonly username: string;
  readonly fullName: string;
  readonly ntPassword: string;
  readonly groupName: string;
  readonly groupId: number | null;
  readonly isActive: boolean;
  readonly isAutoBlocked: boolean;
  readonly blockReason: string | null;
  readonly blockedAt: Date | null;
  readonly violationCount: number;
  readonly lastUnblockedAt: Date | null;
  readonly maxSessions: number;
  readonly examStartAt: Date | null;
  readonly examEndAt: Date | null;
  readonly version: number;
  readonly deletedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface VpnAccountResponseDTO {
  readonly id: string;
  readonly username: string;
  readonly fullName: string;
  readonly groupName: string;
  readonly groupId: number | null;
  readonly isActive: boolean;
  readonly isAutoBlocked: boolean;
  readonly blockReason: string | null;
  readonly blockedAt: string | null;
  readonly violationCount: number;
  readonly lastUnblockedAt: string | null;
  readonly maxSessions: number;
  readonly examStartAt: string | null;
  readonly examEndAt: string | null;
  readonly version: number;
  readonly deletedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateVpnAccountRequestDTO {
  readonly username: string;
  readonly fullName: string;
  readonly plainPassword: string;
  readonly groupName: string;
  readonly groupId?: number | null;
  readonly isActive?: boolean;
  readonly maxSessions?: number;
  readonly examStartAt?: Date | null;
  readonly examEndAt?: Date | null;
}

export interface UpdateVpnAccountRequestDTO {
  readonly version: number;
  readonly fullName?: string;
  readonly plainPassword?: string;
  readonly groupName?: string;
  readonly groupId?: number | null;
  readonly isActive?: boolean;
  readonly maxSessions?: number;
  readonly examStartAt?: Date | null;
  readonly examEndAt?: Date | null;
}

export interface CreateVpnAccountPersistenceDTO {
  readonly username: string;
  readonly fullName: string;
  readonly ntPassword: string;
  readonly groupName: string;
  readonly groupId: number | null;
  readonly isActive: boolean;
  readonly maxSessions: number;
  readonly examStartAt: Date | null;
  readonly examEndAt: Date | null;
}

export interface UpdateVpnAccountPersistenceDTO {
  readonly fullName?: string;
  readonly ntPassword?: string;
  readonly groupName?: string;
  readonly groupId?: number | null;
  readonly isActive?: boolean;
  readonly maxSessions?: number;
  readonly examStartAt?: Date | null;
  readonly examEndAt?: Date | null;
}
