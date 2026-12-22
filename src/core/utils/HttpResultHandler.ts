import { NextResponse } from "next/server";
import type { BaseApiResponseDTO } from "@/core/base/BaseApiResponseDTO";
import type { PaginationMeta } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";

export interface HttpResponseOptions {
  readonly message?: string;
  readonly statusCode?: number;
  readonly meta?: PaginationMeta;
}

export function toHttpResponse<T>(
  result: Result<T, AppError>,
  options: HttpResponseOptions = {},
): NextResponse<BaseApiResponseDTO<T>> {
  if (result.isOk) {
    const body: BaseApiResponseDTO<T> = {
      success: true,
      message: options.message ?? "Permintaan berhasil diproses",
      data: result.value,
      ...(options.meta ? { meta: options.meta } : {}),
    };
    return NextResponse.json(body, { status: options.statusCode ?? 200 });
  }

  const body: BaseApiResponseDTO<T> = {
    success: false,
    error: {
      code: result.error.code,
      message: result.error.message,
      ...(result.error.details ? { details: result.error.details } : {}),
    },
  };

  return NextResponse.json(body, { status: result.error.statusCode });
}
