import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok } from "@/core/base/Result";
import { handleZodError } from "@/core/errors/handleZodError";
import type { AuthLogService } from "@/modules/auth-logs/application/services/AuthLogService";
import {
  authLogsSummaryQuerySchema,
  listAuthLogsQuerySchema,
} from "@/modules/auth-logs/infrastructure/validators/authLog.validator";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

export class AuthLogController extends BaseController {
  private readonly service: AuthLogService;

  constructor(service: AuthLogService) {
    super();
    this.service = service;
  }

  public async list(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.AUTH_LOGS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = listAuthLogsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.paginate(parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    return this.respond(ok(result.value.items), {
      message: "Log autentikasi RADIUS berhasil dimuat",
      meta: result.value.meta,
    });
  }

  public async summary(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.AUTH_LOGS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = authLogsSummaryQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    return this.respond(await this.service.getSummary(parsed.data), {
      message: "Ringkasan log autentikasi RADIUS berhasil dimuat",
    });
  }
}
