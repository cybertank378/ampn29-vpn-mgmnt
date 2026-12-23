import { z } from "zod";

export const vpnAccountImportOptionsSchema = z.object({
  duplicateMode: z.enum(["SKIP", "UPDATE"]).default("SKIP"),
  autoGeneratePassword: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .optional()
    .transform((value) => value === true || value === "true"),
  expectedFileSha256: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, "Hash file SHA-256 tidak valid")
    .optional(),
});

export type VpnAccountImportOptionsInput = z.infer<
  typeof vpnAccountImportOptionsSchema
>;

export function sanitizeImportFileName(rawName: string): string {
  const baseName = rawName.split(/[\\/]/).pop() ?? "import.xlsx";
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : "import.xlsx";
}

export function sanitizeFormulaCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}
