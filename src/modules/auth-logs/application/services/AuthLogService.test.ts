import { describe, expect, it } from "vitest";
import { buildAuthLogWhereClause } from "@/modules/auth-logs/domain/builders/AuthLogQueryBuilder";
import { toAuthLogResponseDTO } from "@/modules/auth-logs/domain/mappers/AuthLogMapper";

describe("auth-logs query builder & mapper", () => {
  it("should apply search, reply status, and date range filters", () => {
    // Arrange
    const dateFrom = new Date("2026-12-22T00:00:00.000Z");
    const dateTo = new Date("2026-12-22T23:59:59.000Z");

    // Act
    const where = buildAuthLogWhereClause({
      search: "20260001",
      reply: "Access-Reject",
      dateFrom,
      dateTo,
    });

    // Assert
    expect(where.reply).toBe("Access-Reject");
    expect(where.username?.contains).toBe("20260001");
    expect(where.authDate?.gte).toEqual(dateFrom);
    expect(where.authDate?.lte).toEqual(dateTo);
  });

  it("should mark Access-Accept as accepted and Access-Reject as rejected", () => {
    // Arrange
    const base = {
      id: BigInt(1),
      username: "20260001",
      calledStationId: null,
      callingStationId: "114.124.1.10",
      authDate: new Date("2026-12-22T01:00:00.000Z"),
    };

    // Act
    const acceptDto = toAuthLogResponseDTO({ ...base, reply: "Access-Accept" });
    const rejectDto = toAuthLogResponseDTO({ ...base, reply: "Access-Reject" });

    // Assert
    expect(acceptDto.isAccepted).toBe(true);
    expect(rejectDto.isAccepted).toBe(false);
  });
});
