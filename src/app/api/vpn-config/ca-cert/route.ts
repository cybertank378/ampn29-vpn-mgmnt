import { type NextRequest, NextResponse } from "next/server";
import { err } from "@/core/base/Result";
import { handleZodError } from "@/core/errors/handleZodError";
import { toHttpResponse } from "@/core/utils/HttpResultHandler";
import { readPublicCaCertificate } from "@/modules/vpn-accounts/infrastructure/config/readPublicCaCert";
import { caCertQuerySchema } from "@/modules/vpn-accounts/infrastructure/validators/vpnConfig.validator";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rawFormat = request.nextUrl.searchParams.get("format") ?? undefined;
  const parsed = caCertQuerySchema.safeParse({ format: rawFormat });

  if (!parsed.success) {
    return toHttpResponse(err(handleZodError(parsed.error)));
  }

  const certResult = await readPublicCaCertificate(parsed.data.format);
  if (certResult.isErr) {
    return toHttpResponse(certResult);
  }

  return new NextResponse(new Uint8Array(certResult.value), {
    status: 200,
    headers: {
      "Content-Type": "application/x-x509-ca-cert",
      "Content-Disposition": 'attachment; filename="smpn29-vpn-ca.crt"',
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
