import { z } from "zod";

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().max(64).optional(),
  resource: z.string().trim().max(64).optional(),
  actorId: z.coerce.number().int().positive().optional(),
  actorUsername: z.string().trim().max(64).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});
