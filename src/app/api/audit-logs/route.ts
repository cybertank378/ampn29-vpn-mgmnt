import type { NextRequest } from "next/server";
import { createAuditLogController } from "@/app/api/audit-logs/_factory";

/** Read-only & imutabel: sengaja hanya menyediakan GET. */
export async function GET(request: NextRequest) {
  return createAuditLogController().list(request);
}
