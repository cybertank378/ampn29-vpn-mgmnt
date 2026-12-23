import { type NextRequest, NextResponse } from "next/server";
import { handleZodError } from "@/core/errors/handleZodError";
import { readPublicCaCertificate } from "@/modules/vpn-accounts/infrastructure/config/readPublicCaCert";
import { caCertQuerySchema } from "@/modules/vpn-accounts/infrastructure/validators/vpnConfig.validator";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rawFormat = request.nextUrl.searchParams.get("format") ?? undefined;
  const parsed = caCertQuerySchema.safeParse({ format: rawFormat });

  if (!parsed.success) {
    const validationErr = handleZodError(parsed.error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: validationErr.code,
          message: validationErr.message,
          details: validationErr.details,
        },
      },
      { status: 400 },
    );
  }

  const certBuffer = await readPublicCaCertificate(parsed.data.format);
  if (!certBuffer) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message:
            "Sertifikat Root CA publik tidak tersedia atau belum dikonfigurasi",
        },
      },
      { status: 404 },
    );
  }

  return new NextResponse(new Uint8Array(certBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/x-x509-ca-cert",
      "Content-Disposition": 'attachment; filename="smpn29-vpn-ca.crt"',
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
