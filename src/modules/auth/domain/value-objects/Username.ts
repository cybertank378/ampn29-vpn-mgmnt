import { BaseValueObject } from "@/core/base/BaseValueObject";
import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,64}$/;

interface UsernameProps {
  readonly value: string;
}

/**
 * Value Object username login admin/proktor/pengawas (huruf kecil, angka, titik, underscore, strip).
 */
export class Username extends BaseValueObject<UsernameProps> {
  private constructor(value: string) {
    super({ value });
  }

  public get value(): string {
    return this.props.value;
  }

  public static create(rawUsername: string): Result<Username, ValidationError> {
    const normalized = rawUsername.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) {
      return err(
        new ValidationError(
          "Username harus 3-64 karakter (huruf, angka, titik, underscore, atau strip)",
        ),
      );
    }
    return ok(new Username(normalized));
  }
}
