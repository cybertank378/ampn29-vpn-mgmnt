import { X509Certificate } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type CaCertFormat = "pem" | "der";

const ALLOWED_CERT_EXTENSIONS = new Set([".pem", ".crt"]);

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
): Promise<Buffer | null> {
  if (!certPath || !isSafePublicCertPath(certPath)) {
    return null;
  }

  let rawContent: string;
  try {
    rawContent = await readFile(certPath, "utf8");
  } catch {
    return null;
  }

  if (!validatePublicCertificatePem(rawContent)) {
    return null;
  }

  if (format === "pem") {
    return Buffer.from(rawContent, "utf8");
  }

  try {
    const cert = new X509Certificate(rawContent);
    return Buffer.from(cert.raw);
  } catch {
    return null;
  }
}

export async function readPublicCaCertDerBase64(
  certPath = process.env.VPN_CA_CERT_PATH,
): Promise<string | null> {
  const derBuffer = await readPublicCaCertificate("der", certPath);
  if (!derBuffer) {
    return null;
  }
  return derBuffer.toString("base64");
}
