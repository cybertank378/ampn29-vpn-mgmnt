import { BaseEntity } from "@/core/base/BaseEntity";
import { err, ok, type Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/AppError";
import type {
  CreateVpnGroupDTO,
  VpnGroupRecord,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";

const GROUP_NAME_PATTERN = /^[a-z0-9_-]{2,64}$/;

export class VpnGroupEntity extends BaseEntity<VpnGroupRecord, number> {
  private constructor(record: VpnGroupRecord) {
    super(record.id, record);
  }

  public static fromRecord(record: VpnGroupRecord): VpnGroupEntity {
    return new VpnGroupEntity(record);
  }

  public static validateCreate(
    input: CreateVpnGroupDTO,
  ): Result<CreateVpnGroupDTO, DomainError> {
    const name = input.name.trim().toLowerCase();
    if (!GROUP_NAME_PATTERN.test(name)) {
      return err(
        new DomainError(
          "Nama grup VPN harus 2–64 karakter (huruf kecil, angka, underscore, strip)",
        ),
      );
    }

    if (
      !Number.isInteger(input.defaultMaxSessions) ||
      input.defaultMaxSessions < 1 ||
      input.defaultMaxSessions > 5
    ) {
      return err(
        new DomainError("Batas sesi default (defaultMaxSessions) harus 1–5"),
      );
    }

    return ok({
      name,
      description: input.description?.trim() || null,
      defaultMaxSessions: input.defaultMaxSessions,
    });
  }
}
