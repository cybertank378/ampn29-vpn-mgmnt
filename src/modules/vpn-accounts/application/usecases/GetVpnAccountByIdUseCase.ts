import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import { type AppError, NotFoundError } from "@/core/errors/AppError";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";

export class GetVpnAccountByIdUseCase extends BaseUseCase<
  bigint,
  VpnAccountResponseDTO
> {
  private readonly repository: VpnAccountRepositoryInterface;

  constructor(repository: VpnAccountRepositoryInterface) {
    super();
    this.repository = repository;
  }

  public async execute(
    id: bigint,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    const record = await this.repository.findById(id);
    if (!record) {
      return err(new NotFoundError("Akun VPN siswa tidak ditemukan"));
    }
    return ok(toVpnAccountResponseDTO(record));
  }
}
