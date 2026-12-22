import type { NextResponse } from "next/server";
import type { BaseApiResponseDTO } from "@/core/base/BaseApiResponseDTO";
import type { PaginationMeta } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { toHttpResponse } from "@/core/utils/HttpResultHandler";

export abstract class BaseController {
  protected respond<T>(
    result: Result<T, AppError>,
    options?: {
      readonly message?: string;
      readonly statusCode?: number;
      readonly meta?: PaginationMeta;
    },
  ): NextResponse<BaseApiResponseDTO<T>> {
    return toHttpResponse(result, options);
  }
}
