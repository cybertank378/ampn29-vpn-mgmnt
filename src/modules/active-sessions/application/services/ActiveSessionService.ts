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
import type {
  ActiveSessionRepositoryInterface,
  ReconnectAnomalyRepositoryInterface,
} from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";
import {
  buildActiveSessionSummary,
  toActiveSessionResponseDTO,
} from "@/modules/active-sessions/domain/mappers/ActiveSessionMapper";

export class ActiveSessionService {
  private readonly repository: ActiveSessionRepositoryInterface;
  private readonly anomalyRepository?: Pick<
    ReconnectAnomalyRepositoryInterface,
    "findAccountsByUsernames"
  >;

  constructor(
    repository: ActiveSessionRepositoryInterface,
    anomalyRepository?: Pick<
      ReconnectAnomalyRepositoryInterface,
      "findAccountsByUsernames"
    >,
  ) {
    this.repository = repository;
    this.anomalyRepository = anomalyRepository;
  }

  public async paginate(
    filter: ActiveSessionFilter,
  ): Promise<Result<PaginatedResult<ActiveSessionResponseDTO>, AppError>> {
    const { items, total } = await this.repository.findPaginated(filter);
    const mapped = items.map((item) => toActiveSessionResponseDTO(item));

    if (!this.anomalyRepository || mapped.length === 0) {
      return ok({
        items: mapped,
        meta: buildPaginationMeta(filter.page, filter.limit, total),
      });
    }

    const usernames = [
      ...new Set(
        mapped
          .map((item) => item.username)
          .filter((name) => name.length > 0 && name !== "-"),
      ),
    ];
    const accounts =
      usernames.length > 0
        ? await this.anomalyRepository.findAccountsByUsernames(usernames)
        : [];
    const accountByUsername = new Map(
      accounts.map((account) => [account.username, account]),
    );

    const enriched: readonly ActiveSessionResponseDTO[] = mapped.map((item) => {
      const account = accountByUsername.get(item.username);
      if (!account) {
        return item;
      }
      return {
        ...item,
        vpnAccountId: account.id.toString(),
        isAutoBlocked: account.isAutoBlocked,
        violationCount: account.violationCount,
        blockReason: account.isAutoBlocked
          ? (account.blockReason ??
            `Terblokir otomatis (${account.violationCount}x anomali disconnect > 5 menit)`)
          : null,
      };
    });

    return ok({
      items: enriched,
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
