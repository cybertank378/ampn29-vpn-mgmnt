import { BaseEntity } from "@/core/base/BaseEntity";
import { err, ok, type Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/AppError";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";

export class VpnAccountEntity extends BaseEntity<VpnAccountRecord, bigint> {
  private constructor(record: VpnAccountRecord) {
    super(record.id, record);
  }

  public static fromRecord(record: VpnAccountRecord): VpnAccountEntity {
    return new VpnAccountEntity(record);
  }

  public static validateInvariants(input: {
    readonly fullName: string;
    readonly maxSessions: number;
    readonly examStartAt: Date | null;
    readonly examEndAt: Date | null;
  }): Result<true, DomainError> {
    if (
      input.fullName.trim().length < 2 ||
      input.fullName.trim().length > 120
    ) {
      return err(new DomainError("Nama siswa harus antara 2–120 karakter"));
    }

    if (
      !Number.isInteger(input.maxSessions) ||
      input.maxSessions < 1 ||
      input.maxSessions > 5
    ) {
      return err(new DomainError("Batas sesi (maxSessions) harus antara 1–5"));
    }

    if (
      input.examStartAt &&
      input.examEndAt &&
      input.examEndAt <= input.examStartAt
    ) {
      return err(
        new DomainError(
          "Waktu selesai akses (examEndAt) harus lebih besar dari waktu mulai",
        ),
      );
    }

    return ok(true);
  }
}
