import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
  OptimisticLockError,
} from "@/core/errors/AppError";
import { toNtPasswordHash } from "@/libs/ntHash";
import type {
  UpdateVpnAccountPersistenceDTO,
  UpdateVpnAccountRequestDTO,
  VpnAccountResponseDTO,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountEntity } from "@/modules/vpn-accounts/domain/entities/VpnAccountEntity";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";
import { assertVersionMatch } from "@/modules/vpn-accounts/domain/policies/VpnAccountPolicy";

export interface UpdateVpnAccountCommand {
  readonly id: bigint;
  readonly dto: UpdateVpnAccountRequestDTO;
}

export class UpdateVpnAccountUseCase extends BaseUseCase<
  UpdateVpnAccountCommand,
  VpnAccountResponseDTO
> {
  private readonly repository: VpnAccountRepositoryInterface;

  constructor(repository: VpnAccountRepositoryInterface) {
    super();
    this.repository = repository;
  }

  public async execute(
    command: UpdateVpnAccountCommand,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    const current = await this.repository.findById(command.id);
    if (!current || current.deletedAt !== null) {
      return err(new NotFoundError("Akun VPN siswa tidak ditemukan"));
    }

    const versionCheck = assertVersionMatch(
      command.dto.version,
      current.version,
    );
    if (versionCheck.isErr) {
      return err(versionCheck.error);
    }

    const nextFullName = command.dto.fullName?.trim() ?? current.fullName;
    const nextMaxSessions = command.dto.maxSessions ?? current.maxSessions;
    const nextStartAt =
      command.dto.examStartAt === undefined
        ? current.examStartAt
        : command.dto.examStartAt;
    const nextEndAt =
      command.dto.examEndAt === undefined
        ? current.examEndAt
        : command.dto.examEndAt;

    const invariant = VpnAccountEntity.validateInvariants({
      fullName: nextFullName,
      maxSessions: nextMaxSessions,
      examStartAt: nextStartAt,
      examEndAt: nextEndAt,
    });
    if (invariant.isErr) {
      return err(invariant.error);
    }

    let nextNtPassword: string | undefined;
    if (command.dto.plainPassword !== undefined) {
      try {
        nextNtPassword = toNtPasswordHash(command.dto.plainPassword);
      } catch {
        return err(new DomainError("Password VPN tidak boleh kosong"));
      }
    }

    const patch: UpdateVpnAccountPersistenceDTO = {
      ...(command.dto.fullName !== undefined ? { fullName: nextFullName } : {}),
      ...(nextNtPassword !== undefined ? { ntPassword: nextNtPassword } : {}),
      ...(command.dto.groupName !== undefined
        ? { groupName: command.dto.groupName.trim().toLowerCase() }
        : {}),
      ...(command.dto.groupId !== undefined
        ? { groupId: command.dto.groupId }
        : {}),
      ...(command.dto.isActive !== undefined
        ? { isActive: command.dto.isActive }
        : {}),
      ...(command.dto.maxSessions !== undefined
        ? { maxSessions: nextMaxSessions }
        : {}),
      ...(command.dto.examStartAt !== undefined
        ? { examStartAt: nextStartAt }
        : {}),
      ...(command.dto.examEndAt !== undefined ? { examEndAt: nextEndAt } : {}),
    };

    const updated = await this.repository.updateWithVersion(
      command.id,
      command.dto.version,
      patch,
    );
    if (!updated) {
      return err(
        new OptimisticLockError(
          "Konflik versi saat menyimpan. Muat ulang data terbaru dan coba lagi.",
        ),
      );
    }

    return ok(toVpnAccountResponseDTO(updated));
  }
}
