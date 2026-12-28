import type { PaginatedResult } from "@/core/base/PaginationDTO";
import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { CreateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/CreateVpnAccountUseCase";
import type { DeleteVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/DeleteVpnAccountUseCase";
import type { GetVpnAccountByIdUseCase } from "@/modules/vpn-accounts/application/usecases/GetVpnAccountByIdUseCase";
import type { PaginateVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/PaginateVpnAccountsUseCase";
import type { RestoreVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/RestoreVpnAccountUseCase";
import type {
  UnblockVpnAccountOutput,
  UnblockVpnAccountUseCase,
} from "@/modules/vpn-accounts/application/usecases/UnblockVpnAccountUseCase";
import type { UpdateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UpdateVpnAccountUseCase";
import type {
  CreateVpnAccountRequestDTO,
  UpdateVpnAccountRequestDTO,
  VpnAccountResponseDTO,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import type {
  VpnAccountFilter,
  VpnAccountSummaryDTO,
} from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";

export class VpnAccountService {
  private readonly repository: VpnAccountRepositoryInterface;
  private readonly createUseCase: CreateVpnAccountUseCase;
  private readonly paginateUseCase: PaginateVpnAccountsUseCase;
  private readonly getByIdUseCase: GetVpnAccountByIdUseCase;
  private readonly updateUseCase: UpdateVpnAccountUseCase;
  private readonly deleteUseCase: DeleteVpnAccountUseCase;
  private readonly restoreUseCase: RestoreVpnAccountUseCase;
  private readonly unblockUseCase?: UnblockVpnAccountUseCase;

  constructor(deps: {
    readonly repository: VpnAccountRepositoryInterface;
    readonly createUseCase: CreateVpnAccountUseCase;
    readonly paginateUseCase: PaginateVpnAccountsUseCase;
    readonly getByIdUseCase: GetVpnAccountByIdUseCase;
    readonly updateUseCase: UpdateVpnAccountUseCase;
    readonly deleteUseCase: DeleteVpnAccountUseCase;
    readonly restoreUseCase: RestoreVpnAccountUseCase;
    readonly unblockUseCase?: UnblockVpnAccountUseCase;
  }) {
    this.repository = deps.repository;
    this.createUseCase = deps.createUseCase;
    this.paginateUseCase = deps.paginateUseCase;
    this.getByIdUseCase = deps.getByIdUseCase;
    this.updateUseCase = deps.updateUseCase;
    this.deleteUseCase = deps.deleteUseCase;
    this.restoreUseCase = deps.restoreUseCase;
    this.unblockUseCase = deps.unblockUseCase;
  }

  public create(
    dto: CreateVpnAccountRequestDTO,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    return this.createUseCase.execute(dto);
  }

  public paginate(
    filter: VpnAccountFilter,
  ): Promise<Result<PaginatedResult<VpnAccountResponseDTO>, AppError>> {
    return this.paginateUseCase.execute(filter);
  }

  public getById(id: bigint): Promise<Result<VpnAccountResponseDTO, AppError>> {
    return this.getByIdUseCase.execute(id);
  }

  public update(
    id: bigint,
    dto: UpdateVpnAccountRequestDTO,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    return this.updateUseCase.execute({ id, dto });
  }

  public softDelete(
    id: bigint,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    return this.deleteUseCase.execute(id);
  }

  public restore(id: bigint): Promise<Result<VpnAccountResponseDTO, AppError>> {
    return this.restoreUseCase.execute(id);
  }

  public unblock(
    id: bigint,
  ): Promise<Result<UnblockVpnAccountOutput, AppError>> {
    if (!this.unblockUseCase) {
      throw new Error("UnblockVpnAccountUseCase belum dikonfigurasi");
    }
    return this.unblockUseCase.execute({ id });
  }

  public async getSummary(): Promise<Result<VpnAccountSummaryDTO, AppError>> {
    const summary = await this.repository.getSummary(new Date());
    return ok(summary);
  }
}
