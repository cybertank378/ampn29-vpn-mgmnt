import {
  buildPaginationMeta,
  type PaginatedResult,
} from "@/core/base/PaginationDTO";
import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  AuthLogFilter,
  AuthLogResponseDTO,
  AuthLogSummaryDTO,
} from "@/modules/auth-logs/domain/dto/AuthLogDTO";
import type { AuthLogRepositoryInterface } from "@/modules/auth-logs/domain/interfaces/AuthLogInterfaces";
import { toAuthLogResponseDTO } from "@/modules/auth-logs/domain/mappers/AuthLogMapper";

export class AuthLogService {
  private readonly repository: AuthLogRepositoryInterface;

  constructor(repository: AuthLogRepositoryInterface) {
    this.repository = repository;
  }

  public async paginate(
    filter: AuthLogFilter,
  ): Promise<Result<PaginatedResult<AuthLogResponseDTO>, AppError>> {
    const { items, total } = await this.repository.findPaginated(filter);
    return ok({
      items: items.map(toAuthLogResponseDTO),
      meta: buildPaginationMeta(filter.page, filter.limit, total),
    });
  }

  public async getSummary(filter: {
    readonly search?: string;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
  }): Promise<Result<AuthLogSummaryDTO, AppError>> {
    const summary = await this.repository.getSummary(filter);
    return ok(summary);
  }
}
