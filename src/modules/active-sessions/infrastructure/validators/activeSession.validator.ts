import { z } from "zod";

export const listActiveSessionsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(64).optional(),
  clientIp: z.string().trim().max(45).optional(),
  activeOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? true : v === "true")),
});

export const forceCloseSessionSchema = z.object({
  reason: z.string().trim().max(255).optional(),
});
