import ExcelJS from "exceljs";
import { err, ok, type Result } from "@/core/base/Result";
import { type AppError, ValidationError } from "@/core/errors/AppError";
import {
  type ParsedVpnAccountImportRow,
  VPN_IMPORT_MAX_COLUMNS,
  VPN_IMPORT_MAX_ROWS,
  type VpnAccountImportGroupRef,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import type { VpnAccountSpreadsheetInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountSpreadsheetInterface";
import { sanitizeFormulaCell } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";

type CanonicalColumnKey =
  | "username"
  | "fullName"
  | "password"
  | "groupName"
  | "status"
  | "maxSessions"
  | "examStartAt"
  | "examEndAt";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const HEADER_ALIASES: Readonly<Record<string, CanonicalColumnKey>> = {
  nis: "username",
  username: "username",
  "nis siswa": "username",
  nis_siswa: "username",
  nama: "fullName",
  "nama lengkap": "fullName",
  nama_lengkap: "fullName",
  "nama siswa": "fullName",
  nama_siswa: "fullName",
  fullname: "fullName",
  full_name: "fullName",
  password: "password",
  sandi: "password",
  "kata sandi": "password",
  kata_sandi: "password",
  grup: "groupName",
  "grup vpn": "groupName",
  grup_vpn: "groupName",
  group: "groupName",
  group_name: "groupName",
  groupname: "groupName",
  status: "status",
  aktif: "status",
  is_active: "status",
  max_sesi: "maxSessions",
  "max sesi": "maxSessions",
  "batas sesi": "maxSessions",
  batas_sesi: "maxSessions",
  max_sessions: "maxSessions",
  maxsessions: "maxSessions",
  mulai_ujian: "examStartAt",
  "mulai ujian": "examStartAt",
  waktu_mulai: "examStartAt",
  "waktu mulai": "examStartAt",
  exam_start_at: "examStartAt",
  examstartat: "examStartAt",
  selesai_ujian: "examEndAt",
  "selesai ujian": "examEndAt",
  waktu_selesai: "examEndAt",
  "waktu selesai": "examEndAt",
  exam_end_at: "examEndAt",
  examendat: "examEndAt",
};

const SCIENTIFIC_NOTATION_REGEX = /^[+-]?\d+(?:[.,]\d+)?[eE][+-]?\d+$/;
const ISO_DATE_TIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;
const ID_DATE_TIME_REGEX =
  /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2})(?::(\d{2}))?)?$/;

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

function isFormulaCellValue(value: ExcelJS.CellValue): boolean {
  if (typeof value !== "object" || value === null || value instanceof Date) {
    return false;
  }
  return "formula" in value || "sharedFormula" in value;
}

function extractRawText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((part) => part.text)
        .join("")
        .trim();
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
  }
  return "";
}

/**
 * Mengurai tanggal/waktu ke objek Date menggunakan zona waktu Asia/Jakarta (WIB, +07:00)
 * untuk input string tanpa offset timezone.
 */
function parseWibDateCell(
  value: ExcelJS.CellValue,
  fieldLabel: string,
): Result<Date | null, string> {
  if (value === null || value === undefined) {
    return ok(null);
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return err(`Format tanggal ${fieldLabel} tidak valid`);
    }
    return ok(value);
  }
  const text = extractRawText(value);
  if (text.length === 0) {
    return ok(null);
  }

  const isoMatch = ISO_DATE_TIME_REGEX.exec(text);
  if (isoMatch) {
    const [, year, month, day, hour = "00", minute = "00", second = "00"] =
      isoMatch;
    const date = new Date(
      `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`,
    );
    return Number.isNaN(date.getTime())
      ? err(`Tanggal ${fieldLabel} tidak valid: '${text}'`)
      : ok(date);
  }

  const idMatch = ID_DATE_TIME_REGEX.exec(text);
  if (idMatch) {
    const [, day, month, year, hour = "00", minute = "00", second = "00"] =
      idMatch;
    const date = new Date(
      `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`,
    );
    return Number.isNaN(date.getTime())
      ? err(`Tanggal ${fieldLabel} tidak valid: '${text}'`)
      : ok(date);
  }

  const fallback = new Date(text);
  if (!Number.isNaN(fallback.getTime()) && text.includes("T")) {
    return ok(fallback);
  }

  return err(
    `Format tanggal ${fieldLabel} harus YYYY-MM-DD, YYYY-MM-DD HH:mm, atau DD/MM/YYYY (WIB)`,
  );
}

function readUsernameCell(value: ExcelJS.CellValue, errors: string[]): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (isFormulaCellValue(value)) {
    errors.push("Kolom NIS tidak boleh berisi rumus/formula Excel");
    return "";
  }
  if (typeof value === "number") {
    const formatted = String(value);
    if (SCIENTIFIC_NOTATION_REGEX.test(formatted) || !Number.isInteger(value)) {
      errors.push(
        "NIS terdeteksi dalam format notasi ilmiah/angka desimal. Format kolom NIS sebagai Text (@) di Excel.",
      );
      return formatted;
    }
    return formatted;
  }
  const text = extractRawText(value);
  if (SCIENTIFIC_NOTATION_REGEX.test(text)) {
    errors.push(
      "NIS terdeteksi dalam format notasi ilmiah. Format kolom NIS sebagai Text (@) di Excel.",
    );
  }
  return text;
}

