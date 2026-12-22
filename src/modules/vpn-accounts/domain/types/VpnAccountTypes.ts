export interface VpnAccountFilter {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly groupName?: string;
  readonly isActive?: boolean;
  readonly includeDeleted?: boolean;
}

export interface VpnAccountIncludeOptions {
  readonly withGroup?: boolean;
}

export interface VpnAccountSummaryDTO {
  readonly total: number;
  readonly active: number;
  readonly inactive: number;
  readonly scheduled: number;
  readonly deleted: number;
}
