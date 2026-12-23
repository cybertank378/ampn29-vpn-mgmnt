import { describe, expect, it } from "vitest";
import {
  createVpnGroupSchema,
  updateVpnGroupSchema,
} from "@/modules/vpn-groups/infrastructure/validators/vpn-group.validator";

describe("vpn-group.validator", () => {
  it("positive: menerima pembuatan grup VPN valid dengan batas sesi 1-5", () => {
    // Arrange
    const payload = {
      name: "siswa_vpn",
      description: "Grup default siswa ujian",
      defaultMaxSessions: 2,
    };

    // Act
    const result = createVpnGroupSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
  });

  it("positive: menerima update parsial pada updateVpnGroupSchema", () => {
    // Arrange
    const payload = { defaultMaxSessions: 5 };

    // Act
    const result = updateVpnGroupSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(true);
  });

  it("negative: menolak batas sesi di luar rentang 1-5", () => {
    // Arrange
    const tooLow = { name: "siswa_vpn", defaultMaxSessions: 0 };
    const tooHigh = { name: "siswa_vpn", defaultMaxSessions: 6 };

    // Act
    const r1 = createVpnGroupSchema.safeParse(tooLow);
    const r2 = createVpnGroupSchema.safeParse(tooHigh);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });

  it("negative: menolak nama grup berisi spasi atau simbol terlarang", () => {
    // Arrange
    const payload = { name: "siswa ujian!", defaultMaxSessions: 1 };

    // Act
    const result = createVpnGroupSchema.safeParse(payload);

    // Assert
    expect(result.success).toBe(false);
  });
});
