import { ActiveSessionService } from "@/modules/active-sessions/application/services/ActiveSessionService";
import { DetectReconnectAnomalyUseCase } from "@/modules/active-sessions/application/usecases/DetectReconnectAnomalyUseCase";
import { ActiveSessionController } from "@/modules/active-sessions/infrastructure/http/ActiveSessionController";
import { PrismaActiveSessionRepository } from "@/modules/active-sessions/infrastructure/repo/PrismaActiveSessionRepository";
import { PrismaReconnectAnomalyRepository } from "@/modules/active-sessions/infrastructure/repo/PrismaReconnectAnomalyRepository";
import { recordAuditLog } from "@/security/auditLogger";

export function createActiveSessionController(): ActiveSessionController {
  return new ActiveSessionController(
    new ActiveSessionService(
      new PrismaActiveSessionRepository(),
      new PrismaReconnectAnomalyRepository(),
    ),
  );
}

export function createDetectReconnectAnomalyUseCase(): DetectReconnectAnomalyUseCase {
  return new DetectReconnectAnomalyUseCase(
    new PrismaReconnectAnomalyRepository(),
    recordAuditLog,
  );
}
