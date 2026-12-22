import type { NextRequest } from "next/server";
import { createAuthController } from "@/app/api/auth/_factory";

export async function POST(request: NextRequest) {
  return createAuthController().refreshToken(request);
}
