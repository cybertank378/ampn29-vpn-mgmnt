import { describe, expect, it } from "vitest";
import {
  bulkUpdateScheduleSchema,
  createVpnAccountSchema,
  listVpnAccountsQuerySchema,
  updateVpnAccountSchema,
} from "@/modules/vpn-accounts/infrastructure/validators/vpnAccount.validator";

describe("vpnAccount.validator", () => {
  it("positive: menerima payload create akun VPN siswa valid", () => {
    // Arrange
    const payload = {
      username: "20260001",
      fullName: "Ahmad Pratama",
      plainPassword: "Password123!",
      groupName: "siswa_vpn",
      maxSessions: 1,
      examStartAt: "2026-05-10T00:00:00.000Z",
      examEndAt: "2026-05-10T05:00:00.000Z",
    };

    // Act
    const result = createVpnAccountSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
  });

  it("negative: menolak NIS non-numerik dan jadwal selesai <= mulai", () => {
    // Arrange
    const badNis = {
      username: "siswa_abc",
      fullName: "Siswa Uji",
      plainPassword: "Password123!",
    };
    const badSchedule = {
      username: "20260001",
      fullName: "Siswa Uji",
      plainPassword: "Password123!",
      examStartAt: "2026-05-10T05:00:00.000Z",
      examEndAt: "2026-05-10T04:00:00.000Z",
    };

    // Act
    const r1 = createVpnAccountSchema.safeParse(badNis);
    const r2 = createVpnAccountSchema.safeParse(badSchedule);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });

  it("negative: menolak update tanpa version positif", () => {
    // Arrange
    const missingVersion = { fullName: "Nama Baru" };
    const zeroVersion = { version: 0, fullName: "Nama Baru" };

    // Act
    const r1 = updateVpnAccountSchema.safeParse(missingVersion);
    const r2 = updateVpnAccountSchema.safeParse(zeroVersion);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });

  it("positive: mengonversi query boolean isActive dan includeDeleted dengan benar", () => {
    // Arrange
    const query = {
      page: "2",
      limit: "50",
      isActive: "true",
      includeDeleted: "false",
    };

    // Act
    const result = listVpnAccountsQuerySchema.safeParse(query);

    // Assert
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
      expect(result.data.limit).toBe(50);
      expect(result.data.isActive).toBe(true);
      expect(result.data.includeDeleted).toBe(false);
    }
  });

  it("positive: menerima bulkUpdateScheduleSchema tanpa batas (null) dan pengaktifan ulang", () => {
    // Arrange
    const payload = {
      ids: ["1", "2", "3"],
      examStartAt: null,
      examEndAt: null,
      isActive: true,
    };

    // Act
    const result = bulkUpdateScheduleSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
  });

  it("negative: menolak bulkUpdateScheduleSchema bila ids kosong atau selesai <= mulai", () => {
    // Arrange
    const emptyIds = { ids: [], examEndAt: null };
    const invalidWindow = {
      ids: ["1"],
      examStartAt: "2026-05-10T10:00:00.000Z",
      examEndAt: "2026-05-10T09:00:00.000Z",
    };

    // Act
    const r1 = bulkUpdateScheduleSchema.safeParse(emptyIds);
    const r2 = bulkUpdateScheduleSchema.safeParse(invalidWindow);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });
});
