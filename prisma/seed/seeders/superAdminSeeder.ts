import { hash } from "@node-rs/argon2";
import type { PrismaClient } from "@/generated/prisma/client";
import { UserRole } from "@/generated/prisma/enums";

export async function seedSuperAdmin(prisma: PrismaClient): Promise<void> {
  const username = process.env.SEED_SUPER_ADMIN_USERNAME?.trim().toLowerCase();
  const email =
    process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase() || null;
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const fullName =
    process.env.SEED_SUPER_ADMIN_NAME?.trim() || "Super Admin IT SMPN 29";

  if (!username || !password) {
    throw new Error(
      "SEED_SUPER_ADMIN_USERNAME dan SEED_SUPER_ADMIN_PASSWORD wajib diisi di environment sementara sebelum menjalankan seed.",
    );
  }

  const passwordHash = await hash(password, {
    algorithm: 2, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  await prisma.user.upsert({
    where: { username },
    update: {
      email,
      fullName,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      username,
      email,
      fullName,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  });
}
