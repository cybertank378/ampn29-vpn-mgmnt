import ExcelJS from "exceljs";
import { type NextRequest, NextResponse } from "next/server";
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

  const wb = new ExcelJS.Workbook();
  wb.creator = "SMPN 29 VPN Management";
  wb.created = new Date();

  const ws = wb.addWorksheet("Data Akun VPN");
  ws.columns = [
    { header: "nis", key: "nis", width: 18, style: { numFmt: "@" } },
    { header: "nama_lengkap", key: "nama_lengkap", width: 28 },
    { header: "grup_vpn", key: "grup_vpn", width: 18 },
    { header: "status", key: "status", width: 14 },
    { header: "max_sesi", key: "max_sesi", width: 12 },
    { header: "mulai_ujian", key: "mulai_ujian", width: 22 },
    { header: "selesai_ujian", key: "selesai_ujian", width: 22 },
    { header: "versi", key: "versi", width: 10 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F766E" },
  };

  for (const acc of collected) {
    ws.addRow({
      nis: sanitizeFormulaCell(acc.username),
      nama_lengkap: sanitizeFormulaCell(acc.fullName),
      grup_vpn: sanitizeFormulaCell(acc.groupName),
      status: acc.isActive ? "AKTIF" : "NONAKTIF",
      max_sesi: acc.maxSessions,
      mulai_ujian: acc.examStartAt ? acc.examStartAt.toISOString() : "",
      selesai_ujian: acc.examEndAt ? acc.examEndAt.toISOString() : "",
      versi: acc.version,
    });
  }

  const buffer = Buffer.from(await wb.xlsx.writeBuffer());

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
