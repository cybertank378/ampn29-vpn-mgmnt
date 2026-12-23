import { err, ok, type Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { computeNtPassword } from "@/libs/ntHash";
import {
  computeFileSha256,
  evaluateImportRows,
  generateSafeTemporaryPassword,
  validateImportFileMeta,
} from "@/modules/vpn-accounts/application/usecases/vpnAccountImportHelpers";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import {
  VPN_IMPORT_BATCH_SIZE,
  type VpnAccountGeneratedCredentialDTO,
  type VpnAccountImportCommitResponseDTO,
  type VpnAccountImportFailureDTO,
  type VpnAccountImportOptions,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import type { VpnAccountSpreadsheetInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountSpreadsheetInterface";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

export class ImportVpnAccountsUseCase {
  constructor(
    private readonly spreadsheet: VpnAccountSpreadsheetInterface,
    private readonly accountRepository: VpnAccountRepositoryInterface,
    private readonly groupRepository: VpnGroupRepositoryInterface,
  ) {}

  public async execute(
    options: VpnAccountImportOptions,
  ): Promise<Result<VpnAccountImportCommitResponseDTO, AppError>> {
    const fileValidation = validateImportFileMeta(
      options.fileName,
      options.fileSize,
      options.fileBuffer,
    );
    if (fileValidation.isErr) {
      return err(fileValidation.error);
    }

    const fileSha256 = computeFileSha256(options.fileBuffer);
    if (
      options.expectedFileSha256 &&
      options.expectedFileSha256.toLowerCase() !== fileSha256.toLowerCase()
    ) {
      return err(
        new AppError(
          "CONFLICT",
          "File yang dikirim berbeda dari file hasil preview. Silakan lakukan preview ulang.",
          409,
        ),
      );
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

    const { evaluated } = evaluateImportRows({
      parsedRows,
      groups,
      existingByUsername,
      duplicateMode: options.duplicateMode,
      autoGeneratePassword: options.autoGeneratePassword,
    });

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let softDeletedConflictCount = 0;
    let failedCount = 0;

    const failures: VpnAccountImportFailureDTO[] = [];
    const generatedCredentials: VpnAccountGeneratedCredentialDTO[] = [];

    for (let i = 0; i < evaluated.length; i += VPN_IMPORT_BATCH_SIZE) {
      const batch = evaluated.slice(i, i + VPN_IMPORT_BATCH_SIZE);

      for (const item of batch) {
        const { preview, existingRecord, groupId, plainPassword } = item;

        if (preview.action === "SKIP") {
          skippedCount += 1;
          continue;
        }

        if (preview.action === "CONFLICT_SOFT_DELETED") {
          softDeletedConflictCount += 1;
          failures.push({
            rowNumber: preview.rowNumber,
            username: preview.username,
            fullName: preview.fullName,
            groupName: preview.groupName,
            reason: preview.errors.join("; "),
          });
          continue;
        }

        if (preview.action === "ERROR") {
          failedCount += 1;
          failures.push({
            rowNumber: preview.rowNumber,
            username: preview.username,
            fullName: preview.fullName,
            groupName: preview.groupName,
            reason: preview.errors.join("; "),
          });
          continue;
        }

        try {
          if (preview.action === "CREATE") {
            const effectivePassword =
              preview.passwordSource === "GENERATED"
                ? generateSafeTemporaryPassword(12)
                : plainPassword;

            if (!effectivePassword) {
              failedCount += 1;
              failures.push({
                rowNumber: preview.rowNumber,
                username: preview.username,
                fullName: preview.fullName,
                groupName: preview.groupName,
                reason: "Password akun baru tidak tersedia",
              });
              continue;
            }

            const ntPassword = computeNtPassword(effectivePassword);
            await this.accountRepository.create({
              username: preview.username,
              fullName: preview.fullName,
              ntPassword,
              groupName: preview.groupName,
              groupId,
              isActive: preview.isActive,
              maxSessions: preview.maxSessions,
              examStartAt: preview.examStartAt
                ? new Date(preview.examStartAt)
                : null,
              examEndAt: preview.examEndAt ? new Date(preview.examEndAt) : null,
            });

            if (preview.passwordSource === "GENERATED") {
              generatedCredentials.push({
                rowNumber: preview.rowNumber,
                username: preview.username,
                fullName: preview.fullName,
                groupName: preview.groupName,
                temporaryPassword: effectivePassword,
              });
            }

            createdCount += 1;
            continue;
          }

          if (preview.action === "UPDATE" && existingRecord) {
            const updatePayload = {
              fullName: preview.fullName,
              groupName: preview.groupName,
              groupId,
              isActive: preview.isActive,
              maxSessions: preview.maxSessions,
              examStartAt: preview.examStartAt
                ? new Date(preview.examStartAt)
                : null,
              examEndAt: preview.examEndAt ? new Date(preview.examEndAt) : null,
              ...(plainPassword !== null
                ? { ntPassword: computeNtPassword(plainPassword) }
                : {}),
            };

            const updated = await this.accountRepository.updateWithVersion(
              existingRecord.id,
              existingRecord.version,
              updatePayload,
            );

            if (!updated) {
              failedCount += 1;
              failures.push({
                rowNumber: preview.rowNumber,
                username: preview.username,
                fullName: preview.fullName,
                groupName: preview.groupName,
                reason:
                  "Data akun berubah bersamaan oleh admin lain (konflik versi). Ulangi import.",
              });
              continue;
            }

            updatedCount += 1;
          }
        } catch {
          failedCount += 1;
          failures.push({
            rowNumber: preview.rowNumber,
            username: preview.username,
            fullName: preview.fullName,
            groupName: preview.groupName,
            reason: "Gagal menyimpan baris ke database",
          });
        }
      }
    }

    return ok({
      fileName: options.fileName,
      fileSize: options.fileSize,
      fileSha256,
      duplicateMode: options.duplicateMode,
      autoGeneratePassword: options.autoGeneratePassword,
      summary: {
        totalRows: evaluated.length,
        createdCount,
        updatedCount,
        skippedCount,
        softDeletedConflictCount,
        failedCount,
      },
      failures,
      generatedCredentials,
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
