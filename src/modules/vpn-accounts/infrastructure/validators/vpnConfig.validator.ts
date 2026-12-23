import { z } from "zod";

export const caCertQuerySchema = z.object({
  format: z.enum(["pem", "der"]).default("pem"),
});

export const vpnConfigPlatformQuerySchema = z.object({
  platform: z.enum(["ios", "windows", "android", "flutter"]),
});
