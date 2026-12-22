import type {
  AuditLogRecord,
  AuditLogResponseDTO,
} from "@/modules/audit-logs/domain/dto/AuditLogDTO";
import { stripSensitiveFields } from "@/security/fieldGuard";

export function toAuditLogResponseDTO(
  record: AuditLogRecord,
): AuditLogResponseDTO {
  return {
    id: record.id.toString(),
    actorId: record.actorId,
    actorUsername: record.actor?.username ?? "system",
    action: record.action,
    resource: record.resource,
    resourceId: record.resourceId,
    ipAddress: record.ipAddress,
    metadata: stripSensitiveFields(record.metadata),
    createdAt: record.createdAt.toISOString(),
  };
}
