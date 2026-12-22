export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "OPTIMISTIC_LOCK_CONFLICT"
  | "DOMAIN_ERROR"
  | "RATE_LIMITED"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode: number,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ApiError extends AppError {
  constructor(
    code: ErrorCode,
    message: string,
    statusCode = 500,
    details?: Record<string, unknown>,
  ) {
    super(code, message, statusCode, details);
  }
}

export class DomainError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("DOMAIN_ERROR", message, 422, details);
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Input tidak valid",
    details?: Record<string, unknown>,
  ) {
    super("VALIDATION_ERROR", message, 400, details);
  }
}

export class OptimisticLockError extends AppError {
  constructor(
    message = "Data telah diubah oleh pengguna lain. Muat ulang dan coba lagi.",
    details?: Record<string, unknown>,
  ) {
    super("OPTIMISTIC_LOCK_CONFLICT", message, 409, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Autentikasi diperlukan") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Anda tidak memiliki akses ke resource ini") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource tidak ditemukan") {
    super("NOT_FOUND", message, 404);
  }
}

export class RateLimitError extends AppError {
  constructor(
    message = "Terlalu banyak percobaan. Silakan coba beberapa saat lagi.",
  ) {
    super("RATE_LIMITED", message, 429);
  }
}
