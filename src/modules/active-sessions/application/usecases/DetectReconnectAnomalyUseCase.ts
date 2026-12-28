import { ok, type Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  AnomalyBlockedItemDTO,
  AnomalySessionWindowRecord,
  DetectReconnectAnomalyResultDTO,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type {
  AnomalyAuditLogger,
  ReconnectAnomalyRepositoryInterface,
} from "@/modules/active-sessions/domain/interfaces/ActiveSessionInterfaces";

export const MAX_DISCONNECT_GAP_MS = 5 * 60 * 1000;
export const MAX_ANOMALY_REPEATS = 2;

const WIB_TIME_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatWibClock(date: Date): string {
  return WIB_TIME_FORMATTER.format(date).replace(".", ":");
}

function getStartOfWibDay(now: Date): Date {
  const wibDateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = wibDateParts.find((part) => part.type === "year")?.value;
  const month = wibDateParts.find((part) => part.type === "month")?.value;
  const day = wibDateParts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    const fallback = new Date(now);
    fallback.setHours(0, 0, 0, 0);
    return fallback;
  }

  return new Date(`${year}-${month}-${day}T00:00:00+07:00`);
}

interface DisconnectGapViolation {
  readonly stopAt: Date;
  readonly restartAt: Date;
  readonly gapMs: number;
}

function detectGapsForSessions(
  sessions: readonly AnomalySessionWindowRecord[],
  lastUnblockedAt: Date | null,
): readonly DisconnectGapViolation[] {
  const filtered = sessions
    .filter(
      (
        session,
      ): session is AnomalySessionWindowRecord & {
        readonly acctStartTime: Date;
      } => {
        if (!session.acctStartTime) {
          return false;
        }
        if (
          lastUnblockedAt &&
          session.acctStartTime.getTime() <= lastUnblockedAt.getTime()
        ) {
          return false;
        }
        return true;
      },
    )
    .sort((a, b) => a.acctStartTime.getTime() - b.acctStartTime.getTime());

  const violations: DisconnectGapViolation[] = [];
  for (let i = 0; i < filtered.length - 1; i += 1) {
    const current = filtered[i];
    const next = filtered[i + 1];
    if (!current?.acctStopTime || !next?.acctStartTime) {
      continue;
    }

    const gapMs = next.acctStartTime.getTime() - current.acctStopTime.getTime();
    if (gapMs > MAX_DISCONNECT_GAP_MS) {
      violations.push({
        stopAt: current.acctStopTime,
        restartAt: next.acctStartTime,
        gapMs,
      });
    }
  }

  return violations;
}

function buildBlockReason(
  violations: readonly DisconnectGapViolation[],
): string {
  const ranges = violations
    .map((item) => {
      const minutes = Math.ceil(item.gapMs / 60_000);
      return `${formatWibClock(item.stopAt)}–${formatWibClock(item.restartAt)} WIB (${minutes}m)`;
    })
    .join(", ");

  const fullReason = `Auto-blocked: ${violations.length}x disconnect > 5 menit [${ranges}]`;
  return fullReason.length > 500
    ? `${fullReason.slice(0, 497)}...`
    : fullReason;
}

export interface DetectReconnectAnomalyInput {
  readonly now?: Date;
  readonly ipAddress?: string | null;
}

export class DetectReconnectAnomalyUseCase {
  private readonly repository: ReconnectAnomalyRepositoryInterface;
  private readonly auditLogger: AnomalyAuditLogger;

  constructor(
    repository: ReconnectAnomalyRepositoryInterface,
    auditLogger: AnomalyAuditLogger,
  ) {
    this.repository = repository;
    this.auditLogger = auditLogger;
  }

  public async execute(
    input: DetectReconnectAnomalyInput = {},
  ): Promise<Result<DetectReconnectAnomalyResultDTO, AppError>> {
    const now = input.now ?? new Date();
    const dayStart = getStartOfWibDay(now);

    const sessions = await this.repository.findSessionsSince(dayStart);
    const sessionsByUsername = new Map<string, AnomalySessionWindowRecord[]>();

    for (const session of sessions) {
      const username = session.username?.trim();
      if (!username) {
        continue;
      }
      const list = sessionsByUsername.get(username) ?? [];
      list.push(session);
      sessionsByUsername.set(username, list);
    }

    const usernames = [...sessionsByUsername.keys()];
    if (usernames.length === 0) {
      return ok({
        evaluatedAccounts: 0,
        updatedViolationCounts: 0,
        newlyBlockedCount: 0,
        newlyBlocked: [],
        evaluatedAt: now.toISOString(),
      });
    }

    const accounts = await this.repository.findAccountsByUsernames(usernames);
    const newlyBlocked: AnomalyBlockedItemDTO[] = [];
    let evaluatedAccounts = 0;
    let updatedViolationCounts = 0;

    for (const account of accounts) {
      if (account.deletedAt !== null) {
        continue;
      }
      evaluatedAccounts += 1;

      const userSessions = sessionsByUsername.get(account.username) ?? [];
      const violations = detectGapsForSessions(
        userSessions,
        account.lastUnblockedAt,
      );
      const violationCount = violations.length;

      if (violationCount >= MAX_ANOMALY_REPEATS && !account.isAutoBlocked) {
        const blockReason = buildBlockReason(violations);

        await this.repository.applyViolationUpdate({
          id: account.id,
          violationCount,
          isAutoBlocked: true,
          isActive: false,
          blockReason,
          blockedAt: now,
        });

        await this.auditLogger({
          actorId: null,
          action: "VPN_ACCOUNT_AUTO_BLOCKED",
          resource: "vpn_accounts",
          resourceId: account.id.toString(),
          ipAddress: input.ipAddress ?? null,
          metadata: {
            username: account.username,
            violationCount,
            blockReason,
            gapsMinutes: violations.map((item) =>
              Number((item.gapMs / 60_000).toFixed(2)),
            ),
          },
        });

        newlyBlocked.push({
          accountId: account.id.toString(),
          username: account.username,
          violationCount,
          blockReason,
          blockedAt: now.toISOString(),
        });
        updatedViolationCounts += 1;
      } else if (
        !account.isAutoBlocked &&
        violationCount !== account.violationCount
      ) {
        await this.repository.applyViolationUpdate({
          id: account.id,
          violationCount,
          isAutoBlocked: false,
          blockReason: null,
          blockedAt: null,
        });
        updatedViolationCounts += 1;
      }
    }

    return ok({
      evaluatedAccounts,
      updatedViolationCounts,
      newlyBlockedCount: newlyBlocked.length,
      newlyBlocked,
      evaluatedAt: now.toISOString(),
    });
  }
}
