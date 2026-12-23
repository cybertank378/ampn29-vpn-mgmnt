import type { NextRequest } from "next/server";
import { createVpnAccountImportController } from "@/app/api/vpn-accounts/_factory";

export async function GET(request: NextRequest) {
  return createVpnAccountImportController().downloadTemplate(request);
}
