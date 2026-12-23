import { describe, expect, it } from "vitest";
import {
  sanitizeFormulaCell,
  sanitizeImportFileName,
  vpnAccountImportOptionsSchema,
} from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";

describe("vpnAccountImport.validator", () => {
  it("positive: menerima opsi SKIP/UPDATE dan konversi autoGeneratePassword", () => {
    // Arrange
    const raw = {
      duplicateMode: "UPDATE",
      autoGeneratePassword: "true",
      expectedFileSha256: "a".repeat(64),
    };

    // Act
    const result = vpnAccountImportOptionsSchema.safeParse(raw);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.duplicateMode).toBe("UPDATE");
      expect(result.data.autoGeneratePassword).toBe(true);
    }
  });

  it("negative: menolak duplicateMode tidak valid dan hash SHA-256 salah panjang", () => {
    // Arrange
    const badMode = { duplicateMode: "OVERWRITE" };
    const badHash = { expectedFileSha256: "abc123" };

    // Act
    const r1 = vpnAccountImportOptionsSchema.safeParse(badMode);
    const r2 = vpnAccountImportOptionsSchema.safeParse(badHash);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });

  it("positive: membersihkan path traversal pada nama file dan menetralkan formula injection", () => {
    // Arrange
    const maliciousFile = "../../etc/passwd;siswa ujian.xlsx";
    const formulaValue = '=HYPERLINK("http://evil")';

    // Act
    const safeName = sanitizeImportFileName(maliciousFile);
    const safeCell = sanitizeFormulaCell(formulaValue);

    // Assert
    expect(safeName).not.toContain("..");
    expect(safeName).not.toContain("/");
    expect(safeName).toMatch(/\.xlsx$/);
    expect(safeCell.startsWith("'=")).toBe(true);
  });
});
