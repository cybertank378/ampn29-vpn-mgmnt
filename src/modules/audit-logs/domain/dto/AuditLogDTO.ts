export interface AuditLogRecord {
  readonly id: bigint;
  readonly actorId: number | null;
  readonly action: string;
  readonly resource: string;
  readonly resourceId: string | null;
  readonly ipAddress: string | null;
  readonly metadata: unknown;
  readonly createdAt: Date;
  readonly actor: {
    readonly username: string;
    readonly fullName: string;
  } | null;
}

export interface AuditLogResponseDTO {
  readonly id: string;
  readonly actorId: number | null;
  readonly actorUsername: string;
  readonly action: string;
  readonly resource: string;
  readonly resourceId: string | null;
  readonly ipAddress: string | null;
  readonly metadata: unknown;
  readonly createdAt: string;
}

export interface AuditLogFilter {
  readonly page: number;
  readonly limit: number;
  readonly action?: string;
  readonly resource?: string;
  readonly actorId?: number;
  readonly actorUsername?: string;
  readonly dateFrom?: Date;
  readonly dateTo?: Date;
}
