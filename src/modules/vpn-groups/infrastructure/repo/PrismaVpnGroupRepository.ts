import { prisma } from "@/libs/prisma";
import {
  buildFindVpnGroupByIdQuery,
  buildFindVpnGroupByNameQuery,
  buildListVpnGroupsQuery,
} from "@/modules/vpn-groups/domain/builders/VpnGroupQueryBuilder";
import type {
  CreateVpnGroupDTO,
  UpdateVpnGroupDTO,
  VpnGroupRecord,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";

export class PrismaVpnGroupRepository implements VpnGroupRepositoryInterface {
  public async list(): Promise<readonly VpnGroupRecord[]> {
    return prisma.vpnGroup.findMany(buildListVpnGroupsQuery());
  }

  public async findById(id: number): Promise<VpnGroupRecord | null> {
    return prisma.vpnGroup.findUnique(buildFindVpnGroupByIdQuery(id));
  }

  public async findByName(name: string): Promise<VpnGroupRecord | null> {
    return prisma.vpnGroup.findUnique(buildFindVpnGroupByNameQuery(name));
  }

  public async create(data: CreateVpnGroupDTO): Promise<VpnGroupRecord> {
    return prisma.vpnGroup.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        defaultMaxSessions: data.defaultMaxSessions,
      },
    });
  }

  public async update(
    id: number,
    data: UpdateVpnGroupDTO,
  ): Promise<VpnGroupRecord> {
    return prisma.vpnGroup.update({ where: { id }, data });
  }

  public async delete(id: number): Promise<void> {
    await prisma.vpnGroup.delete({ where: { id } });
  }
}
