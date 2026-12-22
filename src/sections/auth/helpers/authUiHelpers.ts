import { z } from "zod";

export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .max(64, "Username maksimal 64 karakter")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, underscore, atau strip",
    ),
  password: z.string().min(1, "Password wajib diisi").max(200),
});

export interface LoginFormValues {
  readonly username: string;
  readonly password: string;
}

export interface LoginFieldErrors {
  readonly username?: string;
  readonly password?: string;
}

export type LoginFormValidationResult =
  | { readonly success: true; readonly data: LoginFormValues }
  | { readonly success: false; readonly fieldErrors: LoginFieldErrors };

export function validateLoginForm(
  values: LoginFormValues,
): LoginFormValidationResult {
  const parsed = loginFormSchema.safeParse(values);
  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  let usernameError: string | undefined;
  let passwordError: string | undefined;

  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (field === "username" && !usernameError) {
      usernameError = issue.message;
    }
    if (field === "password" && !passwordError) {
      passwordError = issue.message;
    }
  }

  return {
    success: false,
    fieldErrors: {
      ...(usernameError ? { username: usernameError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
    },
  };
}

export function mapAuthErrorMessage(
  code?: string,
  statusCode?: number,
  fallbackMessage?: string,
): string {
  if (code === "VALIDATION_ERROR" || statusCode === 400) {
    return "Format username atau password tidak valid. Periksa kembali isian Anda.";
  }
  if (code === "UNAUTHORIZED" || statusCode === 401) {
    return "Username atau password salah. Silakan coba kembali.";
  }
  if (code === "FORBIDDEN" || statusCode === 403) {
    return "Akses akun admin ditolak atau akun sedang dinonaktifkan.";
  }
  if (code === "RATE_LIMITED" || statusCode === 429) {
    return "Terlalu banyak percobaan login. Tunggu beberapa menit sebelum mencoba lagi.";
  }
  return fallbackMessage || "Gagal masuk ke dashboard. Silakan coba lagi.";
}

export function sanitizeNextPath(rawNext: string | null | undefined): string {
  if (!rawNext) {
    return "/dashboard";
  }

  const trimmed = rawNext.trim();
  if (
    trimmed.length === 0 ||
    !trimmed.startsWith("/dashboard") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/dashboard";
  }

  const afterDashboard = trimmed.slice("/dashboard".length);
  if (
    afterDashboard.length > 0 &&
    !afterDashboard.startsWith("/") &&
    !afterDashboard.startsWith("?") &&
    !afterDashboard.startsWith("#")
  ) {
    return "/dashboard";
  }

  return trimmed;
}
