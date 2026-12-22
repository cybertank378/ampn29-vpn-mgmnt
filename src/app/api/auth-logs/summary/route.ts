import type { NextRequest } from "next/server";
import { createAuthLogController } from "@/app/api/auth-logs/_factory";

export async function GET(request: NextRequest) {
  return createAuthLogController().summary(request);
}
