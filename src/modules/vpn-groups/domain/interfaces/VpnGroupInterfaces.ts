import type {
  CreateVpnGroupDTO,
  UpdateVpnGroupDTO,
  VpnGroupRecord,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";

export interface VpnGroupRepositoryInterface {
  list(): Promise<readonly VpnGroupRecord[]>;
  findById(id: number): Promise<VpnGroupRecord | null>;
  findByName(name: string): Promise<VpnGroupRecord | null>;
  create(data: CreateVpnGroupDTO): Promise<VpnGroupRecord>;
  update(id: number, data: UpdateVpnGroupDTO): Promise<VpnGroupRecord>;
  delete(id: number): Promise<void>;
}
