import { BaseUseCase } from "@/core/base/BaseUseCase";
import {
  buildPaginationMeta,
  type PaginatedResult,
} from "@/core/base/PaginationDTO";
import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";
import type { VpnAccountFilter } from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";

export class PaginateVpnAccountsUseCase extends BaseUseCase<
  VpnAccountFilter,
  PaginatedResult<VpnAccountResponseDTO>
> {
  private readonly repository: VpnAccountRepositoryInterface;

  constructor(repository: VpnAccountRepositoryInterface) {
    super();
    this.repository = repository;
  }

  public async execute(
    filter: VpnAccountFilter,
  ): Promise<Result<PaginatedResult<VpnAccountResponseDTO>, AppError>> {
    const { items, total } = await this.repository.findPaginated(filter);
    return ok({
      items: items.map(toVpnAccountResponseDTO),
      meta: buildPaginationMeta(filter.page, filter.limit, total),
    });
  }
}
