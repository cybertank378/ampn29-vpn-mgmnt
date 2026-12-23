import { z } from "zod";

export const caCertQuerySchema = z.object({
  format: z.enum(["pem", "der"]).default("pem"),
});

export const vpnConfigPlatformQuerySchema = z.object({
  platform: z.enum(["ios", "windows", "android", "flutter"]),
});

export const vpnAccountIdParamSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^\d+$/, "Parameter 'id' harus berupa angka bulat positif")
    .refine(
      (value) => BigInt(value) > BigInt(0),
      "Parameter 'id' harus lebih besar dari 0",
    ),
});
