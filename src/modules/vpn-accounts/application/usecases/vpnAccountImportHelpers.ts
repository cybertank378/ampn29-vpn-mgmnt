import { createHash, randomInt } from "node:crypto";
import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import {
  type ParsedVpnAccountImportRow,
  VPN_IMPORT_MAX_FILE_BYTES,
  type VpnAccountImportGroupRef,
  type VpnAccountImportPreviewRowDTO,
  type VpnAccountImportSummaryDTO,
  type VpnImportDuplicateMode,
  type VpnImportPasswordSource,
  type VpnImportRowAction,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { VpnAccountEntity } from "@/modules/vpn-accounts/domain/entities/VpnAccountEntity";
import { VpnAccountCode } from "@/modules/vpn-accounts/domain/value-objects/VpnAccountCode";

const OOXML_ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;

const TEMP_PASSWORD_CHARSET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

export interface EvaluatedImportRow {
  readonly preview: VpnAccountImportPreviewRowDTO;
  readonly existingRecord: VpnAccountRecord | null;
  readonly groupId: number | null;
  readonly plainPassword: string | null;
}

export function computeFileSha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export function hasValidXlsxMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) {
    return false;
  }
  return (
    buffer[0] === OOXML_ZIP_MAGIC[0] &&
    buffer[1] === OOXML_ZIP_MAGIC[1] &&
    buffer[2] === OOXML_ZIP_MAGIC[2] &&
    buffer[3] === OOXML_ZIP_MAGIC[3]
  );
}

export function validateImportFileMeta(
  fileName: string,
  fileSize: number,
  fileBuffer: Buffer,
): Result<true, ValidationError> {
  if (!fileName.toLowerCase().endsWith(".xlsx")) {
    return err(
      new ValidationError(
        "Format file tidak didukung. Gunakan file Excel berekstensi .xlsx",
      ),
    );
  }
  if (fileSize <= 0 || fileBuffer.length <= 0) {
    return err(
      new ValidationError("File Excel kosong atau tidak dapat dibaca"),
    );
  }
  if (
    fileSize > VPN_IMPORT_MAX_FILE_BYTES ||
    fileBuffer.length > VPN_IMPORT_MAX_FILE_BYTES
  ) {
    return err(new ValidationError("Ukuran file melebihi batas maksimal 5 MB"));
  }
  if (!hasValidXlsxMagicBytes(fileBuffer)) {
    return err(
      new ValidationError(
        "Isi file tidak valid sebagai dokumen Excel (.xlsx). Pastikan bukan file .xls, .xlsm, atau file yang diubah ekstensinya.",
      ),
    );
  }
  return ok(true);
}

/**
 * Menghasilkan password sementara acak (CSPRNG) tanpa karakter ambigu (0/O/l/1)
 * dan tidak pernah diawali karakter formula Excel (=, +, -, @).
 */
export function generateSafeTemporaryPassword(length = 12): string {
  const safeFirstChars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let result = safeFirstChars[randomInt(0, safeFirstChars.length)] ?? "A";
  for (let i = 1; i < length; i += 1) {
    result +=
      TEMP_PASSWORD_CHARSET[randomInt(0, TEMP_PASSWORD_CHARSET.length)] ?? "x";
  }
  return result;
}

function parseStatusValue(rawStatus: string): Result<boolean, string> {
  const normalized = rawStatus.trim().toUpperCase();
  if (
    normalized.length === 0 ||
    normalized === "AKTIF" ||
    normalized === "TRUE" ||
    normalized === "1"
  ) {
    return ok(true);
  }
  if (
    normalized === "NONAKTIF" ||
    normalized === "TIDAK AKTIF" ||
    normalized === "FALSE" ||
    normalized === "0"
  ) {
    return ok(false);
  }
  return err("Status harus bernilai AKTIF atau NONAKTIF");
}

