import { BaseUseCase } from "@/core/base/BaseUseCase";
import { err, ok, type Result } from "@/core/base/Result";
import { type AppError, DomainError } from "@/core/errors/AppError";
import { toNtPasswordHash } from "@/libs/ntHash";
import type {
  CreateVpnAccountRequestDTO,
  VpnAccountResponseDTO,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountEntity } from "@/modules/vpn-accounts/domain/entities/VpnAccountEntity";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { toVpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/mappers/VpnAccountMapper";
import { VpnAccountCode } from "@/modules/vpn-accounts/domain/value-objects/VpnAccountCode";

export class CreateVpnAccountUseCase extends BaseUseCase<
  CreateVpnAccountRequestDTO,
  VpnAccountResponseDTO
> {
  private readonly repository: VpnAccountRepositoryInterface;

  constructor(repository: VpnAccountRepositoryInterface) {
    super();
    this.repository = repository;
  }

  public async execute(
    input: CreateVpnAccountRequestDTO,
  ): Promise<Result<VpnAccountResponseDTO, AppError>> {
    const nisResult = VpnAccountCode.create(input.username);
    if (nisResult.isErr) {
      return err(nisResult.error);
    }
    const username = nisResult.value.value;
    const maxSessions = input.maxSessions ?? 1;
    const examStartAt = input.examStartAt ?? null;
    const examEndAt = input.examEndAt ?? null;

    const invariant = VpnAccountEntity.validateInvariants({
      fullName: input.fullName,
      maxSessions,
      examStartAt,
      examEndAt,
    });
    if (invariant.isErr) {
      return err(invariant.error);
    }

    const existing = await this.repository.findByUsername(username);
    if (existing) {
      return err(new DomainError(`NIS '${username}' sudah memiliki akun VPN`));
    }

    let ntPassword: string;
    try {
      ntPassword = toNtPasswordHash(input.plainPassword);
    } catch {
      return err(new DomainError("Password VPN tidak boleh kosong"));
    }

    const created = await this.repository.create({
      username,
      fullName: input.fullName.trim(),
      ntPassword,
      groupName: input.groupName.trim().toLowerCase(),
      groupId: input.groupId ?? null,
      isActive: input.isActive ?? true,
      maxSessions,
      examStartAt,
      examEndAt,
    });

    return ok(toVpnAccountResponseDTO(created));
  }
}
