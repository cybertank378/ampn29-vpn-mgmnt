import { z } from "zod";

export const createVpnAccountSchema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^\d{4,20}$/, "NIS siswa harus 4–20 digit angka"),
    fullName: z.string().trim().min(2).max(120),
    plainPassword: z.string().min(4, "Password minimal 4 karakter").max(128),
    groupName: z.string().trim().min(2).max(64).default("siswa_vpn"),
    groupId: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().default(true),
    maxSessions: z.number().int().min(1).max(5).default(1),
    examStartAt: z.coerce.date().nullable().optional(),
    examEndAt: z.coerce.date().nullable().optional(),
  })
  .refine(
    (data) =>
      !data.examStartAt || !data.examEndAt || data.examEndAt > data.examStartAt,
    {
      message: "Waktu selesai harus lebih besar dari waktu mulai",
      path: ["examEndAt"],
    },
  );

export const updateVpnAccountSchema = z.object({
  version: z.number().int().positive("Versi wajib dikirim untuk update"),
  fullName: z.string().trim().min(2).max(120).optional(),
  plainPassword: z.string().min(4).max(128).optional(),
  groupName: z.string().trim().min(2).max(64).optional(),
  groupId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
  maxSessions: z.number().int().min(1).max(5).optional(),
  examStartAt: z.coerce.date().nullable().optional(),
  examEndAt: z.coerce.date().nullable().optional(),
});

export const listVpnAccountsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  groupName: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  includeDeleted: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const bulkUpdateScheduleSchema = z
  .object({
    ids: z
      .array(z.string().regex(/^\d+$/, "ID akun harus berupa angka positif"))
      .min(1, "Pilih minimal 1 akun VPN siswa")
      .max(500, "Maksimal 500 akun per pembaruan massal"),
    examStartAt: z.coerce.date().nullable().optional(),
    examEndAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      !data.examStartAt || !data.examEndAt || data.examEndAt > data.examStartAt,
    {
      message: "Waktu selesai harus lebih besar dari waktu mulai",
      path: ["examEndAt"],
    },
  );

export const unblockVpnAccountSchema = z.object({
  note: z
    .string()
    .trim()
    .min(5, "Catatan verifikasi jaringan HP minimal 5 karakter")
    .max(500, "Catatan verifikasi maksimal 500 karakter"),
});
