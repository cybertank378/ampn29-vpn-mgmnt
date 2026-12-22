import { AppError } from "@/core/errors/AppError";

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function toAppError(
  error: unknown,
  fallbackMessage = "Terjadi kesalahan internal pada server",
): AppError {
  if (isAppError(error)) {
    return error;
  }

  if (error instanceof Error) {
    return new AppError("INTERNAL_ERROR", fallbackMessage, 500, {
      errorName: error.name,
    });
  }

  return new AppError("INTERNAL_ERROR", fallbackMessage, 500);
}
