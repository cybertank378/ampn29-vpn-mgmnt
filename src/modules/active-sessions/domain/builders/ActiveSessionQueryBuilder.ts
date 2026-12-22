import type { ActiveSessionFilter } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";

const ACTIVE_SESSION_SELECT = {
  radAcctId: true,
  acctSessionId: true,
  username: true,
  nasIpAddress: true,
  framedIpAddress: true,
  callingStationId: true,
  acctStartTime: true,
  acctUpdateTime: true,
  acctStopTime: true,
  acctSessionTime: true,
  acctInputOctets: true,
  acctOutputOctets: true,
  acctTerminateCause: true,
} as const;

export function buildActiveSessionWhereClause(filter: ActiveSessionFilter) {
  const activeOnly = filter.activeOnly ?? true;
  return {
    ...(activeOnly ? { acctStopTime: null } : {}),
    ...(filter.search
      ? {
          username: {
            contains: filter.search.trim(),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(filter.clientIp ? { framedIpAddress: filter.clientIp.trim() } : {}),
  };
}

export function buildListActiveSessionsQuery(filter: ActiveSessionFilter) {
  const skip = (filter.page - 1) * filter.limit;
  return {
    where: buildActiveSessionWhereClause(filter),
    select: ACTIVE_SESSION_SELECT,
    skip,
    take: filter.limit,
    orderBy: [
      { acctStartTime: "desc" as const },
      { radAcctId: "desc" as const },
    ],
  };
}

export function buildFindActiveSessionByIdQuery(radAcctId: bigint) {
  return {
    where: { radAcctId },
    select: ACTIVE_SESSION_SELECT,
  };
}

export function buildForceCloseSessionQuery(radAcctId: bigint, now: Date) {
  return {
    where: { radAcctId, acctStopTime: null },
    data: {
      acctStopTime: now,
      acctUpdateTime: now,
      acctTerminateCause: "Admin-Reset",
    },
  };
}
