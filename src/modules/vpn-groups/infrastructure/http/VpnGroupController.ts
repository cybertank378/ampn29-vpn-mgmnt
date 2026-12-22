import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { parsePositiveIntParam } from "@/core/utils/RouteParamHelper";
import { getIpAddress } from "@/libs/network/getIpAddress";
import type { VpnGroupService } from "@/modules/vpn-groups/application/services/VpnGroupService";
import {
  createVpnGroupSchema,
  updateVpnGroupSchema,
} from "@/modules/vpn-groups/infrastructure/validators/vpn-group.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

export class VpnGroupController extends BaseController {
  private readonly service: VpnGroupService;

  constructor(service: VpnGroupService) {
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

    return this.respond(await this.service.list(), {
      message: "Daftar grup VPN berhasil dimuat",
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

    const idResult = parsePositiveIntParam(rawId, "id");
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    return this.respond(await this.service.getById(idResult.value));
  }

  public async create(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_GROUPS_MANAGE,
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

    const parsed = createVpnGroupSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.create(parsed.data);
    if (result.isOk) {
      await recordAuditLog({
        actorId: auth.value.userId,
        action: "VPN_GROUP_CREATE",
        resource: "vpn_groups",
        resourceId: result.value.id,
        ipAddress: getIpAddress(request.headers),
        metadata: { name: result.value.name },
      });
    }

    return this.respond(result, {
      message: "Grup VPN berhasil ditambahkan",
      statusCode: 201,
    });
  }

  public async update(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_GROUPS_MANAGE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parsePositiveIntParam(rawId, "id");
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return this.respond(err(new ValidationError("Body JSON tidak valid")));
    }

    const parsed = updateVpnGroupSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.service.update(idResult.value, parsed.data);
    if (result.isOk) {
      await recordAuditLog({
        actorId: auth.value.userId,
        action: "VPN_GROUP_UPDATE",
        resource: "vpn_groups",
        resourceId: idResult.value,
        ipAddress: getIpAddress(request.headers),
      });
    }

    return this.respond(result, { message: "Grup VPN berhasil diperbarui" });
  }

  public async remove(
    request: NextRequest,
    rawId: string,
  ): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_GROUPS_MANAGE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const idResult = parsePositiveIntParam(rawId, "id");
    if (idResult.isErr) {
      return this.respond(idResult);
    }

    const result = await this.service.remove(idResult.value);
    if (result.isOk) {
      await recordAuditLog({
        actorId: auth.value.userId,
        action: "VPN_GROUP_DELETE",
        resource: "vpn_groups",
        resourceId: idResult.value,
        ipAddress: getIpAddress(request.headers),
      });
    }

    return this.respond(result, { message: "Grup VPN berhasil dihapus" });
  }
}
