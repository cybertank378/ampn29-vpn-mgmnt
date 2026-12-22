import type { NextRequest } from "next/server";
import { createVpnAccountController } from "@/app/api/vpn-accounts/_factory";

export async function GET(request: NextRequest) {
  return createVpnAccountController().list(request);
}

export async function POST(request: NextRequest) {
  return createVpnAccountController().create(request);
}
