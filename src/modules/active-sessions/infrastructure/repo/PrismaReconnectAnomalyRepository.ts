import { prisma } from "@/libs/prisma";
import type {
  AnomalySessionWindowRecord,
  AnomalyVpnAccountRecord,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type {
  ReconnectAnomalyRepositoryInterface,
  ReconnectAnomalyUpdateInput,
} from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";

export class PrismaReconnectAnomalyRepository
  implements ReconnectAnomalyRepositoryInterface
{
  public async findSessionsSince(
    dayStart: Date,
  ): Promise<readonly AnomalySessionWindowRecord[]> {
    return prisma.radAcct.findMany({
      where: {
        acctStartTime: { gte: dayStart },
        username: { not: null },
      },
      select: {
        username: true,
        acctStartTime: true,
        acctStopTime: true,
      },
      orderBy: [{ username: "asc" }, { acctStartTime: "asc" }],
    });
  }

  public async findAccountsByUsernames(
    usernames: readonly string[],
  ): Promise<readonly AnomalyVpnAccountRecord[]> {
    if (usernames.length === 0) {
      return [];
    }

    return prisma.vpnAccount.findMany({
      where: {
        username: { in: [...usernames] },
        deletedAt: null,
      },
      select: {
        id: true,
        username: true,
        isActive: true,
        isAutoBlocked: true,
        blockReason: true,
        violationCount: true,
        lastUnblockedAt: true,
        deletedAt: true,
      },
    });
  }

  public async applyViolationUpdate(
    input: ReconnectAnomalyUpdateInput,
  ): Promise<void> {
    await prisma.vpnAccount.update({
      where: { id: input.id },
      data: {
        violationCount: input.violationCount,
        isAutoBlocked: input.isAutoBlocked,
        blockReason: input.blockReason,
        blockedAt: input.blockedAt,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        version: { increment: 1 },
      },
    });
  }
}
