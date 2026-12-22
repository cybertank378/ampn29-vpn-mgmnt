import type {
  VpnAccountRecord,
  VpnAccountResponseDTO,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";

export function toVpnAccountResponseDTO(
  record: VpnAccountRecord,
): VpnAccountResponseDTO {
  return {
    id: record.id.toString(),
    username: record.username,
    fullName: record.fullName,
    groupName: record.groupName,
    groupId: record.groupId,
    isActive: record.isActive,
    maxSessions: record.maxSessions,
    examStartAt: record.examStartAt ? record.examStartAt.toISOString() : null,
    examEndAt: record.examEndAt ? record.examEndAt.toISOString() : null,
    version: record.version,
    deletedAt: record.deletedAt ? record.deletedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
