import type { NextRequest } from "next/server";
import { createVpnAccountController } from "@/app/api/vpn-accounts/_factory";

export async function GET(request: NextRequest) {
  return createVpnAccountController().summary(request);
}
