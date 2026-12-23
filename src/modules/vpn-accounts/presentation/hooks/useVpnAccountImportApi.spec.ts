import { describe, expect, it } from "vitest";
import {
  buildCredentialsCsv,
  buildFailuresCsv,
} from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountImportApi";

describe("useVpnAccountImportApi CSV helpers", () => {
  it("positive: menghasilkan CSV laporan gagal dengan UTF-8 BOM dan menetralkan formula injection", () => {
    // Arrange
    const failures = [
      {
        rowNumber: 3,
        username: "20260002",
        fullName: "=cmd|' /C calc'!A0",
        groupName: "siswa_vpn",
        reason: 'Grup "asing", tidak ada',
      },
    ];

    // Act
    const csv = buildFailuresCsv(failures);

    // Assert
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=cmd|' /C calc'!A0");
    expect(csv).toContain('"Grup ""asing"", tidak ada"');
  });

  it("positive: menghasilkan CSV kredensial sementara dengan header yang benar", () => {
    // Arrange
    const creds = [
      {
        rowNumber: 7,
        username: "20260006",
        fullName: "Putri Amelia",
        groupName: "siswa_vpn",
        temporaryPassword: "SafeTempPassword1!",
      },
    ];

    // Act
    const csv = buildCredentialsCsv(creds);

    // Assert
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Password Sementara");
    expect(csv).toContain("SafeTempPassword1!");
  });

  it("negative: tetap menghasilkan baris header saat array kosong", () => {
    // Arrange
    const emptyFailures = [] as const;

    // Act
    const csv = buildFailuresCsv(emptyFailures);

    // Assert
    expect(csv).toBe(
      "\uFEFFBaris Excel,NIS,Nama Lengkap,Grup VPN,Alasan Gagal",
    );
  });
});
