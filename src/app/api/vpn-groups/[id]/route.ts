import type { NextRequest } from "next/server";
import { createVpnGroupController } from "@/app/api/vpn-groups/_factory";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnGroupController().getById(request, id);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnGroupController().update(request, id);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return createVpnGroupController().remove(request, id);
}
