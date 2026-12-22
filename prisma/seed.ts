import { createSeedClient } from "./seed/lib/prisma";
import { seedSuperAdmin } from "./seed/seeders/superAdminSeeder";
import { seedVpnGroups } from "./seed/seeders/vpnGroupsSeeder";

async function main(): Promise<void> {
  const { prisma, pool } = createSeedClient();

  try {
    await seedVpnGroups(prisma);
    await seedSuperAdmin(prisma);
    console.info("Seed vpn_db selesai dijalankan secara idempotent.");
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Gagal menjalankan seed vpn_db:", error);
  process.exitCode = 1;
});