function parseMaxSessionsValue(
  rawMaxSessions: string,
  fallback: number,
): Result<number, string> {
  const trimmed = rawMaxSessions.trim();
  if (trimmed.length === 0) {
    return ok(Math.min(5, Math.max(1, fallback)));
  }
  if (!/^\d+$/.test(trimmed)) {
    return err("Batas sesi (max_sesi) harus berupa angka bulat 1–5");
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (parsed < 1 || parsed > 5) {
    return err("Batas sesi (max_sesi) harus antara 1–5");
  }
  return ok(parsed);
}

export function evaluateImportRows(params: {
  readonly parsedRows: readonly ParsedVpnAccountImportRow[];
  readonly groups: readonly VpnAccountImportGroupRef[];
  readonly existingByUsername: ReadonlyMap<string, VpnAccountRecord>;
  readonly duplicateMode: VpnImportDuplicateMode;
  readonly autoGeneratePassword: boolean;
}): {
  readonly evaluated: readonly EvaluatedImportRow[];
  readonly summary: VpnAccountImportSummaryDTO;
} {
  const groupMap = new Map<string, VpnAccountImportGroupRef>();
  for (const group of params.groups) {
    groupMap.set(group.name.trim().toLowerCase(), group);
  }

  const seenUsernames = new Map<string, number>();
  const evaluated: EvaluatedImportRow[] = [];

  let createCount = 0;
  let updateCount = 0;
  let skipCount = 0;
  let softDeletedConflictCount = 0;
  let errorCount = 0;

  for (const row of params.parsedRows) {
    const errors: string[] = [...row.errors];
    const username = row.rawUsername.trim();
    const fullName = row.rawFullName.trim();
    const rawGroup = row.rawGroupName.trim();
    const resolvedGroupKey = (rawGroup || "siswa_vpn").toLowerCase();

    const nisResult = VpnAccountCode.create(username);
    if (nisResult.isErr) {
      errors.push(nisResult.error.message);
    }

    if (username.length > 0) {
      const firstRow = seenUsernames.get(username);
      if (firstRow !== undefined) {
        errors.push(
          `NIS '${username}' duplikat di dalam file (sama dengan baris ${firstRow})`,
        );
      } else {
        seenUsernames.set(username, row.rowNumber);
      }
    }

    const matchedGroup = groupMap.get(resolvedGroupKey);
    if (!matchedGroup) {
      errors.push(
        `Grup VPN '${rawGroup || "siswa_vpn"}' tidak ditemukan di master grup VPN`,
      );
    }

    const statusResult = parseStatusValue(row.rawStatus);
    const isActive = statusResult.isOk ? statusResult.value : true;
    if (statusResult.isErr) {
      errors.push(statusResult.error);
    }

    const maxSessionsResult = parseMaxSessionsValue(
      row.rawMaxSessions,
      matchedGroup?.defaultMaxSessions ?? 1,
    );
    const maxSessions = maxSessionsResult.isOk ? maxSessionsResult.value : 1;
    if (maxSessionsResult.isErr) {
      errors.push(maxSessionsResult.error);
    }

    const invariantResult = VpnAccountEntity.validateInvariants({
      fullName,
      maxSessions,
      examStartAt: row.examStartAt,
      examEndAt: row.examEndAt,
    });
    if (invariantResult.isErr) {
      errors.push(invariantResult.error.message);
    }

    const existing = params.existingByUsername.get(username) ?? null;
    const rawPassword = row.rawPassword;
    let passwordSource: VpnImportPasswordSource = "UNCHANGED";
    let plainPassword: string | null = null;
    let action: VpnImportRowAction = "CREATE";

    if (existing && existing.deletedAt !== null) {
      action = "CONFLICT_SOFT_DELETED";
      errors.push(
        "NIS sudah ada dalam status arsip (soft-deleted). Pulihkan manual terlebih dahulu.",
      );
    } else if (existing) {
      if (params.duplicateMode === "SKIP") {
        action = "SKIP";
        passwordSource = rawPassword.length > 0 ? "PROVIDED" : "UNCHANGED";
      } else {
        action = "UPDATE";
        if (rawPassword.length > 0) {
          if (rawPassword.length < 4 || rawPassword.length > 128) {
            errors.push("Password harus antara 4–128 karakter");
          } else {
            plainPassword = rawPassword;
            passwordSource = "PROVIDED";
          }
        } else {
          // Mode UPDATE: kolom password kosong tidak menimpa password lama
          passwordSource = "UNCHANGED";
        }
      }
    } else {
      action = "CREATE";
      if (rawPassword.length > 0) {
        if (rawPassword.length < 4 || rawPassword.length > 128) {
          errors.push("Password minimal 4 karakter dan maksimal 128 karakter");
        } else {
          plainPassword = rawPassword;
          passwordSource = "PROVIDED";
        }
      } else if (params.autoGeneratePassword) {
        passwordSource = "GENERATED";
      } else {
        errors.push(
          "Password wajib diisi untuk akun baru (atau aktifkan opsi Buat Password Otomatis)",
        );
      }
    }

    if (errors.length > 0 && action !== "CONFLICT_SOFT_DELETED") {
      action = "ERROR";
    }

    switch (action) {
      case "CREATE":
        createCount += 1;
        break;
      case "UPDATE":
        updateCount += 1;
        break;
      case "SKIP":
        skipCount += 1;
        break;
      case "CONFLICT_SOFT_DELETED":
        softDeletedConflictCount += 1;
        break;
      case "ERROR":
        errorCount += 1;
        break;
    }

    evaluated.push({
      preview: {
        rowNumber: row.rowNumber,
        username,
        fullName,
        groupName: matchedGroup?.name ?? (rawGroup || "siswa_vpn"),
        isActive,
        maxSessions,
        examStartAt: row.examStartAt ? row.examStartAt.toISOString() : null,
        examEndAt: row.examEndAt ? row.examEndAt.toISOString() : null,
        hasPassword:
          passwordSource === "PROVIDED" || passwordSource === "GENERATED",
        passwordSource,
        action,
        errors,
      },
      existingRecord: existing,
      groupId: matchedGroup?.id ?? null,
      plainPassword,
    });
  }

  return {
    evaluated,
    summary: {
      totalRows: evaluated.length,
      validCount: createCount + updateCount,
      createCount,
      updateCount,
      skipCount,
      softDeletedConflictCount,
      errorCount,
    },
  };
}
