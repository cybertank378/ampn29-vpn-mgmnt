import type {
  CreateVpnAccountPersistenceDTO,
  UpdateVpnAccountPersistenceDTO,
  VpnAccountRecord,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type {
  VpnAccountFilter,
  VpnAccountSummaryDTO,
} from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";

export interface VpnAccountRepositoryInterface {
  findPaginated(filter: VpnAccountFilter): Promise<{
    readonly items: readonly VpnAccountRecord[];
    readonly total: number;
  }>;
  findById(id: bigint): Promise<VpnAccountRecord | null>;
  findByUsername(username: string): Promise<VpnAccountRecord | null>;
  create(data: CreateVpnAccountPersistenceDTO): Promise<VpnAccountRecord>;
  updateWithVersion(
    id: bigint,
    expectedVersion: number,
    data: UpdateVpnAccountPersistenceDTO,
  ): Promise<VpnAccountRecord | null>;
  softDelete(id: bigint, now: Date): Promise<VpnAccountRecord>;
  restore(id: bigint): Promise<VpnAccountRecord>;
  unblock?(id: bigint, now: Date): Promise<VpnAccountRecord>;
  getSummary(now: Date): Promise<VpnAccountSummaryDTO>;
}
