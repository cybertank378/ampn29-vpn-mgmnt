import { type NextRequest, NextResponse } from "next/server";
import writeXlsxFile, { type Row } from "write-excel-file/node";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";
import { listVpnAccountsQuerySchema } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccount.validator";
import { sanitizeFormulaCell } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { requireAuth } from "@/security/requireAuth";

const EXPORT_MAX_ROWS = 5000;

export async function GET(request: NextRequest): Promise<NextResponse> {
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

  const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = listVpnAccountsQuerySchema.safeParse({
    ...rawQuery,
    page: 1,
    limit: 100,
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
  const collected = [];
  let page = 1;
  const pageSize = 100;

  while (collected.length < EXPORT_MAX_ROWS) {
    const { items, total } = await repository.findPaginated({
      page,
      limit: pageSize,
      search: parsed.data.search,
      groupName: parsed.data.groupName,
      isActive: parsed.data.isActive,
      includeDeleted: parsed.data.includeDeleted,
    });
    collected.push(...items);
    if (collected.length >= total || items.length < pageSize) {
      break;
    }
    page += 1;
  }

  const headerStyle = {
    fontWeight: "bold" as const,
    color: "#FFFFFF",
    backgroundColor: "#0F766E",
  };

  const rows: Row[] = [
    [
      { value: "nis", type: String, ...headerStyle },
      { value: "nama_lengkap", type: String, ...headerStyle },
      { value: "grup_vpn", type: String, ...headerStyle },
      { value: "status", type: String, ...headerStyle },
      { value: "max_sesi", type: String, ...headerStyle },
      { value: "mulai_ujian", type: String, ...headerStyle },
      { value: "selesai_ujian", type: String, ...headerStyle },
      { value: "versi", type: String, ...headerStyle },
    ],
    ...collected.map<Row>((acc) => [
      { value: sanitizeFormulaCell(acc.username), type: String, format: "@" },
      { value: sanitizeFormulaCell(acc.fullName), type: String },
      { value: sanitizeFormulaCell(acc.groupName), type: String },
      { value: acc.isActive ? "AKTIF" : "NONAKTIF", type: String },
      { value: acc.maxSessions, type: Number },
      {
        value: acc.examStartAt ? acc.examStartAt.toISOString() : "",
        type: String,
      },
      {
        value: acc.examEndAt ? acc.examEndAt.toISOString() : "",
        type: String,
      },
      { value: acc.version, type: Number },
    ]),
  ];

  const buffer = await writeXlsxFile(rows, {
    sheet: "Data Akun VPN",
    columns: [
      { width: 18 },
      { width: 28 },
      { width: 18 },
      { width: 14 },
      { width: 12 },
      { width: 22 },
      { width: 22 },
      { width: 10 },
    ],
  }).toBuffer();

  await recordAuditLog({
    actorId: auth.value.userId,
    action: "VPN_ACCOUNT_EXPORT",
    resource: "vpn_accounts",
    resourceId: null,
    ipAddress: getIpAddress(request.headers),
    metadata: {
      rowCount: collected.length,
      hasSearch: Boolean(parsed.data.search),
      isActiveFilter: parsed.data.isActive ?? null,
    },
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="akun-vpn-smpn29-${dateStamp}.xlsx"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
