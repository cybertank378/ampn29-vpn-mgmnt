import { type NextRequest, NextResponse } from "next/server";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";
import { bulkUpdateScheduleSchema } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccount.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const auth = await requireAuth(request, {
    permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
    requireCsrf: true,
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Body JSON tidak valid",
        },
      },
      { status: 400 },
    );
  }

  const parsed = bulkUpdateScheduleSchema.safeParse(rawBody);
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

  const uniqueBigIntIds = Array.from(new Set(parsed.data.ids)).map((id) =>
    BigInt(id),
  );
  const repository = new PrismaVpnAccountRepository();
  const updatedCount = await repository.bulkUpdateSchedule(uniqueBigIntIds, {
    examStartAt: parsed.data.examStartAt,
    examEndAt: parsed.data.examEndAt,
    isActive: parsed.data.isActive,
  });

  await recordAuditLog({
    actorId: auth.value.userId,
    action: "VPN_ACCOUNT_BULK_UPDATE_SCHEDULE",
    resource: "vpn_accounts",
    resourceId: null,
    ipAddress: getIpAddress(request.headers),
    metadata: {
      requestedCount: uniqueBigIntIds.length,
      updatedCount,
      examStartAt: parsed.data.examStartAt?.toISOString() ?? null,
      examEndAt: parsed.data.examEndAt?.toISOString() ?? null,
      isActive: parsed.data.isActive ?? null,
    },
  });

  return NextResponse.json(
    {
      success: true,
      message: `${updatedCount} akun VPN siswa berhasil diperbarui jadwal sesinya`,
      data: {
        requestedCount: uniqueBigIntIds.length,
        updatedCount,
      },
    },
    { status: 200 },
  );
}
