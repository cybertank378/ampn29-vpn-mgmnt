import { describe, expect, it, vi } from "vitest";
import writeXlsxFile, { type Row } from "write-excel-file/node";
import { computeNtPassword } from "@/libs/ntHash";
import { ImportVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/ImportVpnAccountsUseCase";
import type { VpnAccountRecord } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountRepositoryInterface } from "@/modules/vpn-accounts/domain/interfaces/VpnAccountInterfaces";
import { ExcelJsVpnAccountAdapter } from "@/modules/vpn-accounts/infrastructure/spreadsheet/ExcelJsVpnAccountAdapter";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

function makeExisting(username: string): VpnAccountRecord {
  const now = new Date("2026-05-01T00:00:00.000Z");
  return {
    id: BigInt(10),
    username,
    fullName: "Nama Lama",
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
    version: 3,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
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

describe("ImportVpnAccountsUseCase", () => {
  it("mode UPDATE tidak menimpa password lama saat kolom password kosong dan mendukung autoGeneratePassword saat CREATE", async () => {
    // Arrange
    const buffer = await createSampleBuffer([
      ["nis", "nama_lengkap", "password", "grup_vpn"],
      ["20260001", "Baru Auto Pass", "", "siswa_vpn"],
      ["20260002", "Nama Diperbarui", "", "siswa_vpn"],
    ]);

    const createSpy = vi.fn(async (data) => ({
      ...makeExisting(data.username),
      ntPassword: data.ntPassword,
    }));
    const updateSpy = vi.fn(async (_id, _version, data) => ({
      ...makeExisting("20260002"),
      fullName: data.fullName ?? "Nama Lama",
    }));

    const accountRepo: VpnAccountRepositoryInterface = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByUsername: vi.fn(async (username: string) =>
        username === "20260002" ? makeExisting("20260002") : null,
      ),
      create: createSpy,
      updateWithVersion: updateSpy,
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

    const useCase = new ImportVpnAccountsUseCase(
      new ExcelJsVpnAccountAdapter(),
      accountRepo,
      groupRepo,
    );

    // Act
    const result = await useCase.execute({
      fileName: "update.xlsx",
      fileSize: buffer.length,
      fileBuffer: buffer,
      duplicateMode: "UPDATE",
      autoGeneratePassword: true,
    });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.summary.createdCount).toBe(1);
      expect(result.value.summary.updatedCount).toBe(1);
      expect(result.value.generatedCredentials).toHaveLength(1);
      const generated = result.value.generatedCredentials[0]?.temporaryPassword;
      expect(generated).toBeTruthy();
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "20260001",
          ntPassword: computeNtPassword(generated ?? ""),
        }),
      );
      expect(updateSpy).toHaveBeenCalledTimes(1);
      const updatePayload = updateSpy.mock.calls[0]?.[2];
      expect(updatePayload).not.toHaveProperty("ntPassword");
    }
  });

  it("menolak commit apabila expectedFileSha256 tidak cocok dengan file yang dikirim", async () => {
    // Arrange
    const buffer = await createSampleBuffer([
      ["nis", "nama_lengkap", "password"],
      ["20260001", "Siswa", "Pass1234"],
    ]);

    const useCase = new ImportVpnAccountsUseCase(
      new ExcelJsVpnAccountAdapter(),
      {} as VpnAccountRepositoryInterface,
      {} as VpnGroupRepositoryInterface,
    );

    // Act
    const result = await useCase.execute({
      fileName: "ubah.xlsx",
      fileSize: buffer.length,
      fileBuffer: buffer,
      duplicateMode: "SKIP",
      autoGeneratePassword: false,
      expectedFileSha256: "a".repeat(64),
    });

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(409);
    }
  });
});
