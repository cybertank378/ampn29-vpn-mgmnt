import type {
  VpnGroupRecord,
  VpnGroupResponseDTO,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";

export function toVpnGroupResponseDTO(
  record: VpnGroupRecord,
): VpnGroupResponseDTO {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    defaultMaxSessions: record.defaultMaxSessions,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
