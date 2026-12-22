import type { PrismaClient } from "@/generated/prisma/client";
import { UserRole } from "@/generated/prisma/enums";
import { hashSeedPassword } from "../lib/password";

export async function seedSuperAdmin(prisma: PrismaClient): Promise<void> {
  const username = process.env.SEED_SUPER_ADMIN_USERNAME?.trim() || "admin_it";
  const email =
    process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase() || null;
  const fullName =
    process.env.SEED_SUPER_ADMIN_NAME?.trim() || "Super Admin IT SMPN 29";
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;

  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (existing) {
    console.info(
      `Akun admin '${username}' sudah ada, seeder dilewati (idempotent).`,
    );
    return;
  }

  if (!password) {
    console.warn(
      `[seed] Akun admin '${username}' belum ada dan SEED_SUPER_ADMIN_PASSWORD tidak diset. Seeder admin dilewati agar aplikasi tetap berjalan. Jalankan 'docker exec -it smpn29-vpn-admin ./node_modules/.bin/tsx /app/prisma/seed/seed-admin.ts' untuk membuat akun admin secara interaktif.`,
    );
    return;
  }

  const passwordHash = await hashSeedPassword(password);

  await prisma.user.create({
    data: {
      username,
      email,
      fullName,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.info(`Akun admin awal '${username}' berhasil dibuat.`);
}
