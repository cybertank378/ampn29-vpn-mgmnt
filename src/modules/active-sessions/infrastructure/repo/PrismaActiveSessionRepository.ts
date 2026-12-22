import { prisma } from "@/libs/prisma";
import {
  buildActiveSessionWhereClause,
  buildFindActiveSessionByIdQuery,
  buildForceCloseSessionQuery,
  buildListActiveSessionsQuery,
} from "@/modules/active-sessions/domain/builders/ActiveSessionQueryBuilder";
import type {
  ActiveSessionFilter,
  ActiveSessionRecord,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type { ActiveSessionRepositoryInterface } from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";

export class PrismaActiveSessionRepository
  implements ActiveSessionRepositoryInterface
{
  public async findPaginated(filter: ActiveSessionFilter): Promise<{
    readonly items: readonly ActiveSessionRecord[];
    readonly total: number;
  }> {
    const where = buildActiveSessionWhereClause(filter);
    const [items, total] = await Promise.all([
      prisma.radAcct.findMany(buildListActiveSessionsQuery(filter)),
      prisma.radAcct.count({ where }),
    ]);
    return { items, total };
  }

  public async findById(
    radAcctId: bigint,
  ): Promise<ActiveSessionRecord | null> {
    return prisma.radAcct.findUnique(
      buildFindActiveSessionByIdQuery(radAcctId),
    );
  }

  public async countActive(): Promise<number> {
    return prisma.radAcct.count({ where: { acctStopTime: null } });
  }

  public async forceClose(
    radAcctId: bigint,
    now: Date,
  ): Promise<ActiveSessionRecord | null> {
    const updated = await prisma.radAcct.updateMany(
      buildForceCloseSessionQuery(radAcctId, now),
    );
    if (updated.count === 0) {
      return null;
    }
    return prisma.radAcct.findUnique(
      buildFindActiveSessionByIdQuery(radAcctId),
    );
  }
}
