import { BaseValueObject } from "@/core/base/BaseValueObject";
import { err, ok, type Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/AppError";

const NIS_PATTERN = /^\d{4,20}$/;

interface VpnAccountCodeProps {
  readonly value: string;
}

/**
 * Value Object untuk username VPN siswa (wajib berupa NIS numerik 4–20 digit).
 */
export class VpnAccountCode extends BaseValueObject<VpnAccountCodeProps> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(rawNis: string): Result<VpnAccountCode, DomainError> {
    const normalized = rawNis.trim();
    if (!NIS_PATTERN.test(normalized)) {
      return err(
        new DomainError("NIS siswa harus berupa 4–20 digit angka tanpa spasi"),
      );
    }
    return ok(new VpnAccountCode(normalized));
  }
}
