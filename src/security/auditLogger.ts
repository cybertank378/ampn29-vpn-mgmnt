import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/libs/prisma";
import { stripSensitiveFields } from "@/security/fieldGuard";

export interface AuditLogInput {
  readonly actorId?: number | null;
  readonly action: string;
  readonly resource: string;
  readonly resourceId?: string | number | null;
  readonly ipAddress?: string | null;
  readonly metadata?: Record<string, unknown>;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  const sanitizedMetadata = input.metadata
    ? (stripSensitiveFields(input.metadata) as Prisma.InputJsonValue)
    : undefined;

  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      resource: input.resource,
      resourceId:
        input.resourceId !== undefined && input.resourceId !== null
          ? String(input.resourceId)
          : null,
      ipAddress: input.ipAddress ?? null,
      metadata: sanitizedMetadata,
    },
  });
}
