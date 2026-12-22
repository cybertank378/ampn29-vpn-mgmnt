export interface VpnGroupRecord {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly defaultMaxSessions: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface VpnGroupResponseDTO {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly defaultMaxSessions: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateVpnGroupDTO {
  readonly name: string;
  readonly description?: string | null;
  readonly defaultMaxSessions: number;
}

export interface UpdateVpnGroupDTO {
  readonly name?: string;
  readonly description?: string | null;
  readonly defaultMaxSessions?: number;
}
