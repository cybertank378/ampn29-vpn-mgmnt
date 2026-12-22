import type { AuditLogFilter } from "@/modules/audit-logs/domain/dto/AuditLogDTO";

const AUDIT_LOG_SELECT = {
  id: true,
  actorId: true,
  action: true,
  resource: true,
  resourceId: true,
  ipAddress: true,
  metadata: true,
  createdAt: true,
  actor: {
    select: {
      username: true,
      fullName: true,
    },
  },
} as const;

export function buildAuditLogWhereClause(filter: AuditLogFilter) {
  const dateFilter =
    filter.dateFrom || filter.dateTo
      ? {
          createdAt: {
            ...(filter.dateFrom ? { gte: filter.dateFrom } : {}),
            ...(filter.dateTo ? { lte: filter.dateTo } : {}),
          },
        }
      : {};

  return {
    ...(filter.action
      ? {
          action: {
            contains: filter.action.trim(),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(filter.resource
      ? {
          resource: {
            contains: filter.resource.trim(),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(filter.actorId !== undefined ? { actorId: filter.actorId } : {}),
    ...(filter.actorUsername
      ? {
          actor: {
            username: {
              contains: filter.actorUsername.trim(),
              mode: "insensitive" as const,
            },
          },
        }
      : {}),
    ...dateFilter,
  };
}

export function buildListAuditLogsQuery(filter: AuditLogFilter) {
  const skip = (filter.page - 1) * filter.limit;
  return {
    where: buildAuditLogWhereClause(filter),
    select: AUDIT_LOG_SELECT,
    skip,
    take: filter.limit,
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
  };
}
