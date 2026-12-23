import type { NextRequest } from "next/server";
import { createVpnAccountImportController } from "@/app/api/vpn-accounts/_factory";

export async function POST(request: NextRequest) {
  return createVpnAccountImportController().preview(request);
}
