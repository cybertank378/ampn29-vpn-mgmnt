import type { NextRequest } from "next/server";
import { createVpnAccountController } from "@/app/api/vpn-accounts/_factory";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnAccountController().getById(request, id);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnAccountController().update(request, id);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnAccountController().remove(request, id);
}
