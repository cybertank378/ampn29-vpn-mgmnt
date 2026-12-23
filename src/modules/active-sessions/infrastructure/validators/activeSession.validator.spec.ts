import { describe, expect, it } from "vitest";
import {
  forceCloseSessionSchema,
  listActiveSessionsQuerySchema,
} from "@/modules/active-sessions/infrastructure/validators/activeSession.validator";

describe("activeSession.validator", () => {
  it("positive: menerima query default activeOnly=true dan alasan force close opsional", () => {
    // Arrange
    const query = { search: "20260001", clientIp: "10.10.0.15" };
    const closePayload = { reason: "Sesi macet" };

    // Act
    const qResult = listActiveSessionsQuerySchema.safeParse(query);
    const cResult = forceCloseSessionSchema.safeParse(closePayload);

    // Assert
    expect(qResult.success).toBe(true);
    if (qResult.success) {
      expect(qResult.data.activeOnly).toBe(true);
      expect(qResult.data.page).toBe(1);
    }
    expect(cResult.success).toBe(true);
  });

  it("negative: menolak limit > 100 dan reason > 255 karakter", () => {
    // Arrange
    const badQuery = { limit: "500" };
    const badReason = { reason: "x".repeat(256) };

    // Act
    const r1 = listActiveSessionsQuerySchema.safeParse(badQuery);
    const r2 = forceCloseSessionSchema.safeParse(badReason);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });
});
