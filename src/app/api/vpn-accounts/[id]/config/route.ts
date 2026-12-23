import { type NextRequest, NextResponse } from "next/server";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import {
  buildIosMobileConfig,
  buildVpnClientConfigJson,
  buildWindowsPowerShellScript,
  sanitizeDownloadToken,
} from "@/modules/vpn-accounts/domain/builders/VpnConfigBuilder";
import { readPublicCaCertDerBase64 } from "@/modules/vpn-accounts/infrastructure/config/readPublicCaCert";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";
import { vpnConfigPlatformQuerySchema } from "@/modules/vpn-accounts/infrastructure/validators/vpnConfig.validator";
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
    return NextResponse.json(
      {
        success: false,
        error: {
          code: auth.error.code,
          message: auth.error.message,
        },
      },
      { status: auth.error.statusCode },
    );
  }

  const { id: rawId } = await context.params;
  if (!/^\d+$/.test(rawId) || BigInt(rawId) <= BigInt(0)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter 'id' harus berupa angka bulat positif",
        },
      },
      { status: 400 },
    );
  }

  const rawPlatform = request.nextUrl.searchParams.get("platform") ?? undefined;
  const parsed = vpnConfigPlatformQuerySchema.safeParse({
    platform: rawPlatform,
  });
  if (!parsed.success) {
    const validationErr = handleZodError(parsed.error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: validationErr.code,
          message: validationErr.message,
          details: validationErr.details,
        },
      },
      { status: 400 },
    );
  }

  const repository = new PrismaVpnAccountRepository();
  const account = await repository.findById(BigInt(rawId));
  if (!account || account.deletedAt !== null) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Akun VPN siswa tidak ditemukan",
        },
      },
      { status: 404 },
    );
  }

  const platform = parsed.data.platform;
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

  return NextResponse.json(
    {
      success: true,
      message: "Konfigurasi VPN client berhasil dimuat",
      data: jsonConfig,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
