import { describe, expect, it, vi } from "vitest";
import writeXlsxFile, { type Row } from "write-excel-file/node";
import { PreviewVpnAccountImportUseCase } from "@/modules/vpn-accounts/application/usecases/PreviewVpnAccountImportUseCase";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { ExcelJsVpnAccountAdapter } from "@/modules/vpn-accounts/infrastructure/spreadsheet/ExcelJsVpnAccountAdapter";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

function makeAccount(
  overrides: Partial<VpnAccountRecord> & { readonly username: string },
): VpnAccountRecord {
  const now = new Date("2026-05-01T00:00:00.000Z");
  return {
    id: BigInt(1),
    fullName: "Existing Siswa",
    ntPassword: "0CB6948805F797BF2A82807973B89537",
    groupName: "siswa_vpn",
    groupId: 1,
    isActive: true,
    isAutoBlocked: false,
    blockReason: null,
    blockedAt: null,
    violationCount: 0,
    lastUnblockedAt: null,
    maxSessions: 1,
    examStartAt: null,
    examEndAt: null,
    version: 1,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

async function createSampleBuffer(
  rows: readonly (readonly string[])[],
): Promise<Buffer> {
  const sheetRows: Row[] = rows.map((row) =>
    row.map((cell) => ({ value: cell, type: String })),
  );
  return writeXlsxFile(sheetRows, { sheet: "Data Akun" }).toBuffer();
}

describe("PreviewVpnAccountImportUseCase", () => {
  it("mendeteksi duplikat internal, existing aktif, soft-deleted, dan grup tidak ditemukan tanpa menulis DB", async () => {
    // Arrange
    const buffer = await createSampleBuffer([
      ["nis", "nama_lengkap", "password", "grup_vpn"],
      ["20260001", "Baru Valid", "Pass1234", "siswa_vpn"],
      ["20260001", "Duplikat Internal", "Pass1234", "siswa_vpn"],
      ["20260002", "Existing Aktif", "Pass1234", "siswa_vpn"],
      ["20260003", "Soft Deleted", "Pass1234", "siswa_vpn"],
      ["20260004", "Grup Salah", "Pass1234", "grup_asing"],
    ]);

    const accountRepo: VpnAccountRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByUsername: vi.fn(async (username: string) => {
        if (username === "20260002") {
          return makeAccount({ id: BigInt(2), username: "20260002" });
        }
        if (username === "20260003") {
          return makeAccount({
            id: BigInt(3),
            username: "20260003",
            deletedAt: new Date("2026-05-02T00:00:00.000Z"),
          });
        }
        return null;
      }),
      create: vi.fn(),
      updateWithVersion: vi.fn(),
      softDelete: vi.fn(),
      restore: vi.fn(),
      getSummary: vi.fn(),
    };

    const groupRepo: VpnGroupRepositoryInterface = {
      list: vi.fn(async () => [
        {
          id: 1,
          name: "siswa_vpn",
          description: "Siswa",
          defaultMaxSessions: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]),
      findById: vi.fn(),
      findByName: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    const useCase = new PreviewVpnAccountImportUseCase(
      new ExcelJsVpnAccountAdapter(),
      accountRepo,
      groupRepo,
    );

    // Act
    const result = await useCase.execute({
      fileName: "siswa.xlsx",
      fileSize: buffer.length,
      fileBuffer: buffer,
      duplicateMode: "SKIP",
      autoGeneratePassword: false,
    });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.summary.totalRows).toBe(5);
      expect(result.value.summary.createCount).toBe(1);
      expect(result.value.summary.skipCount).toBe(1);
      expect(result.value.summary.softDeletedConflictCount).toBe(1);
      expect(result.value.summary.errorCount).toBe(2);
      expect(JSON.stringify(result.value)).not.toContain("Pass1234");
    }
    expect(accountRepo.create).not.toHaveBeenCalled();
    expect(accountRepo.updateWithVersion).not.toHaveBeenCalled();
  });

  it("menolak file dengan magic bytes bukan ZIP OOXML (.xlsx)", async () => {
    // Arrange
    const fakeBuffer = Buffer.from("NOT_AN_XLSX_FILE");
    const useCase = new PreviewVpnAccountImportUseCase(
      new ExcelJsVpnAccountAdapter(),
      {} as VpnAccountRepositoryInterface,
      {} as VpnGroupRepositoryInterface,
    );

    // Act
    const result = await useCase.execute({
      fileName: "palsu.xlsx",
      fileSize: fakeBuffer.length,
      fileBuffer: fakeBuffer,
      duplicateMode: "SKIP",
      autoGeneratePassword: false,
    });

    // Assert
    expect(result.isErr).toBe(true);
  });
});
