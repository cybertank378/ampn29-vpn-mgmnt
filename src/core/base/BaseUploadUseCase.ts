import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/AppError";

export interface UploadPayload {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly buffer: Buffer;
}

export abstract class BaseUploadUseCase<TOutput> {
  protected abstract readonly allowedMimeTypes: readonly string[];
  protected abstract readonly maxSizeBytes: number;

  protected validateUpload(
    payload: UploadPayload,
  ): Result<UploadPayload, AppError> {
    if (!this.allowedMimeTypes.includes(payload.mimeType)) {
      return {
        isOk: false,
        isErr: true,
        error: new ValidationError("Tipe file tidak diizinkan"),
        map: () => {
          throw new ValidationError("Tipe file tidak diizinkan");
        },
        unwrapOr: (fallback) => fallback,
      };
    }

    if (payload.sizeBytes <= 0 || payload.sizeBytes > this.maxSizeBytes) {
      return {
        isOk: false,
        isErr: true,
        error: new ValidationError("Ukuran file melebihi batas yang diizinkan"),
        map: () => {
          throw new ValidationError(
            "Ukuran file melebihi batas yang diizinkan",
          );
        },
        unwrapOr: (fallback) => fallback,
      };
    }

    return {
      isOk: true,
      isErr: false,
      value: payload,
      map: (fn) => ({
        isOk: true,
        isErr: false,
        value: fn(payload),
        map: () => {
          throw new Error("Unsupported nested map");
        },
        unwrapOr: () => fn(payload),
      }),
      unwrapOr: () => payload,
    };
  }

  public abstract execute(
    payload: UploadPayload,
  ): Promise<Result<TOutput, AppError>>;
}
