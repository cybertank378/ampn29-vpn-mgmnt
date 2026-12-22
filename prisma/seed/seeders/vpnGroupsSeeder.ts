import type { PrismaClient } from "@/generated/prisma/client";
import { VPN_GROUP_SEEDS } from "../data/seedData";

export async function seedVpnGroups(prisma: PrismaClient): Promise<void> {
  for (const group of VPN_GROUP_SEEDS) {
    await prisma.vpnGroup.upsert({
      where: { name: group.name },
      update: {
        description: group.description,
        defaultMaxSessions: group.defaultMaxSessions,
      },
      create: {
        name: group.name,
        description: group.description,
        defaultMaxSessions: group.defaultMaxSessions,
      },
    });
  }
}
