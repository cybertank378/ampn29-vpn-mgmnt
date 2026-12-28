import type { VpnAccountFilter } from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";

const VPN_ACCOUNT_SELECT = {
  id: true,
  username: true,
  fullName: true,
  ntPassword: true,
  groupName: true,
  groupId: true,
  isActive: true,
  isAutoBlocked: true,
  blockReason: true,
  blockedAt: true,
  violationCount: true,
  lastUnblockedAt: true,
  maxSessions: true,
  examStartAt: true,
  examEndAt: true,
  version: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function buildVpnAccountWhereClause(filter: VpnAccountFilter) {
  return {
    ...(filter.includeDeleted ? {} : { deletedAt: null }),
    ...(filter.groupName ? { groupName: filter.groupName } : {}),
    ...(filter.isActive !== undefined ? { isActive: filter.isActive } : {}),
    ...(filter.search
      ? {
          OR: [
            {
              username: {
                contains: filter.search,
                mode: "insensitive" as const,
              },
            },
            {
              fullName: {
                contains: filter.search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };
}

export function buildListVpnAccountsQuery(filter: VpnAccountFilter) {
  const skip = (filter.page - 1) * filter.limit;
  return {
    where: buildVpnAccountWhereClause(filter),
    select: VPN_ACCOUNT_SELECT,
    skip,
    take: filter.limit,
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
  };
}

export function buildFindVpnAccountByIdQuery(id: bigint) {
  return {
    where: { id },
    select: VPN_ACCOUNT_SELECT,
  };
}

export function buildFindVpnAccountByUsernameQuery(username: string) {
  return {
    where: { username: username.trim() },
    select: VPN_ACCOUNT_SELECT,
  };
}

export function buildVpnAccountSelect() {
  return VPN_ACCOUNT_SELECT;
}
