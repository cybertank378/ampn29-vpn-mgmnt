import { AuditLogService } from "@/modules/audit-logs/application/services/AuditLogService";
import { AuditLogController } from "@/modules/audit-logs/infrastructure/http/AuditLogController";
import { PrismaAuditLogRepository } from "@/modules/audit-logs/infrastructure/repo/PrismaAuditLogRepository";

export function createAuditLogController(): AuditLogController {
  return new AuditLogController(
    new AuditLogService(new PrismaAuditLogRepository()),
  );
}
