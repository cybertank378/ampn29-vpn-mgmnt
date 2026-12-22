import { err, ok, type Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/AppError";

export function parsePositiveIntParam(
  raw: string | undefined,
  paramName = "id",
): Result<number, ValidationError> {
  if (!raw || !/^\d+$/.test(raw)) {
    return err(new ValidationError(`Parameter '${paramName}' tidak valid`));
  }

  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return err(new ValidationError(`Parameter '${paramName}' harus positif`));
  }

  return ok(parsed);
}
