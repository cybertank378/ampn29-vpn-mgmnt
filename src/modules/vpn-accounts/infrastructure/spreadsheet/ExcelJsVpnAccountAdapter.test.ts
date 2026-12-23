import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { VPN_IMPORT_MAX_ROWS } from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { ExcelJsVpnAccountAdapter } from "@/modules/vpn-accounts/infrastructure/spreadsheet/ExcelJsVpnAccountAdapter";
import { sanitizeFormulaCell } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";

async function buildWorkbookBuffer(
  rows: readonly (readonly unknown[])[],
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Data Akun");
  for (const row of rows) {
    ws.addRow([...row]);
  }
  const output = await wb.xlsx.writeBuffer();
  return Buffer.from(output);
}

describe("ExcelJsVpnAccountAdapter", () => {
  const adapter = new ExcelJsVpnAccountAdapter();

  it("membaca baris valid dengan header case-insensitive dan melewati baris kosong", async () => {
    // Arrange
    const buffer = await buildWorkbookBuffer([
      ["  NIS  ", "Nama Lengkap", "Password", "Grup VPN", "Mulai Ujian"],
      ["00260001", "Ani Wijaya", "Pass1234", "siswa_vpn", "2026-05-10 07:00"],
      ["", "", "", "", ""],
      ["20260002", "Budi Santoso", "Pass5678", "siswa_vpn", "11/05/2026 08:30"],
    ]);

    // Act
    const result = await adapter.parseImportWorkbook(buffer);

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value).toHaveLength(2);
      expect(result.value[0]?.rawUsername).toBe("00260001");
      expect(result.value[0]?.examStartAt?.toISOString()).toBe(
        "2026-05-10T00:00:00.000Z",
      );
      expect(result.value[1]?.rowNumber).toBe(4);
      expect(result.value[1]?.examStartAt?.toISOString()).toBe(
        "2026-05-11T01:30:00.000Z",
      );
    }
  });

  it("menolak NIS berformat notasi ilmiah dan cell berisi formula", async () => {
    // Arrange
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Data Akun");
    ws.addRow(["nis", "nama_lengkap", "password"]);
    ws.addRow(["1.23E+09", "Siswa Ilmiah", "Pass1234"]);
    ws.addRow(["20260009", { formula: "1+1" }, "Pass1234"]);
    const buffer = Buffer.from(await wb.xlsx.writeBuffer());

    // Act
    const result = await adapter.parseImportWorkbook(buffer);

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value[0]?.errors.join(" ")).toContain("notasi ilmiah");
      expect(result.value[1]?.errors.join(" ")).toContain("formula");
    }
  });

  it("mengabaikan header berbahaya (__proto__, constructor, prototype)", async () => {
    // Arrange
    const buffer = await buildWorkbookBuffer([
      ["__proto__", "constructor", "prototype", "nis", "nama_lengkap"],
      ["bad", "bad", "bad", "20260010", "Citra Lestari"],
    ]);

    // Act
    const result = await adapter.parseImportWorkbook(buffer);

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]?.rawUsername).toBe("20260010");
    }
  });

  it("menolak workbook melebihi batas maksimal baris", async () => {
    // Arrange
    const dataRows: unknown[][] = [["nis", "nama_lengkap"]];
    for (let i = 1; i <= VPN_IMPORT_MAX_ROWS + 1; i += 1) {
      dataRows.push([String(20260000 + i), `Siswa ${i}`]);
    }
    const buffer = await buildWorkbookBuffer(dataRows);

    // Act
    const result = await adapter.parseImportWorkbook(buffer);

    // Assert
    expect(result.isErr).toBe(true);
  });

  it("membuat template .xlsx dengan dua sheet dan menetralkan formula injection", async () => {
    // Arrange
    const groups = [
      {
        id: 1,
        name: "siswa_vpn",
        description: "=HYPERLINK('http://evil')",
        defaultMaxSessions: 1,
      },
    ];

    // Act
    const templateBuffer = await adapter.buildTemplateWorkbook(groups);
    const wb = new ExcelJS.Workbook();
    const arrayBuffer = templateBuffer.buffer.slice(
      templateBuffer.byteOffset,
      templateBuffer.byteOffset + templateBuffer.byteLength,
    ) as ArrayBuffer;
    await wb.xlsx.load(arrayBuffer);

    // Assert
    expect(wb.getWorksheet("Data Akun")).toBeDefined();
    expect(wb.getWorksheet("Petunjuk & Referensi")).toBeDefined();
    expect(sanitizeFormulaCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeFormulaCell("+cmd")).toBe("'+cmd");
    expect(sanitizeFormulaCell("normal")).toBe("normal");
  });
});
