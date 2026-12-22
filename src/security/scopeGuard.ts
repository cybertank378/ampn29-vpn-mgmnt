import { err, ok, type Result } from "@/core/base/Result";
import { ForbiddenError } from "@/core/errors/AppError";
import type { AuthContext } from "@/security/AuthContext";

export function enforceClassroomScope(
  context: AuthContext,
  targetClassroomId: number | null | undefined,
): Result<true, ForbiddenError> {
  if (context.role === "SUPER_ADMIN" || context.role === "PROKTOR_UJIAN") {
    return ok(true);
  }

  if (context.classroomId === null) {
    return err(
      new ForbiddenError("Pengawas belum ditugaskan ke kelas mana pun"),
    );
  }

  if (
    targetClassroomId === null ||
    targetClassroomId === undefined ||
    targetClassroomId !== context.classroomId
  ) {
    return err(
      new ForbiddenError("Akses ditolak: data di luar kelas binaan Anda"),
    );
  }

  return ok(true);
}

export function getScopedClassroomFilter(
  context: AuthContext,
  requestedClassroomId?: number,
): Result<number | undefined, ForbiddenError> {
  if (context.role === "SUPER_ADMIN" || context.role === "PROKTOR_UJIAN") {
    return ok(requestedClassroomId);
  }

  if (context.classroomId === null) {
    return err(
      new ForbiddenError("Pengawas belum ditugaskan ke kelas mana pun"),
    );
  }

  if (
    requestedClassroomId !== undefined &&
    requestedClassroomId !== context.classroomId
  ) {
    return err(
      new ForbiddenError("Akses filter kelas di luar binaan Anda ditolak"),
    );
  }

  return ok(context.classroomId);
}
