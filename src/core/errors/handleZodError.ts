import type { ZodError } from "zod";
import { ValidationError } from "@/core/errors/AppError";

export function handleZodError(error: ZodError): ValidationError {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    const existing = fieldErrors[key];
    if (existing) {
      existing.push(issue.message);
    } else {
      fieldErrors[key] = [issue.message];
    }
  }

  return new ValidationError("Input tidak valid", { fields: fieldErrors });
}
