import { ActiveSessionService } from "@/modules/active-sessions/application/services/ActiveSessionService";
import { ActiveSessionController } from "@/modules/active-sessions/infrastructure/http/ActiveSessionController";
import { PrismaActiveSessionRepository } from "@/modules/active-sessions/infrastructure/repo/PrismaActiveSessionRepository";

export function createActiveSessionController(): ActiveSessionController {
  return new ActiveSessionController(
    new ActiveSessionService(new PrismaActiveSessionRepository()),
  );
}
