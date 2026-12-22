import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import type { ActiveSessionService } from "@/modules/active-sessions/application/services/ActiveSessionService";
import {
  forceCloseSessionSchema,
  listActiveSessionsQuerySchema,
} from "@/modules/active-sessions/infrastructure/validators/activeSession.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

function parseBigIntId(rawId: string): Result<bigint, ValidationError> {
  if (!/^\d+$/.test(rawId)) {
    return err(new ValidationError("Parameter 'id' sesi tidak valid"));
  }
  const value = BigInt(rawId);
  if (value <= BigInt(0)) {
    return err(new ValidationError("Parameter 'id' sesi harus positif"));
  }
  return ok(value);
}

export class ActiveSessionController extends BaseController {
  private readonly service: ActiveSessionService;

  constructor(service: ActiveSessionService) {
    super();
    this.service = service;
  }

  public async list(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.ACTIVE_SESSIONS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = listActiveSessionsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.paginate(parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    return this.respond(ok(result.value.items), {
      message: "Daftar sesi aktif berhasil dimuat",
      meta: result.value.meta,
    });
  }

  public async summary(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.ACTIVE_SESSIONS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    return this.respond(await this.service.getSummary(), {
      message: "Ringkasan utilisasi pool VPN berhasil dimuat",
    });
  }

  public async forceClose(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.ACTIVE_SESSIONS_FORCE_CLOSE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    let reason: string | undefined;
    const rawText = await request.text();
    if (rawText.trim().length > 0) {
      let jsonBody: unknown;
      try {
        jsonBody = JSON.parse(rawText);
      } catch {
        return this.respond(err(new ValidationError("Body JSON tidak valid")));
      }
      const parsed = forceCloseSessionSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return this.respond(err(handleZodError(parsed.error)));
      }
      reason = parsed.data.reason;
    }

    const result = await this.service.forceClose(idResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "ACTIVE_SESSION_FORCE_CLOSE",
      resource: "radacct",
      resourceId: result.value.id,
      ipAddress: getIpAddress(request.headers),
      metadata: {
        username: result.value.username,
        clientIp: result.value.clientIp,
        terminateCause: result.value.terminateCause,
        ...(reason ? { reason } : {}),
      },
    });

    return this.respond(result, {
      message: "Sesi VPN berhasil ditutup paksa (Admin-Reset)",
    });
  }
}
