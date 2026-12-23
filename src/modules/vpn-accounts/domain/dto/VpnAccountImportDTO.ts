export const VPN_IMPORT_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const VPN_IMPORT_MAX_ROWS = 2000;
export const VPN_IMPORT_MAX_COLUMNS = 20;
export const VPN_IMPORT_BATCH_SIZE = 50;

export type VpnImportDuplicateMode = "SKIP" | "UPDATE";

export type VpnImportRowAction =
  | "CREATE"
  | "UPDATE"
  | "SKIP"
  | "CONFLICT_SOFT_DELETED"
  | "ERROR";

export type VpnImportPasswordSource = "PROVIDED" | "GENERATED" | "UNCHANGED";

export interface VpnAccountImportGroupRef {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly defaultMaxSessions: number;
}

export interface ParsedVpnAccountImportRow {
  readonly rowNumber: number;
  readonly rawUsername: string;
  readonly rawFullName: string;
  readonly rawPassword: string;
  readonly rawGroupName: string;
  readonly rawStatus: string;
  readonly rawMaxSessions: string;
  readonly rawExamStartAt: string;
  readonly rawExamEndAt: string;
  readonly examStartAt: Date | null;
  readonly examEndAt: Date | null;
  readonly errors: readonly string[];
}

export interface VpnAccountImportPreviewRowDTO {
  readonly rowNumber: number;
  readonly username: string;
  readonly fullName: string;
  readonly groupName: string;
  readonly isActive: boolean;
  readonly maxSessions: number;
  readonly examStartAt: string | null;
  readonly examEndAt: string | null;
  readonly hasPassword: boolean;
  readonly passwordSource: VpnImportPasswordSource;
  readonly action: VpnImportRowAction;
  readonly errors: readonly string[];
}

export interface VpnAccountImportSummaryDTO {
  readonly totalRows: number;
  readonly validCount: number;
  readonly createCount: number;
  readonly updateCount: number;
  readonly skipCount: number;
  readonly softDeletedConflictCount: number;
  readonly errorCount: number;
}

export interface VpnAccountImportPreviewResponseDTO {
  readonly fileName: string;
  readonly fileSize: number;
  readonly fileSha256: string;
  readonly duplicateMode: VpnImportDuplicateMode;
  readonly autoGeneratePassword: boolean;
  readonly summary: VpnAccountImportSummaryDTO;
  readonly rows: readonly VpnAccountImportPreviewRowDTO[];
}

export interface VpnAccountImportFailureDTO {
  readonly rowNumber: number;
  readonly username: string;
  readonly fullName: string;
  readonly groupName: string;
  readonly reason: string;
}

export interface VpnAccountGeneratedCredentialDTO {
  readonly rowNumber: number;
  readonly username: string;
  readonly fullName: string;
  readonly groupName: string;
  readonly temporaryPassword: string;
}

export interface VpnAccountImportCommitSummaryDTO {
  readonly totalRows: number;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly skippedCount: number;
  readonly softDeletedConflictCount: number;
  readonly failedCount: number;
}

export interface VpnAccountImportCommitResponseDTO {
  readonly fileName: string;
  readonly fileSize: number;
  readonly fileSha256: string;
  readonly duplicateMode: VpnImportDuplicateMode;
  readonly autoGeneratePassword: boolean;
  readonly summary: VpnAccountImportCommitSummaryDTO;
  readonly failures: readonly VpnAccountImportFailureDTO[];
  readonly generatedCredentials: readonly VpnAccountGeneratedCredentialDTO[];
}

export interface VpnAccountImportOptions {
  readonly fileName: string;
  readonly fileSize: number;
  readonly fileBuffer: Buffer;
  readonly duplicateMode: VpnImportDuplicateMode;
  readonly autoGeneratePassword: boolean;
  readonly expectedFileSha256?: string;
}
