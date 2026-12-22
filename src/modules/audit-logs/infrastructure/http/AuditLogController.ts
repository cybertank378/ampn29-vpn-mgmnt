import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok } from "@/core/base/Result";
import { handleZodError } from "@/core/errors/handleZodError";
import type { AuditLogService } from "@/modules/audit-logs/application/services/AuditLogService";
import { listAuditLogsQuerySchema } from "@/modules/audit-logs/infrastructure/validators/auditLog.validator";
import { stripSensitiveFields } from "@/security/fieldGuard";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

export class AuditLogController extends BaseController {
  private readonly service: AuditLogService;

  constructor(service: AuditLogService) {
    super();
    this.service = service;
  }

  public async list(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.AUDIT_LOGS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = listAuditLogsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.paginate(parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    return this.respond(ok(stripSensitiveFields(result.value.items)), {
      message: "Audit log berhasil dimuat",
      meta: result.value.meta,
    });
  }
}
