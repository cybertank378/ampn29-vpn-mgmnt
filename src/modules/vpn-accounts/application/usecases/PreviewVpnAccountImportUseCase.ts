import { err, ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import {
  computeFileSha256,
  evaluateImportRows,
  validateImportFileMeta,
} from "@/modules/vpn-accounts/application/usecases/vpnAccountImportHelpers";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type {
  VpnAccountImportOptions,
  VpnAccountImportPreviewResponseDTO,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import type { VpnAccountSpreadsheetInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountSpreadsheetInterface";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

export class PreviewVpnAccountImportUseCase {
  constructor(
    private readonly spreadsheet: VpnAccountSpreadsheetInterface,
    private readonly accountRepository: VpnAccountRepositoryInterface,
    private readonly groupRepository: VpnGroupRepositoryInterface,
  ) {}

  public async execute(
    options: VpnAccountImportOptions,
  ): Promise<Result<VpnAccountImportPreviewResponseDTO, AppError>> {
    const fileValidation = validateImportFileMeta(
      options.fileName,
      options.fileSize,
      options.fileBuffer,
    );
    if (fileValidation.isErr) {
      return err(fileValidation.error);
    }

    const parsedResult = await this.spreadsheet.parseImportWorkbook(
      options.fileBuffer,
    );
    if (parsedResult.isErr) {
      return err(parsedResult.error);
    }

    const parsedRows = parsedResult.value;
    const usernames = Array.from(
      new Set(
        parsedRows
          .map((row) => row.rawUsername.trim())
          .filter((value) => value.length > 0),
      ),
    );

    const [groups, existingList] = await Promise.all([
      this.groupRepository.list(),
      this.loadExistingAccounts(usernames),
    ]);

    const existingByUsername = new Map<string, VpnAccountRecord>();
    for (const record of existingList) {
      existingByUsername.set(record.username, record);
    }

    const { evaluated, summary } = evaluateImportRows({
      parsedRows,
      groups,
      existingByUsername,
      duplicateMode: options.duplicateMode,
      autoGeneratePassword: options.autoGeneratePassword,
    });

    return ok({
      fileName: options.fileName,
      fileSize: options.fileSize,
      fileSha256: computeFileSha256(options.fileBuffer),
      duplicateMode: options.duplicateMode,
      autoGeneratePassword: options.autoGeneratePassword,
      summary,
      rows: evaluated.map((item) => item.preview),
    });
  }

  private async loadExistingAccounts(
    usernames: readonly string[],
  ): Promise<readonly VpnAccountRecord[]> {
    const found: VpnAccountRecord[] = [];
    for (const username of usernames) {
      const record = await this.accountRepository.findByUsername(username);
      if (record) {
        found.push(record);
      }
    }
    return found;
  }
}
