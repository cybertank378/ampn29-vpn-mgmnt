import type { AuthLogFilter } from "@/modules/auth-logs/domain/dto/AuthLogDTO";

const AUTH_LOG_SELECT = {
  id: true,
  username: true,
  reply: true,
  calledStationId: true,
  callingStationId: true,
  authDate: true,
} as const;

export function buildAuthLogWhereClause(filter: {
  readonly search?: string;
  readonly reply?: "Access-Accept" | "Access-Reject";
  readonly dateFrom?: Date;
  readonly dateTo?: Date;
}) {
  const dateFilter =
    filter.dateFrom || filter.dateTo
      ? {
          authDate: {
            ...(filter.dateFrom ? { gte: filter.dateFrom } : {}),
            ...(filter.dateTo ? { lte: filter.dateTo } : {}),
          },
        }
      : {};

  return {
    ...(filter.search
      ? {
          username: {
            contains: filter.search.trim(),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(filter.reply ? { reply: filter.reply } : {}),
    ...dateFilter,
  };
}

export function buildListAuthLogsQuery(filter: AuthLogFilter) {
  const skip = (filter.page - 1) * filter.limit;
  return {
    where: buildAuthLogWhereClause(filter),
    select: AUTH_LOG_SELECT,
    skip,
    take: filter.limit,
    orderBy: [{ authDate: "desc" as const }, { id: "desc" as const }],
  };
}
