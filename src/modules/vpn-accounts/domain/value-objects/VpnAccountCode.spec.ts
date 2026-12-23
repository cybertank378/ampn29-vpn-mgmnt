import { describe, expect, it } from "vitest";
import { VpnAccountCode } from "@/modules/vpn-accounts/domain/value-objects/VpnAccountCode";

describe("VpnAccountCode", () => {
  it("positive: menerima NIS 4-20 digit termasuk leading zero", () => {
    // Arrange
    const raw = "  00260001  ";

    // Act
    const result = VpnAccountCode.create(raw);

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.value).toBe("00260001");
    }
  });

  it("negative: menolak NIS terlalu pendek, terlalu panjang, atau mengandung huruf/spasi", () => {
    // Arrange
    const cases = ["123", "1".repeat(21), "2026A001", "2026 0001", ""];

    // Act
    const results = cases.map((value) => VpnAccountCode.create(value));

    // Assert
    for (const res of results) {
      expect(res.isErr).toBe(true);
    }
  });
});
