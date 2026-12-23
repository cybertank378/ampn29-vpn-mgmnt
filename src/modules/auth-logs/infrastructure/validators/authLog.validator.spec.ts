import { describe, expect, it } from "vitest";
import {
  authLogsSummaryQuerySchema,
  listAuthLogsQuerySchema,
} from "@/modules/auth-logs/infrastructure/validators/authLog.validator";

describe("authLog.validator", () => {
  it("positive: menerima filter reply Access-Accept/Access-Reject dan rentang tanggal valid", () => {
    // Arrange
    const query = {
      search: "20260001",
      reply: "Access-Accept",
      dateFrom: "2026-05-01",
      dateTo: "2026-05-10",
    };

    // Act
    const listRes = listAuthLogsQuerySchema.safeParse(query);
    const sumRes = authLogsSummaryQuerySchema.safeParse(query);

    // Assert
    expect(listRes.success).toBe(true);
    expect(sumRes.success).toBe(true);
  });

  it("negative: menolak nilai reply di luar enum RADIUS dan tanggal tidak valid", () => {
    // Arrange
    const badReply = { reply: "Accept" };
    const badDate = { dateFrom: "bukan-tanggal" };

    // Act
    const r1 = listAuthLogsQuerySchema.safeParse(badReply);
    const r2 = authLogsSummaryQuerySchema.safeParse(badDate);

    // Assert
    expect(r1.success).toBe(false);
    expect(r2.success).toBe(false);
  });
});
