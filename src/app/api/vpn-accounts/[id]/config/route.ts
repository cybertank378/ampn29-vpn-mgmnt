import { type NextRequest, NextResponse } from "next/server";
import { err, ok } from "@/core/base/Result";
import { NotFoundError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { toHttpResponse } from "@/core/utils/HttpResultHandler";
import { getIpAddress } from "@/libs/network/getIpAddress";
import {
  buildIosMobileConfig,
  buildVpnClientConfigJson,
  buildWindowsPowerShellScript,
  sanitizeDownloadToken,
} from "@/modules/vpn-accounts/domain/builders/VpnConfigBuilder";
import { readPublicCaCertDerBase64 } from "@/modules/vpn-accounts/infrastructure/config/readPublicCaCert";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";
import {
  vpnAccountIdParamSchema,
  vpnConfigPlatformQuerySchema,
} from "@/modules/vpn-accounts/infrastructure/validators/vpnConfig.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

interface RouteParams {
  readonly params: Promise<{ readonly id: string }>;
}

export async function GET(
  request: NextRequest,
  context: RouteParams,
): Promise<NextResponse> {
  const auth = await requireAuth(request, {
    permission: PERMISSIONS.VPN_ACCOUNTS_READ,
  });
  if (auth.isErr) {
    return toHttpResponse(auth);
  }

  const rawParams = await context.params;
  const parsedId = vpnAccountIdParamSchema.safeParse(rawParams);
  if (!parsedId.success) {
    return toHttpResponse(err(handleZodError(parsedId.error)));
  }

  const rawPlatform = request.nextUrl.searchParams.get("platform") ?? undefined;
  const parsedPlatform = vpnConfigPlatformQuerySchema.safeParse({
    platform: rawPlatform,
  });
  if (!parsedPlatform.success) {
    return toHttpResponse(err(handleZodError(parsedPlatform.error)));
  }

  const repository = new PrismaVpnAccountRepository();
  const account = await repository.findById(BigInt(parsedId.data.id));
  if (!account || account.deletedAt !== null) {
    return toHttpResponse(
      err(new NotFoundError("Akun VPN siswa tidak ditemukan")),
    );
  }

  const platform = parsedPlatform.data.platform;
  const serverHost =
    process.env.VPN_SERVER_HOST?.trim() || "vpn.smpn29jkt.sch.id";
  const remoteId = process.env.VPN_REMOTE_ID?.trim() || serverHost;
  const safeFileToken = sanitizeDownloadToken(account.username);

  await recordAuditLog({
    actorId: auth.value.userId,
    action: "VPN_CONFIG_DOWNLOAD",
    resource: "vpn_accounts",
    resourceId: account.id.toString(),
    ipAddress: getIpAddress(request.headers),
    metadata: { platform },
  });

  if (platform === "ios") {
    const caCertDerBase64 = await readPublicCaCertDerBase64();
    const plistXml = buildIosMobileConfig({
      username: account.username,
      serverHost,
      remoteId,
      caCertDerBase64,
    });

    return new NextResponse(plistXml, {
      status: 200,
      headers: {
        "Content-Type": "application/x-apple-aspen-config",
        "Content-Disposition": `attachment; filename="smpn29-${safeFileToken}.mobileconfig"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (platform === "windows") {
    const script = buildWindowsPowerShellScript({
      username: account.username,
      serverHost,
      remoteId,
    });

    return new NextResponse(script, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="smpn29-${safeFileToken}.ps1"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const jsonConfig = buildVpnClientConfigJson({
    username: account.username,
    groupName: account.groupName,
    serverHost,
    remoteId,
  });

  const response = toHttpResponse(ok(jsonConfig), {
    message: "Konfigurasi VPN client berhasil dimuat",
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}
