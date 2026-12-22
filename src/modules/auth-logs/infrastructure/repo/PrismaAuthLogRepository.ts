import { prisma } from "@/libs/prisma";
import {
  buildAuthLogWhereClause,
  buildListAuthLogsQuery,
} from "@/modules/auth-logs/domain/builders/AuthLogQueryBuilder";
import type {
  AuthLogFilter,
  AuthLogRecord,
  AuthLogSummaryDTO,
} from "@/modules/auth-logs/domain/dto/AuthLogDTO";
import type { AuthLogRepositoryInterface } from "@/modules/auth-logs/domain/interfaces/AuthLogInterfaces";

export class PrismaAuthLogRepository implements AuthLogRepositoryInterface {
  public async findPaginated(filter: AuthLogFilter): Promise<{
    readonly items: readonly AuthLogRecord[];
    readonly total: number;
  }> {
    const where = buildAuthLogWhereClause(filter);
    const [items, total] = await Promise.all([
      prisma.radPostAuth.findMany(buildListAuthLogsQuery(filter)),
      prisma.radPostAuth.count({ where }),
    ]);
    return { items, total };
  }

  public async getSummary(filter: {
    readonly search?: string;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
  }): Promise<AuthLogSummaryDTO> {
    const baseWhere = buildAuthLogWhereClause(filter);
    const [total, accepted, rejected] = await Promise.all([
      prisma.radPostAuth.count({ where: baseWhere }),
      prisma.radPostAuth.count({
        where: { ...baseWhere, reply: "Access-Accept" },
      }),
      prisma.radPostAuth.count({
        where: { ...baseWhere, reply: "Access-Reject" },
      }),
    ]);
    return { total, accepted, rejected };
  }
}
