import {
  type ActiveSessionRecord,
  type ActiveSessionResponseDTO,
  type ActiveSessionSummaryDTO,
  VPN_POOL_CAPACITY,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";

export function toActiveSessionResponseDTO(
  record: ActiveSessionRecord,
  now: Date = new Date(),
): ActiveSessionResponseDTO {
  const computedDuration =
    record.acctSessionTime !== null
      ? Number(record.acctSessionTime)
      : record.acctStartTime
        ? Math.max(
            0,
            Math.floor(
              ((record.acctStopTime ?? now).getTime() -
                record.acctStartTime.getTime()) /
                1000,
            ),
          )
        : 0;

  return {
    id: record.radAcctId.toString(),
    sessionId: record.acctSessionId,
    username: record.username ?? "-",
    nasIpAddress: record.nasIpAddress,
    clientIp: record.framedIpAddress,
    callingStationId: record.callingStationId,
    startedAt: record.acctStartTime ? record.acctStartTime.toISOString() : null,
    updatedAt: record.acctUpdateTime
      ? record.acctUpdateTime.toISOString()
      : null,
    stoppedAt: record.acctStopTime ? record.acctStopTime.toISOString() : null,
    durationSeconds: computedDuration,
    inputBytes: (record.acctInputOctets ?? BigInt(0)).toString(),
    outputBytes: (record.acctOutputOctets ?? BigInt(0)).toString(),
    terminateCause: record.acctTerminateCause,
    isActive: record.acctStopTime === null,
  };
}

export function buildActiveSessionSummary(
  activeCount: number,
  poolCapacity: number = VPN_POOL_CAPACITY,
): ActiveSessionSummaryDTO {
  const safeCapacity = poolCapacity > 0 ? poolCapacity : VPN_POOL_CAPACITY;
  const utilizationPercent = Number(
    Math.min(100, (activeCount / safeCapacity) * 100).toFixed(2),
  );
  return {
    activeCount,
    poolCapacity: safeCapacity,
    utilizationPercent,
  };
}
