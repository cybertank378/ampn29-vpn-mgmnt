import { err, ok, type Result } from "@/core/base/Result";
import { OptimisticLockError } from "@/core/errors/AppError";

export function assertVersionMatch(
  expectedVersion: number,
  currentVersion: number,
): Result<true, OptimisticLockError> {
  if (expectedVersion !== currentVersion) {
    return err(
      new OptimisticLockError(
        "Data akun VPN telah diubah oleh admin lain. Muat ulang halaman lalu coba kembali.",
        { expectedVersion, currentVersion },
      ),
    );
  }
  return ok(true);
}
