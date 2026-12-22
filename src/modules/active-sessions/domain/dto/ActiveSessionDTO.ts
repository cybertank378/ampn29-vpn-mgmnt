export const VPN_POOL_CAPACITY = 1022;

export interface ActiveSessionRecord {
  readonly radAcctId: bigint;
  readonly acctSessionId: string;
  readonly username: string | null;
  readonly nasIpAddress: string;
  readonly framedIpAddress: string | null;
  readonly callingStationId: string | null;
  readonly acctStartTime: Date | null;
  readonly acctUpdateTime: Date | null;
  readonly acctStopTime: Date | null;
  readonly acctSessionTime: bigint | null;
  readonly acctInputOctets: bigint | null;
  readonly acctOutputOctets: bigint | null;
  readonly acctTerminateCause: string | null;
}

export interface ActiveSessionResponseDTO {
  readonly id: string;
  readonly sessionId: string;
  readonly username: string;
  readonly nasIpAddress: string;
  readonly clientIp: string | null;
  readonly callingStationId: string | null;
  readonly startedAt: string | null;
  readonly updatedAt: string | null;
  readonly stoppedAt: string | null;
  readonly durationSeconds: number;
  readonly inputBytes: string;
  readonly outputBytes: string;
  readonly terminateCause: string | null;
  readonly isActive: boolean;
}

export interface ActiveSessionFilter {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly clientIp?: string;
  readonly activeOnly?: boolean;
}

export interface ActiveSessionSummaryDTO {
  readonly activeCount: number;
  readonly poolCapacity: number;
  readonly utilizationPercent: number;
}
