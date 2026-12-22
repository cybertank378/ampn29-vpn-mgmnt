import { err, ok, type Result } from "@/core/base/Result";
import { RateLimitError } from "@/core/errors/AppError";

interface RateLimitBucket {
  readonly count: number;
  readonly resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

export function checkRateLimit(
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60_000,
): Result<true, RateLimitError> {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return ok(true);
  }

  if (current.count >= maxAttempts) {
    return err(new RateLimitError());
  }

  buckets.set(key, { count: current.count + 1, resetAt: current.resetAt });
  return ok(true);
}

export function resetRateLimitBucketsForTest(): void {
  buckets.clear();
}
