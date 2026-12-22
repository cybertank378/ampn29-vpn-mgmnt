import type { NextRequest } from "next/server";
import { createVpnGroupController } from "@/app/api/vpn-groups/_factory";

export async function GET(request: NextRequest) {
  return createVpnGroupController().list(request);
}

export async function POST(request: NextRequest) {
  return createVpnGroupController().create(request);
}
