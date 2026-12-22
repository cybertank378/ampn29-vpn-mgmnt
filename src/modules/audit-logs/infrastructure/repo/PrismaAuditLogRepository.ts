import { prisma } from "@/libs/prisma";
import {
  buildAuditLogWhereClause,
  buildListAuditLogsQuery,
} from "@/modules/audit-logs/domain/builders/AuditLogQueryBuilder";
import type {
  AuditLogFilter,
  AuditLogRecord,
} from "@/modules/audit-logs/domain/dto/AuditLogDTO";
import type { AuditLogRepositoryInterface } from "@/modules/audit-logs/domain/interfaces/AuditLogInterfaces";

export class PrismaAuditLogRepository implements AuditLogRepositoryInterface {
  public async findPaginated(filter: AuditLogFilter): Promise<{
    readonly items: readonly AuditLogRecord[];
    readonly total: number;
  }> {
    const where = buildAuditLogWhereClause(filter);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany(buildListAuditLogsQuery(filter)),
      prisma.auditLog.count({ where }),
    ]);
    return { items, total };
  }
}
