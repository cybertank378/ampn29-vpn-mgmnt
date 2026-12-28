import type { NextRequest, NextResponse } from "next/server";
import { createVpnAccountController } from "@/app/api/vpn-accounts/_factory";

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function POST(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const { id } = await context.params;
  return createVpnAccountController().unblock(request, id);
}
