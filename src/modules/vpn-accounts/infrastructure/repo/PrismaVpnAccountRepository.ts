import { prisma } from "@/libs/prisma";
import {
  buildFindVpnAccountByIdQuery,
  buildFindVpnAccountByUsernameQuery,
  buildListVpnAccountsQuery,
  buildVpnAccountSelect,
  buildVpnAccountWhereClause,
} from "@/modules/vpn-accounts/domain/builders/VpnAccountQueryBuilder";
import type {
  CreateVpnAccountPersistenceDTO,
  UpdateVpnAccountPersistenceDTO,
  VpnAccountRecord,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import type {
  VpnAccountFilter,
  VpnAccountSummaryDTO,
} from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";

export class PrismaVpnAccountRepository
  implements VpnAccountRepositoryInterface
{
  public async findPaginated(filter: VpnAccountFilter): Promise<{
    readonly items: readonly VpnAccountRecord[];
    readonly total: number;
  }> {
    const where = buildVpnAccountWhereClause(filter);
    const [items, total] = await Promise.all([
      prisma.vpnAccount.findMany(buildListVpnAccountsQuery(filter)),
      prisma.vpnAccount.count({ where }),
    ]);
    return { items, total };
  }

  public async findById(id: bigint): Promise<VpnAccountRecord | null> {
    return prisma.vpnAccount.findUnique(buildFindVpnAccountByIdQuery(id));
  }

  public async findByUsername(
    username: string,
  ): Promise<VpnAccountRecord | null> {
    return prisma.vpnAccount.findUnique(
      buildFindVpnAccountByUsernameQuery(username),
    );
  }

  public async create(
    data: CreateVpnAccountPersistenceDTO,
  ): Promise<VpnAccountRecord> {
    return prisma.vpnAccount.create({
      data,
      select: buildVpnAccountSelect(),
    });
  }

  public async updateWithVersion(
    id: bigint,
    expectedVersion: number,
    data: UpdateVpnAccountPersistenceDTO,
  ): Promise<VpnAccountRecord | null> {
    const result = await prisma.vpnAccount.updateMany({
      where: {
        id,
        version: expectedVersion,
        deletedAt: null,
      },
      data: {
        ...data,
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      return null;
    }

    return prisma.vpnAccount.findUnique(buildFindVpnAccountByIdQuery(id));
  }

  public async softDelete(id: bigint, now: Date): Promise<VpnAccountRecord> {
    return prisma.vpnAccount.update({
      where: { id },
      data: {
        deletedAt: now,
        isActive: false,
        version: { increment: 1 },
      },
      select: buildVpnAccountSelect(),
    });
  }

  public async restore(id: bigint): Promise<VpnAccountRecord> {
    return prisma.vpnAccount.update({
      where: { id },
      data: {
        deletedAt: null,
        isActive: false,
        version: { increment: 1 },
      },
      select: buildVpnAccountSelect(),
    });
  }

  public async unblock(id: bigint, now: Date): Promise<VpnAccountRecord> {
    return prisma.vpnAccount.update({
      where: { id },
      data: {
        isAutoBlocked: false,
        blockReason: null,
        blockedAt: null,
        violationCount: 0,
        lastUnblockedAt: now,
        isActive: true,
        version: { increment: 1 },
      },
      select: buildVpnAccountSelect(),
    });
  }

  public async bulkUpdateSchedule(
    ids: readonly bigint[],
    data: {
      readonly examStartAt?: Date | null;
      readonly examEndAt?: Date | null;
      readonly isActive?: boolean;
    },
  ): Promise<number> {
    const result = await prisma.vpnAccount.updateMany({
      where: {
        id: { in: [...ids] },
        deletedAt: null,
      },
      data: {
        ...(data.examStartAt !== undefined
          ? { examStartAt: data.examStartAt }
          : {}),
        ...(data.examEndAt !== undefined ? { examEndAt: data.examEndAt } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        version: { increment: 1 },
      },
    });
    return result.count;
  }

  public async getSummary(now: Date): Promise<VpnAccountSummaryDTO> {
    const [total, active, inactive, scheduled, deleted] = await Promise.all([
      prisma.vpnAccount.count({ where: { deletedAt: null } }),
      prisma.vpnAccount.count({ where: { deletedAt: null, isActive: true } }),
      prisma.vpnAccount.count({ where: { deletedAt: null, isActive: false } }),
      prisma.vpnAccount.count({
        where: {
          deletedAt: null,
          isActive: true,
          examStartAt: { gt: now },
        },
      }),
      prisma.vpnAccount.count({ where: { deletedAt: { not: null } } }),
    ]);

    return { total, active, inactive, scheduled, deleted };
  }
}
