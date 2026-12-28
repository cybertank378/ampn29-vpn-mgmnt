import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import type { VpnAccountService } from "@/modules/vpn-accounts/application/services/VpnAccountService";
import {
  createVpnAccountSchema,
  listVpnAccountsQuerySchema,
  unblockVpnAccountSchema,
  updateVpnAccountSchema,
} from "@/modules/vpn-accounts/infrastructure/validators/vpnAccount.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { stripSensitiveFields } from "@/security/fieldGuard";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

function parseBigIntId(rawId: string): Result<bigint, ValidationError> {
  if (!/^\d+$/.test(rawId)) {
    return err(new ValidationError("Parameter 'id' tidak valid"));
  }
  const value = BigInt(rawId);
  if (value <= BigInt(0)) {
    return err(new ValidationError("Parameter 'id' harus bernilai positif"));
  }
  return ok(value);
}

export class VpnAccountController extends BaseController {
  private readonly service: VpnAccountService;

  constructor(service: VpnAccountService) {
    super();
    this.service = service;
  }

  public async list(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = listVpnAccountsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.paginate(parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    return this.respond(ok(stripSensitiveFields(result.value.items)), {
      message: "Daftar akun VPN siswa berhasil dimuat",
      meta: result.value.meta,
    });
  }

  public async summary(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const result = await this.service.getSummary();
    return this.respond(result, {
      message: "Ringkasan akun VPN siswa berhasil dimuat",
    });
  }

  public async getById(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_READ,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    const result = await this.service.getById(idResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    return this.respond(ok(stripSensitiveFields(result.value)), {
      message: "Detail akun VPN siswa berhasil dimuat",
    });
  }

  public async create(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return this.respond(err(new ValidationError("Body JSON tidak valid")));
    }

    const parsed = createVpnAccountSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.create(parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "VPN_ACCOUNT_CREATE",
      resource: "vpn_accounts",
      resourceId: result.value.id,
      ipAddress: getIpAddress(request.headers),
      metadata: {
        username: result.value.username,
        groupName: result.value.groupName,
      },
    });

    return this.respond(ok(stripSensitiveFields(result.value)), {
      message: "Akun VPN siswa berhasil ditambahkan",
      statusCode: 201,
    });
  }

  public async update(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return this.respond(err(new ValidationError("Body JSON tidak valid")));
    }

    const parsed = updateVpnAccountSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.update(idResult.value, parsed.data);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action:
        parsed.data.plainPassword !== undefined
          ? "VPN_ACCOUNT_PASSWORD_RESET"
          : "VPN_ACCOUNT_UPDATE",
      resource: "vpn_accounts",
      resourceId: result.value.id,
      ipAddress: getIpAddress(request.headers),
      metadata: {
        username: result.value.username,
        isActive: result.value.isActive,
        version: result.value.version,
      },
    });

    return this.respond(ok(stripSensitiveFields(result.value)), {
      message: "Akun VPN siswa berhasil diperbarui",
    });
  }

  public async remove(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_DELETE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    const result = await this.service.softDelete(idResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "VPN_ACCOUNT_SOFT_DELETE",
      resource: "vpn_accounts",
      resourceId: result.value.id,
      ipAddress: getIpAddress(request.headers),
      metadata: { username: result.value.username },
    });

    return this.respond(ok(stripSensitiveFields(result.value)), {
      message: "Akun VPN siswa berhasil dinonaktifkan dan diarsipkan",
    });
  }

  public async restore(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    const result = await this.service.restore(idResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "VPN_ACCOUNT_RESTORE",
      resource: "vpn_accounts",
      resourceId: result.value.id,
      ipAddress: getIpAddress(request.headers),
      metadata: {
        username: result.value.username,
        isActive: result.value.isActive,
      },
    });

    return this.respond(ok(stripSensitiveFields(result.value)), {
      message:
        "Akun VPN siswa dipulihkan (tetap nonaktif sampai diaktifkan manual)",
    });
  }

  public async unblock(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parseBigIntId(rawId);
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return this.respond(err(new ValidationError("Body JSON tidak valid")));
    }

    const parsed = unblockVpnAccountSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.unblock(idResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "VPN_ACCOUNT_UNBLOCK",
      resource: "vpn_accounts",
      resourceId: result.value.account.id,
      ipAddress: getIpAddress(request.headers),
      metadata: {
        username: result.value.account.username,
        note: parsed.data.note,
        previousBlockReason: result.value.previousBlockReason,
        previousViolationCount: result.value.previousViolationCount,
      },
    });

    return this.respond(ok(stripSensitiveFields(result.value.account)), {
      message: "Blokir akun VPN siswa berhasil dibuka dan akses diaktifkan",
    });
  }
}
