import { z } from "zod";

export const createVpnGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/),
  description: z.string().trim().max(255).nullable().optional(),
  defaultMaxSessions: z.number().int().min(1).max(5),
});

export const updateVpnGroupSchema = createVpnGroupSchema.partial();
