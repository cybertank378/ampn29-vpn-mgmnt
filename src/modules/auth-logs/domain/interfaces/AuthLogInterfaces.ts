import type {
  AuthLogFilter,
  AuthLogRecord,
  AuthLogSummaryDTO,
} from "@/modules/auth-logs/domain/dto/AuthLogDTO";

export interface AuthLogRepositoryInterface {
  findPaginated(filter: AuthLogFilter): Promise<{
    readonly items: readonly AuthLogRecord[];
    readonly total: number;
  }>;
  getSummary(filter: {
    readonly search?: string;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
  }): Promise<AuthLogSummaryDTO>;
}
