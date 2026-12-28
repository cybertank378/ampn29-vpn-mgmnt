import type {
  ActiveSessionFilter,
  ActiveSessionRecord,
  AnomalySessionWindowRecord,
  AnomalyVpnAccountRecord,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";

export interface ActiveSessionRepositoryInterface {
  findPaginated(filter: ActiveSessionFilter): Promise<{
    readonly items: readonly ActiveSessionRecord[];
    readonly total: number;
  }>;
  findById(radAcctId: bigint): Promise<ActiveSessionRecord | null>;
  countActive(): Promise<number>;
  forceClose(radAcctId: bigint, now: Date): Promise<ActiveSessionRecord | null>;
}

export interface ReconnectAnomalyUpdateInput {
  readonly id: bigint;
  readonly violationCount: number;
  readonly isAutoBlocked: boolean;
  readonly blockReason: string | null;
  readonly blockedAt: Date | null;
  readonly isActive?: boolean;
}

export interface ReconnectAnomalyRepositoryInterface {
  findSessionsSince(
    dayStart: Date,
  ): Promise<readonly AnomalySessionWindowRecord[]>;
  findAccountsByUsernames(
    usernames: readonly string[],
  ): Promise<readonly AnomalyVpnAccountRecord[]>;
  applyViolationUpdate(input: ReconnectAnomalyUpdateInput): Promise<void>;
}

export interface AnomalyAuditEntry {
  readonly actorId?: number | null;
  readonly action: string;
  readonly resource: string;
  readonly resourceId?: string | number | null;
  readonly ipAddress?: string | null;
  readonly metadata?: Record<string, unknown>;
}

export type AnomalyAuditLogger = (entry: AnomalyAuditEntry) => Promise<void>;
