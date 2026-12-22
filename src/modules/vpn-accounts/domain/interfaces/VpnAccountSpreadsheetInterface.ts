import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  ParsedVpnAccountImportRow,
  VpnAccountImportGroupRef,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";

export interface VpnAccountSpreadsheetInterface {
  parseImportWorkbook(
    buffer: Buffer,
  ): Promise<Result<readonly ParsedVpnAccountImportRow[], AppError>>;
  buildTemplateWorkbook(
    groups: readonly VpnAccountImportGroupRef[],
  ): Promise<Buffer>;
}
