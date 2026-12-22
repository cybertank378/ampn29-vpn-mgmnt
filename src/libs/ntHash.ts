import { md4 } from "js-md4";

/**
 * Menghitung hash NT-Password (MD4 dari string UTF-16LE, 32 karakter hex uppercase)
 * untuk kompatibilitas autentikasi EAP-MSCHAPv2 pada FreeRADIUS.
 */
export function computeNtPassword(plainPassword: string): string {
  if (plainPassword.trim().length === 0) {
    throw new Error("Password VPN tidak boleh kosong");
  }

  const utf16leBuffer = Buffer.from(plainPassword, "utf16le");
  return md4(utf16leBuffer).toUpperCase();
}

export const toNtPasswordHash = computeNtPassword;