export class ExcelJsVpnAccountAdapter
  implements VpnAccountSpreadsheetInterface
{
  public async parseImportWorkbook(
    buffer: Buffer,
  ): Promise<Result<readonly ParsedVpnAccountImportRow[], AppError>> {
    const workbook = new ExcelJS.Workbook();
    try {
      const arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ) as ArrayBuffer;
      await workbook.xlsx.load(arrayBuffer);
    } catch {
      return err(
        new ValidationError(
          "File Excel corrupt, terproteksi password, atau tidak dapat dibaca",
        ),
      );
    }

    const worksheet =
      workbook.getWorksheet("Data Akun") ?? workbook.worksheets[0];
    if (!worksheet) {
      return err(
        new ValidationError("Workbook Excel tidak memiliki sheet data"),
      );
    }

    if (worksheet.actualColumnCount > VPN_IMPORT_MAX_COLUMNS) {
      return err(
        new ValidationError(
          `Jumlah kolom melebihi batas maksimal ${VPN_IMPORT_MAX_COLUMNS} kolom`,
        ),
      );
    }

    const headerRow = worksheet.getRow(1);
    const columnMap = new Map<CanonicalColumnKey, number>();

    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      if (colNumber > VPN_IMPORT_MAX_COLUMNS) {
        return;
      }
      const normalized = normalizeHeader(extractRawText(cell.value));
      if (!normalized || FORBIDDEN_KEYS.has(normalized)) {
        return;
      }
      const canonical = HEADER_ALIASES[normalized];
      if (canonical && !columnMap.has(canonical)) {
        columnMap.set(canonical, colNumber);
      }
    });

    if (!columnMap.has("username") || !columnMap.has("fullName")) {
      return err(
        new ValidationError(
          "Header wajib 'nis' dan 'nama_lengkap' tidak ditemukan pada baris pertama sheet",
        ),
      );
    }

    const rows: ParsedVpnAccountImportRow[] = [];

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const getVal = (key: CanonicalColumnKey): ExcelJS.CellValue => {
        const col = columnMap.get(key);
        return col ? row.getCell(col).value : null;
      };

      const rawVals: readonly ExcelJS.CellValue[] = [
        getVal("username"),
        getVal("fullName"),
        getVal("password"),
        getVal("groupName"),
        getVal("status"),
        getVal("maxSessions"),
        getVal("examStartAt"),
        getVal("examEndAt"),
      ];

      const isRowEmpty = rawVals.every(
        (cellVal) =>
          extractRawText(cellVal).length === 0 && !isFormulaCellValue(cellVal),
      );
      if (isRowEmpty) {
        continue;
      }

      if (rows.length >= VPN_IMPORT_MAX_ROWS) {
        return err(
          new ValidationError(
            `Jumlah baris data melebihi batas maksimal ${VPN_IMPORT_MAX_ROWS} baris per upload`,
          ),
        );
      }

      const rowErrors: string[] = [];

      const checkFormula = (key: CanonicalColumnKey, label: string): void => {
        const value = getVal(key);
        if (isFormulaCellValue(value)) {
          rowErrors.push(
            `Kolom ${label} tidak boleh berisi rumus/formula Excel`,
          );
        }
      };

      const rawUsername = readUsernameCell(getVal("username"), rowErrors);
      checkFormula("fullName", "nama_lengkap");
      checkFormula("password", "password");
      checkFormula("groupName", "grup_vpn");
      checkFormula("status", "status");
      checkFormula("maxSessions", "max_sesi");
      checkFormula("examStartAt", "mulai_ujian");
      checkFormula("examEndAt", "selesai_ujian");

      const startResult = parseWibDateCell(
        getVal("examStartAt"),
        "mulai_ujian",
      );
      if (startResult.isErr) {
        rowErrors.push(startResult.error);
      }
      const endResult = parseWibDateCell(getVal("examEndAt"), "selesai_ujian");
      if (endResult.isErr) {
        rowErrors.push(endResult.error);
      }

      rows.push({
        rowNumber,
        rawUsername,
        rawFullName: extractRawText(getVal("fullName")),
        rawPassword: extractRawText(getVal("password")),
        rawGroupName: extractRawText(getVal("groupName")),
        rawStatus: extractRawText(getVal("status")),
        rawMaxSessions: extractRawText(getVal("maxSessions")),
        rawExamStartAt: extractRawText(getVal("examStartAt")),
        rawExamEndAt: extractRawText(getVal("examEndAt")),
        examStartAt: startResult.isOk ? startResult.value : null,
        examEndAt: endResult.isOk ? endResult.value : null,
        errors: rowErrors,
      });
    }

    if (rows.length === 0) {
      return err(
        new ValidationError(
          "Tidak ada baris data yang dapat diproses pada file Excel",
        ),
      );
    }

    return ok(rows);
  }

  public async buildTemplateWorkbook(
    groups: readonly VpnAccountImportGroupRef[],
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "SMPN 29 VPN Management";
    workbook.created = new Date();

    const dataSheet = workbook.addWorksheet("Data Akun");
    dataSheet.columns = [
      { header: "nis", key: "nis", width: 18, style: { numFmt: "@" } },
      { header: "nama_lengkap", key: "nama_lengkap", width: 28 },
      {
        header: "password",
        key: "password",
        width: 20,
        style: { numFmt: "@" },
      },
      { header: "grup_vpn", key: "grup_vpn", width: 18 },
      { header: "status", key: "status", width: 14 },
      { header: "max_sesi", key: "max_sesi", width: 12 },
      { header: "mulai_ujian", key: "mulai_ujian", width: 22 },
      { header: "selesai_ujian", key: "selesai_ujian", width: 22 },
    ];

    const headerRow = dataSheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F766E" },
    };

    const defaultGroup = groups[0]?.name ?? "siswa_vpn";
    dataSheet.addRow({
      nis: "20260001",
      nama_lengkap: "Contoh Siswa Satu",
      password: "GantiPassword123!",
      grup_vpn: sanitizeFormulaCell(defaultGroup),
      status: "AKTIF",
      max_sesi: 1,
      mulai_ujian: "2026-05-10 07:00",
      selesai_ujian: "2026-05-10 12:00",
    });

    const guideSheet = workbook.addWorksheet("Petunjuk & Referensi");
    guideSheet.columns = [
      { header: "Kolom", key: "col", width: 18 },
      { header: "Wajib?", key: "required", width: 14 },
      { header: "Aturan & Format", key: "rule", width: 52 },
      { header: "Contoh", key: "example", width: 24 },
    ];

    const guideHeader = guideSheet.getRow(1);
    guideHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
    guideHeader.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F172A" },
    };

    const guideRows = [
      {
        col: "nis",
        required: "Wajib",
        rule: "Format Text (@), 4–20 digit angka tanpa spasi / notasi ilmiah",
        example: "20260001",
      },
      {
        col: "nama_lengkap",
        required: "Wajib",
        rule: "2–120 karakter",
        example: "Budi Santoso",
      },
      {
        col: "password",
        required: "Wajib (CREATE)",
        rule: "Format Text (@), 4–128 karakter. Saat UPDATE, kosong = password lama tidak berubah.",
        example: "Ujian2026!",
      },
      {
        col: "grup_vpn",
        required: "Opsional",
        rule: `Default '${defaultGroup}'. Harus cocok dengan tabel Referensi Grup di bawah.`,
        example: sanitizeFormulaCell(defaultGroup),
      },
      {
        col: "status",
        required: "Opsional",
        rule: "AKTIF atau NONAKTIF (default AKTIF)",
        example: "AKTIF",
      },
      {
        col: "max_sesi",
        required: "Opsional",
        rule: "Angka bulat 1–5 (default mengikuti grup)",
        example: "1",
      },
      {
        col: "mulai_ujian",
        required: "Opsional",
        rule: "Format YYYY-MM-DD HH:mm atau DD/MM/YYYY (WIB)",
        example: "2026-05-10 07:00",
      },
      {
        col: "selesai_ujian",
        required: "Opsional",
        rule: "Format YYYY-MM-DD HH:mm atau DD/MM/YYYY (WIB), wajib > mulai_ujian",
        example: "2026-05-10 12:00",
      },
    ];
    guideSheet.addRows(guideRows);

    guideSheet.addRow({});
    const groupTitleRow = guideSheet.addRow({
      col: "Daftar Grup VPN Aktif",
      required: "Max Sesi",
      rule: "Deskripsi",
      example: "",
    });
    groupTitleRow.font = { bold: true };

    for (const group of groups) {
      guideSheet.addRow({
        col: sanitizeFormulaCell(group.name),
        required: group.defaultMaxSessions,
        rule: sanitizeFormulaCell(group.description ?? "-"),
        example: "",
      });
    }

    const groupNames = groups.map((group) =>
      sanitizeFormulaCell(group.name).replace(/"/g, ""),
    );
    const groupFormula =
      groupNames.length > 0 ? `"${groupNames.join(",")}"` : `"${defaultGroup}"`;

    for (let rowIdx = 2; rowIdx <= 201; rowIdx += 1) {
      dataSheet.getCell(`A${rowIdx}`).numFmt = "@";
      dataSheet.getCell(`C${rowIdx}`).numFmt = "@";
      dataSheet.getCell(`E${rowIdx}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"AKTIF,NONAKTIF"'],
      };
      if (groupFormula.length <= 255) {
        dataSheet.getCell(`D${rowIdx}`).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [groupFormula],
        };
      }
    }

    const output = await workbook.xlsx.writeBuffer();
    return Buffer.from(output);
  }
}
