import { describe, expect, it } from "vitest";
import {
  getActiveAccountRatioPercent,
  getPoolUtilizationTone,
} from "@/app/(protected)/dashboard/components/dashboardHelpers";

describe("dashboardHelpers", () => {
  it("should map pool utilization percentage to semantic tones", () => {
    // Arrange & Act
    const low = getPoolUtilizationTone(30);
    const medium = getPoolUtilizationTone(70);
    const high = getPoolUtilizationTone(90);

    // Assert
    expect(low).toBe("emerald");
    expect(medium).toBe("amber");
    expect(high).toBe("rose");
  });

  it("should calculate active account ratio safely including zero total", () => {
    // Arrange
    const empty = {
      total: 0,
      active: 0,
      inactive: 0,
      scheduled: 0,
      deleted: 0,
    };
    const populated = {
      total: 200,
      active: 150,
      inactive: 50,
      scheduled: 20,
      deleted: 5,
    };

    // Act
    const zeroRatio = getActiveAccountRatioPercent(empty);
    const normalRatio = getActiveAccountRatioPercent(populated);

    // Assert
    expect(zeroRatio).toBe(0);
    expect(normalRatio).toBe(75);
  });
});
