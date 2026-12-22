import type {
  AuditLogFilter,
  AuditLogRecord,
} from "@/modules/audit-logs/domain/dto/AuditLogDTO";

export interface AuditLogRepositoryInterface {
  findPaginated(filter: AuditLogFilter): Promise<{
    readonly items: readonly AuditLogRecord[];
    readonly total: number;
  }>;
}
