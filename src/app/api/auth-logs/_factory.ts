import { AuthLogService } from "@/modules/auth-logs/application/services/AuthLogService";
import { AuthLogController } from "@/modules/auth-logs/infrastructure/http/AuthLogController";
import { PrismaAuthLogRepository } from "@/modules/auth-logs/infrastructure/repo/PrismaAuthLogRepository";

export function createAuthLogController(): AuthLogController {
  return new AuthLogController(
    new AuthLogService(new PrismaAuthLogRepository()),
  );
}
