import { timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { createDetectReconnectAnomalyUseCase } from "@/app/api/active-sessions/_factory";
import { err } from "@/core/base/Result";
import { ApiError, UnauthorizedError } from "@/core/errors/AppError";
import { toHttpResponse } from "@/core/utils/HttpResultHandler";
import { getIpAddress } from "@/libs/network/getIpAddress";

const CRON_SECRET_HEADER = "x-internal-cron-secret";

function isValidCronSecret(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const expectedSecret = process.env.ANOMALY_CRON_SECRET?.trim() ?? "";
  if (expectedSecret.length === 0) {
    return toHttpResponse(
      err(
        new ApiError(
          "INTERNAL_ERROR",
          "ANOMALY_CRON_SECRET belum dikonfigurasi pada server",
          503,
        ),
      ),
    );
  }

  const providedSecret = request.headers.get(CRON_SECRET_HEADER)?.trim() ?? "";
  if (
    providedSecret.length === 0 ||
    !isValidCronSecret(providedSecret, expectedSecret)
  ) {
    return toHttpResponse(
      err(new UnauthorizedError("Header secret internal tidak valid")),
    );
  }

  const useCase = createDetectReconnectAnomalyUseCase();
  const result = await useCase.execute({
    ipAddress: getIpAddress(request.headers),
  });

  return toHttpResponse(result, {
    message: "Evaluasi anomali disconnect-reconnect selesai",
  });
}
