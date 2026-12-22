import {
  buildPaginationMeta,
  type PaginatedResult,
} from "@/core/base/PaginationDTO";
import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
} from "@/core/errors/AppError";
import type {
  ActiveSessionFilter,
  ActiveSessionResponseDTO,
  ActiveSessionSummaryDTO,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type { ActiveSessionRepositoryInterface } from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";
import {
  buildActiveSessionSummary,
  toActiveSessionResponseDTO,
} from "@/modules/active-sessions/domain/mappers/ActiveSessionMapper";

export class ActiveSessionService {
  private readonly repository: ActiveSessionRepositoryInterface;

  constructor(repository: ActiveSessionRepositoryInterface) {
    this.repository = repository;
  }

  public async paginate(
    filter: ActiveSessionFilter,
  ): Promise<Result<PaginatedResult<ActiveSessionResponseDTO>, AppError>> {
    const { items, total } = await this.repository.findPaginated(filter);
    return ok({
      items: items.map((item) => toActiveSessionResponseDTO(item)),
      meta: buildPaginationMeta(filter.page, filter.limit, total),
    });
  }

  public async getSummary(): Promise<
    Result<ActiveSessionSummaryDTO, AppError>
  > {
    const activeCount = await this.repository.countActive();
    return ok(buildActiveSessionSummary(activeCount));
  }

  public async forceClose(
    radAcctId: bigint,
  ): Promise<Result<ActiveSessionResponseDTO, AppError>> {
    const existing = await this.repository.findById(radAcctId);
    if (!existing) {
      return err(new NotFoundError("Sesi VPN tidak ditemukan"));
    }

    if (existing.acctStopTime !== null) {
      return err(new DomainError("Sesi VPN sudah dalam keadaan tertutup"));
    }

    const closed = await this.repository.forceClose(radAcctId, new Date());
    if (!closed) {
      return err(new DomainError("Sesi VPN sudah ditutup oleh proses lain"));
    }

    return ok(toActiveSessionResponseDTO(closed));
  }
}
