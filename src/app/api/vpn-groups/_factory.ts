import { VpnGroupService } from "@/modules/vpn-groups/application/services/VpnGroupService";
import { VpnGroupController } from "@/modules/vpn-groups/infrastructure/http/VpnGroupController";
import { PrismaVpnGroupRepository } from "@/modules/vpn-groups/infrastructure/repo/PrismaVpnGroupRepository";

export function createVpnGroupController(): VpnGroupController {
  return new VpnGroupController(
    new VpnGroupService(new PrismaVpnGroupRepository()),
  );
}
