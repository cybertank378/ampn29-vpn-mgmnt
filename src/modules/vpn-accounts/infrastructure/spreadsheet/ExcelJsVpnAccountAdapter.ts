import readXlsxFile, { type CellValue, type Sheet } from "read-excel-file/node";
import writeXlsxFile, { type Row } from "write-excel-file/node";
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

function extractRawText(value: CellValue | null | undefined): string {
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
  return "";
}

function isFormulaText(value: CellValue | null | undefined): boolean {
  if (typeof value !== "string") {
    return false;
  }
  return value.trim().startsWith("=");
}

/**
 * Mengurai tanggal/waktu ke objek Date menggunakan zona waktu Asia/Jakarta (WIB, +07:00)
 * untuk input string tanpa offset timezone.
 */
function parseWibDateCell(
  value: CellValue | null | undefined,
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

function readUsernameCell(
  value: CellValue | null | undefined,
  errors: string[],
): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (isFormulaText(value)) {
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
    let sheets: Sheet[];
    try {
      sheets = await readXlsxFile(buffer);
    } catch {
      return err(
        new ValidationError(
          "File Excel corrupt, terproteksi password, atau tidak dapat dibaca",
        ),
      );
    }

    const sheet =
      sheets.find((item) => item.sheet === "Data Akun") ?? sheets[0];
    if (!sheet || sheet.data.length === 0) {
      return err(
        new ValidationError("Workbook Excel tidak memiliki sheet data"),
      );
    }

    const headerRow = sheet.data[0] ?? [];
    if (headerRow.length > VPN_IMPORT_MAX_COLUMNS) {
      return err(
        new ValidationError(
          `Jumlah kolom melebihi batas maksimal ${VPN_IMPORT_MAX_COLUMNS} kolom`,
        ),
      );
    }

    const columnMap = new Map<CanonicalColumnKey, number>();
    headerRow.forEach((cellVal, colIndex) => {
      if (colIndex >= VPN_IMPORT_MAX_COLUMNS) {
        return;
      }
      const normalized = normalizeHeader(extractRawText(cellVal));
      if (!normalized || FORBIDDEN_KEYS.has(normalized)) {
        return;
      }
      const canonical = HEADER_ALIASES[normalized];
      if (canonical && !columnMap.has(canonical)) {
        columnMap.set(canonical, colIndex);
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

    for (let rowIndex = 1; rowIndex < sheet.data.length; rowIndex += 1) {
      const row = sheet.data[rowIndex] ?? [];
      const rowNumber = rowIndex + 1;
      const getVal = (
        key: CanonicalColumnKey,
      ): CellValue | null | undefined => {
        const col = columnMap.get(key);
        return col === undefined ? undefined : row[col];
      };

      const rawVals: readonly (CellValue | null | undefined)[] = [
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
        (cellVal) => extractRawText(cellVal).length === 0,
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
        if (isFormulaText(getVal(key))) {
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
    const defaultGroup = groups[0]?.name ?? "siswa_vpn";
    const headerStyle = {
      fontWeight: "bold" as const,
      color: "#FFFFFF",
      backgroundColor: "#0F766E",
    };
    const guideHeaderStyle = {
      fontWeight: "bold" as const,
      color: "#FFFFFF",
      backgroundColor: "#0F172A",
    };

    const dataRows: Row[] = [
      [
        { value: "nis", type: String, ...headerStyle },
        { value: "nama_lengkap", type: String, ...headerStyle },
        { value: "password", type: String, ...headerStyle },
        { value: "grup_vpn", type: String, ...headerStyle },
        { value: "status", type: String, ...headerStyle },
        { value: "max_sesi", type: String, ...headerStyle },
        { value: "mulai_ujian", type: String, ...headerStyle },
        { value: "selesai_ujian", type: String, ...headerStyle },
      ],
      [
        { value: "20260001", type: String, format: "@" },
        { value: "Contoh Siswa Satu", type: String },
        { value: "GantiPassword123!", type: String, format: "@" },
        { value: sanitizeFormulaCell(defaultGroup), type: String },
        { value: "AKTIF", type: String },
        { value: 1, type: Number },
        { value: "2026-05-10 07:00", type: String },
        { value: "2026-05-10 12:00", type: String },
      ],
    ];

    const guideRows: Row[] = [
      [
        { value: "Kolom", type: String, ...guideHeaderStyle },
        { value: "Wajib?", type: String, ...guideHeaderStyle },
        { value: "Aturan & Format", type: String, ...guideHeaderStyle },
        { value: "Contoh", type: String, ...guideHeaderStyle },
      ],
      [
        { value: "nis", type: String },
        { value: "Wajib", type: String },
        {
          value:
            "Format Text (@), 4–20 digit angka tanpa spasi / notasi ilmiah",
          type: String,
        },
        { value: "20260001", type: String },
      ],
      [
        { value: "nama_lengkap", type: String },
        { value: "Wajib", type: String },
        { value: "2–120 karakter", type: String },
        { value: "Budi Santoso", type: String },
      ],
      [
        { value: "password", type: String },
        { value: "Wajib (CREATE)", type: String },
        {
          value:
            "Format Text (@), 4–128 karakter. Saat UPDATE, kosong = tidak berubah.",
          type: String,
        },
        { value: "Ujian2026!", type: String },
      ],
      [
        { value: "grup_vpn", type: String },
        { value: "Opsional", type: String },
        {
          value: `Default '${defaultGroup}'. Harus cocok dengan tabel Referensi Grup di bawah.`,
          type: String,
        },
        { value: sanitizeFormulaCell(defaultGroup), type: String },
      ],
      [
        { value: "status", type: String },
        { value: "Opsional", type: String },
        { value: "AKTIF atau NONAKTIF (default AKTIF)", type: String },
        { value: "AKTIF", type: String },
      ],
      [
        { value: "max_sesi", type: String },
        { value: "Opsional", type: String },
        { value: "Angka bulat 1–5 (default mengikuti grup)", type: String },
        { value: "1", type: String },
      ],
      [
        { value: "mulai_ujian", type: String },
        { value: "Opsional", type: String },
        { value: "YYYY-MM-DD HH:mm atau DD/MM/YYYY (WIB)", type: String },
        { value: "2026-05-10 07:00", type: String },
      ],
      [
        { value: "selesai_ujian", type: String },
        { value: "Opsional", type: String },
        {
          value: "YYYY-MM-DD HH:mm atau DD/MM/YYYY (WIB), wajib > mulai_ujian",
          type: String,
        },
        { value: "2026-05-10 12:00", type: String },
      ],
      [],
      [
        {
          value: "Daftar Grup VPN Aktif",
          type: String,
          fontWeight: "bold",
        },
        { value: "Max Sesi", type: String, fontWeight: "bold" },
        { value: "Deskripsi", type: String, fontWeight: "bold" },
        { value: "", type: String },
      ],
      ...groups.map<Row>((group) => [
        { value: sanitizeFormulaCell(group.name), type: String },
        { value: group.defaultMaxSessions, type: Number },
        { value: sanitizeFormulaCell(group.description ?? "-"), type: String },
        { value: "", type: String },
      ]),
    ];

    return writeXlsxFile([
      {
        sheet: "Data Akun",
        data: dataRows,
        columns: [
          { width: 18 },
          { width: 28 },
          { width: 20 },
          { width: 18 },
          { width: 14 },
          { width: 12 },
          { width: 22 },
          { width: 22 },
        ],
      },
      {
        sheet: "Petunjuk & Referensi",
        data: guideRows,
        columns: [{ width: 22 }, { width: 16 }, { width: 52 }, { width: 24 }],
      },
    ]).toBuffer();
  }
}
