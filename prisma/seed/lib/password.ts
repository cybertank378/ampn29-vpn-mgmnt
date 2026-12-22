import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";

export async function hashSeedPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword, {
    algorithm: 2, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export function generateTempSeedPassword(): string {
  return randomBytes(12).toString("base64url");
}
