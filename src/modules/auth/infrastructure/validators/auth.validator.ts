import { z } from "zod";

export const loginSchema = z.object({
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
