import { describe, expect, it, vi } from "vitest";
import { VpnGroupService } from "@/modules/vpn-groups/application/services/VpnGroupService";
import { VpnGroupEntity } from "@/modules/vpn-groups/domain/entities/VpnGroupEntity";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

describe("VpnGroupEntity & VpnGroupService", () => {
  it("should reject defaultMaxSessions outside 1-5", () => {
    // Arrange
    const input = { name: "siswa_ujian", defaultMaxSessions: 6 };

    // Act
    const result = VpnGroupEntity.validateCreate(input);

    // Assert
    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error.statusCode).toBe(422);
    }
  });

  it("should create vpn group with normalized lowercase name", async () => {
    // Arrange
    const repo: VpnGroupRepositoryInterface = {
      list: vi.fn(),
      findById: vi.fn(),
      findByName: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (data) => ({
        id: 1,
        name: data.name,
        description: data.description ?? null,
        defaultMaxSessions: data.defaultMaxSessions,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      update: vi.fn(),
      delete: vi.fn(),
    };
    const service = new VpnGroupService(repo);

    // Act
    const result = await service.create({
      name: "Siswa_Ujian",
      defaultMaxSessions: 1,
    });

    // Assert
    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value.name).toBe("siswa_ujian");
    }
  });
});
