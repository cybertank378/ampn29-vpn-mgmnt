import type { PaginationMeta } from "@/core/base/PaginationDTO";
import type { ErrorCode } from "@/core/errors/AppError";

export interface BaseApiSuccessDTO<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly meta?: PaginationMeta;
}

export interface BaseApiErrorDTO {
  readonly success: false;
  readonly error: {
    readonly code: ErrorCode;
    readonly message: string;
    readonly details?: Record<string, unknown>;
  };
}

export type BaseApiResponseDTO<T> = BaseApiSuccessDTO<T> | BaseApiErrorDTO;
