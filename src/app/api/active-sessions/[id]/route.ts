import type { NextRequest } from "next/server";
import { createActiveSessionController } from "@/app/api/active-sessions/_factory";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createActiveSessionController().forceClose(request, id);
}
