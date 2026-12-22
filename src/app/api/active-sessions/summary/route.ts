import type { NextRequest } from "next/server";
import { createActiveSessionController } from "@/app/api/active-sessions/_factory";

export async function GET(request: NextRequest) {
  return createActiveSessionController().summary(request);
}
