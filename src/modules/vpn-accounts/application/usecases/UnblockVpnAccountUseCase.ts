import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
} from "@/core/errors/AppError";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";

export interface UnblockVpnAccountInput {
  readonly id: bigint;
  readonly now?: Date;
}

export interface UnblockVpnAccountOutput {
  readonly account: VpnAccountResponseDTO;
  readonly previousBlockReason: string | null;
  readonly previousViolationCount: number;
}

export class UnblockVpnAccountUseCase {
  private readonly repository: VpnAccountRepositoryInterface;

  constructor(repository: VpnAccountRepositoryInterface) {
    this.repository = repository;
  }

  public async execute(
    input: UnblockVpnAccountInput,
  ): Promise<Result<UnblockVpnAccountOutput, AppError>> {
    const existing = await this.repository.findById(input.id);
    if (!existing) {
      return err(new NotFoundError("Akun VPN siswa tidak ditemukan"));
    }

    if (existing.deletedAt !== null) {
      return err(
        new DomainError(
          "Akun VPN yang sudah diarsipkan tidak dapat dibuka blokirnya. Pulihkan akun terlebih dahulu.",
        ),
      );
    }

    if (!this.repository.unblock) {
      return err(
        new DomainError("Operasi buka blokir belum tersedia pada repository"),
      );
    }

    const updated = await this.repository.unblock(
      input.id,
      input.now ?? new Date(),
    );

    return ok({
      account: toVpnAccountResponseDTO(updated),
      previousBlockReason: existing.blockReason,
      previousViolationCount: existing.violationCount,
    });
  }
}
