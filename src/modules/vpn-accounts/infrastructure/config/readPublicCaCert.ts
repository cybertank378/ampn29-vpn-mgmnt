import { X509Certificate } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
} from "@/core/errors/AppError";

export type CaCertFormat = "pem" | "der";

const ALLOWED_CERT_EXTENSIONS = new Set([".pem", ".crt"]);

const DEFAULT_PUBLIC_CA_PATHS: readonly string[] = [
  "/app/certs/ca.pem",
  "/app/certs/ca.crt",
  "/app/certs/chain.pem",
  "/app/certs/fullchain.pem",
];

function isSafePublicCertPath(rawPath: string): boolean {
  const trimmed = rawPath.trim();
  if (trimmed.length === 0) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes("privkey") || lower.includes("private")) {
    return false;
  }
  const ext = path.extname(lower);
  return ALLOWED_CERT_EXTENSIONS.has(ext);
}

export function validatePublicCertificatePem(content: string): boolean {
  if (content.includes("PRIVATE KEY")) {
    return false;
  }
  return content.includes("-----BEGIN CERTIFICATE-----");
}

export async function readPublicCaCertificate(
  format: CaCertFormat,
  certPath = process.env.VPN_CA_CERT_PATH,
): Promise<Result<Buffer, AppError>> {
  const hasExplicitPath = certPath !== undefined;
  const trimmedExplicit = certPath?.trim() ?? "";

  if (hasExplicitPath && trimmedExplicit.length === 0) {
    return err(
      new NotFoundError("Sertifikat Root CA publik belum dikonfigurasi"),
    );
  }

  if (hasExplicitPath && !isSafePublicCertPath(trimmedExplicit)) {
    return err(
      new DomainError(
        "Konfigurasi sertifikat CA tidak valid (hanya sertifikat publik .pem/.crt yang diizinkan)",
      ),
    );
  }

  const candidatePaths = hasExplicitPath
    ? [
        trimmedExplicit,
        ...DEFAULT_PUBLIC_CA_PATHS.filter((p) => p !== trimmedExplicit),
      ]
    : DEFAULT_PUBLIC_CA_PATHS;

  let rawContent: string | null = null;
  for (const candidate of candidatePaths) {
    if (!isSafePublicCertPath(candidate)) {
      continue;
    }
    try {
      rawContent = await readFile(candidate, "utf8");
      break;
    } catch {
      // Coba fallback path standar berikutnya
    }
  }

  if (rawContent === null) {
    return err(
      new NotFoundError("File sertifikat Root CA publik tidak ditemukan"),
    );
  }

  if (!validatePublicCertificatePem(rawContent)) {
    return err(
      new DomainError(
        "Isi file sertifikat Root CA tidak valid atau mengandung private key",
      ),
    );
  }

  const normalizedPem = `${rawContent
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim()}\n`;

  if (format === "pem") {
    return ok(Buffer.from(normalizedPem, "utf8"));
  }

  try {
    const cert = new X509Certificate(normalizedPem);
    return ok(Buffer.from(cert.raw));
  } catch {
    return err(
      new DomainError("Sertifikat Root CA tidak dapat dikonversi ke DER"),
    );
  }
}

export async function readPublicCaCertDerBase64(
  certPath = process.env.VPN_CA_CERT_PATH,
): Promise<string | null> {
  const derResult = await readPublicCaCertificate("der", certPath);
  if (derResult.isErr) {
    return null;
  }
  return derResult.value.toString("base64");
}
