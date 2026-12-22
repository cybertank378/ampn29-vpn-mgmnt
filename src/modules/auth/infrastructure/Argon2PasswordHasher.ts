import { hash, verify } from "@node-rs/argon2";
import type { PasswordHasherInterface } from "@/modules/auth/domain/interfaces/PasswordHasherInterface";

export class Argon2PasswordHasher implements PasswordHasherInterface {
  public async hash(plainPassword: string): Promise<string> {
    return hash(plainPassword, {
      algorithm: 2, // Argon2id
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  public async verify(
    passwordHash: string,
    plainPassword: string,
  ): Promise<boolean> {
    try {
      return await verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }
}
