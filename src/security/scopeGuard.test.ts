import { describe, expect, it } from "vitest";
import type { AuthContext } from "@/security/AuthContext";
import {
  enforceClassroomScope,
  getScopedClassroomFilter,
} from "@/security/scopeGuard";

describe("scopeGuard", () => {
  const superAdmin: AuthContext = {
    userId: 1,
    username: "admin_it",
    email: "admin@smpn29jkt.sch.id",
    fullName: "Super Admin",
    role: "SUPER_ADMIN",
    classroomId: null,
  };

  const proktor: AuthContext = {
    userId: 2,
    username: "proktor_1",
    email: "proktor@smpn29jkt.sch.id",
    fullName: "Proktor",
    role: "PROKTOR_UJIAN",
    classroomId: null,
  };

  const pengawas9A: AuthContext = {
    userId: 3,
    username: "pengawas_9a",
    email: "pengawas9a@smpn29jkt.sch.id",
    fullName: "Pengawas 9A",
    role: "PENGAWAS",
    classroomId: 9,
  };

  it("should allow SUPER_ADMIN and PROKTOR_UJIAN across all classrooms", () => {
    // Arrange & Act
    const adminResult = enforceClassroomScope(superAdmin, 12);
    const proktorResult = enforceClassroomScope(proktor, 12);

    // Assert
    expect(adminResult.isOk).toBe(true);
    expect(proktorResult.isOk).toBe(true);
  });

  it("should allow PENGAWAS only within assigned classroomId", () => {
    // Arrange & Act
    const sameClass = enforceClassroomScope(pengawas9A, 9);
    const otherClass = enforceClassroomScope(pengawas9A, 10);

    // Assert
    expect(sameClass.isOk).toBe(true);
    expect(otherClass.isErr).toBe(true);
    if (otherClass.isErr) {
      expect(otherClass.error.statusCode).toBe(403);
    }
  });

  it("should enforce classroom filter for PENGAWAS query", () => {
    // Arrange & Act
    const defaultFilter = getScopedClassroomFilter(pengawas9A);
    const forbiddenFilter = getScopedClassroomFilter(pengawas9A, 10);

    // Assert
    expect(defaultFilter.isOk).toBe(true);
    expect(defaultFilter.unwrapOr(undefined)).toBe(9);
    expect(forbiddenFilter.isErr).toBe(true);
  });
});
