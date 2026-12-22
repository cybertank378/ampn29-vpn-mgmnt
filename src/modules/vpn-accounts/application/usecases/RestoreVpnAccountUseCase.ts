import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
} from "@/core/errors/AppError";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";

export class RestoreVpnAccountUseCase extends BaseUseCase<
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
    const current = await this.repository.findById(id);
    if (!current) {
      return err(new NotFoundError("Akun VPN siswa tidak ditemukan"));
    }
    if (current.deletedAt === null) {
      return err(new DomainError("Akun VPN siswa tidak dalam status terhapus"));
    }

    const restored = await this.repository.restore(id);
    return ok(toVpnAccountResponseDTO(restored));
  }
}
