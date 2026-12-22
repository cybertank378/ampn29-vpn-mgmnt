import {
  buildPaginationMeta,
  type PaginatedResult,
} from "@/core/base/PaginationDTO";
import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  AuditLogFilter,
  AuditLogResponseDTO,
} from "@/modules/audit-logs/domain/dto/AuditLogDTO";
import type { AuditLogRepositoryInterface } from "@/modules/audit-logs/domain/interfaces/AuditLogInterfaces";
import { toAuditLogResponseDTO } from "@/modules/audit-logs/domain/mappers/AuditLogMapper";

export class AuditLogService {
  private readonly repository: AuditLogRepositoryInterface;

  constructor(repository: AuditLogRepositoryInterface) {
    this.repository = repository;
  }

  public async paginate(
    filter: AuditLogFilter,
  ): Promise<Result<PaginatedResult<AuditLogResponseDTO>, AppError>> {
    const { items, total } = await this.repository.findPaginated(filter);
    return ok({
      items: items.map(toAuditLogResponseDTO),
      meta: buildPaginationMeta(filter.page, filter.limit, total),
    });
  }
}
