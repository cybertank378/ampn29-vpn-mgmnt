import { type NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import type { ImportVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/ImportVpnAccountsUseCase";
import type { PreviewVpnAccountImportUseCase } from "@/modules/vpn-accounts/application/usecases/PreviewVpnAccountImportUseCase";
import {
  VPN_IMPORT_MAX_FILE_BYTES,
  type VpnAccountImportOptions,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import type { VpnAccountSpreadsheetInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountSpreadsheetInterface";
import {
  sanitizeImportFileName,
  vpnAccountImportOptionsSchema,
} from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";
import { recordAuditLog } from "@/security/auditLogger";
import { PERMISSIONS } from "@/security/Permissions";
import { checkRateLimit } from "@/security/rateLimiter";
import { requireAuth } from "@/security/requireAuth";

async function parseMultipartImportOptions(
  request: NextRequest,
): Promise<Result<VpnAccountImportOptions, ValidationError>> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return err(new ValidationError("Payload multipart/form-data tidak valid"));
  }

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File)) {
    return err(
      new ValidationError(
        "File Excel (.xlsx) wajib diunggah pada field 'file'",
      ),
    );
  }

  if (rawFile.size <= 0) {
    return err(new ValidationError("File Excel kosong"));
  }
  if (rawFile.size > VPN_IMPORT_MAX_FILE_BYTES) {
    return err(new ValidationError("Ukuran file melebihi batas maksimal 5 MB"));
  }

  const rawOptions = {
    duplicateMode: formData.get("duplicateMode") ?? undefined,
    autoGeneratePassword: formData.get("autoGeneratePassword") ?? undefined,
    expectedFileSha256: formData.get("expectedFileSha256") ?? undefined,
  };

  const parsedOptions = vpnAccountImportOptionsSchema.safeParse(rawOptions);
  if (!parsedOptions.success) {
    return err(handleZodError(parsedOptions.error));
  }

  const arrayBuffer = await rawFile.arrayBuffer();
  return ok({
    fileName: sanitizeImportFileName(rawFile.name),
    fileSize: rawFile.size,
    fileBuffer: Buffer.from(arrayBuffer),
    duplicateMode: parsedOptions.data.duplicateMode,
    autoGeneratePassword: parsedOptions.data.autoGeneratePassword,
    expectedFileSha256: parsedOptions.data.expectedFileSha256,
  });
}

export class VpnAccountImportController extends BaseController {
  constructor(
    private readonly spreadsheet: VpnAccountSpreadsheetInterface,
    private readonly groupRepository: VpnGroupRepositoryInterface,
    private readonly previewUseCase: PreviewVpnAccountImportUseCase,
    private readonly importUseCase: ImportVpnAccountsUseCase,
  ) {
    super();
  }

  public async downloadTemplate(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const groups = await this.groupRepository.list();
    const buffer = await this.spreadsheet.buildTemplateWorkbook(groups);
    const body = new Uint8Array(buffer);

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="template-import-akun-vpn-smpn29.xlsx"',
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  }

  public async preview(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const ip = getIpAddress(request.headers);
    const rate = checkRateLimit(
      `vpn-import-preview:${auth.value.userId}:${ip}`,
      20,
      15 * 60_000,
    );
    if (rate.isErr) {
      return this.respond(rate);
    }

    const optionsResult = await parseMultipartImportOptions(request);
    if (optionsResult.isErr) {
      return this.respond(optionsResult);
    }

    const result = await this.previewUseCase.execute(optionsResult.value);
    return this.respond(result, {
      message: "Preview import akun VPN selesai diproses",
    });
  }

  public async commit(request: NextRequest): Promise<NextResponse> {
    const auth = await requireAuth(request, {
      permission: PERMISSIONS.VPN_ACCOUNTS_WRITE,
      requireCsrf: true,
    });
    if (auth.isErr) {
      return this.respond(auth);
    }

    const ip = getIpAddress(request.headers);
    const rate = checkRateLimit(
      `vpn-import-commit:${auth.value.userId}:${ip}`,
      10,
      15 * 60_000,
    );
    if (rate.isErr) {
      return this.respond(rate);
    }

    const optionsResult = await parseMultipartImportOptions(request);
    if (optionsResult.isErr) {
      return this.respond(optionsResult);
    }

    const result = await this.importUseCase.execute(optionsResult.value);
    if (result.isErr) {
      return this.respond(result);
    }

    await recordAuditLog({
      actorId: auth.value.userId,
      action: "VPN_ACCOUNT_IMPORT",
      resource: "vpn_accounts",
      resourceId: null,
      ipAddress: ip,
      metadata: {
        fileName: result.value.fileName,
        fileSize: result.value.fileSize,
        fileSha256: result.value.fileSha256,
        duplicateMode: result.value.duplicateMode,
        autoGeneratePassword: result.value.autoGeneratePassword,
        summary: result.value.summary,
      },
    });

    return this.respond(result, {
      message: "Proses import akun VPN siswa selesai",
    });
  }
}
