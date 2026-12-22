export interface AuthLogRecord {
  readonly id: bigint;
  readonly username: string;
  readonly reply: string | null;
  readonly calledStationId: string | null;
  readonly callingStationId: string | null;
  readonly authDate: Date;
}

export interface AuthLogResponseDTO {
  readonly id: string;
  readonly username: string;
  readonly reply: string;
  readonly isAccepted: boolean;
  readonly calledStationId: string | null;
  readonly callingStationId: string | null;
  readonly authDate: string;
}

export interface AuthLogFilter {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly reply?: "Access-Accept" | "Access-Reject";
  readonly dateFrom?: Date;
  readonly dateTo?: Date;
}

export interface AuthLogSummaryDTO {
  readonly total: number;
  readonly accepted: number;
  readonly rejected: number;
}
