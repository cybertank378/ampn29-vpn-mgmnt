import type { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { err, ok } from "@/core/base/Result";
import { UnauthorizedError, ValidationError } from "@/core/errors/AppError";
import { handleZodError } from "@/core/errors/handleZodError";
import { getIpAddress } from "@/libs/network/getIpAddress";
import type { AuthService } from "@/modules/auth/application/services/AuthService";
import { loginSchema } from "@/modules/auth/infrastructure/validators/auth.validator";
import {
  ACCESS_TOKEN_COOKIE,
  buildCsrfCookieOptions,
  buildSessionCookieOptions,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "@/security/cookieConfig";
import { generateCsrfToken, verifyCsrfToken } from "@/security/csrf";
import { stripSensitiveFields } from "@/security/fieldGuard";
import { checkRateLimit } from "@/security/rateLimiter";
import { TOKEN_TTLS, verifyAccessToken } from "@/security/tokenService";

export class AuthController extends BaseController {
  private readonly authService: AuthService;
  private readonly accessSecret: string;
  private readonly cookieSecure: boolean;

  constructor(deps: {
    readonly authService: AuthService;
    readonly accessSecret: string;
    readonly cookieSecure: boolean;
  }) {
    super();
    this.authService = deps.authService;
    this.accessSecret = deps.accessSecret;
    this.cookieSecure = deps.cookieSecure;
  }

  private attachSessionCookies(
    response: NextResponse,
    accessToken: string,
    refreshToken: string,
  ): void {
    response.cookies.set(
      ACCESS_TOKEN_COOKIE,
      accessToken,
      buildSessionCookieOptions(this.cookieSecure, TOKEN_TTLS.ACCESS_SECONDS),
    );
    response.cookies.set(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      buildSessionCookieOptions(this.cookieSecure, TOKEN_TTLS.REFRESH_SECONDS),
    );
    response.cookies.set(
      CSRF_TOKEN_COOKIE,
      generateCsrfToken(),
      buildCsrfCookieOptions(this.cookieSecure, TOKEN_TTLS.REFRESH_SECONDS),
    );
  }

  public async login(request: NextRequest): Promise<NextResponse> {
    const ipAddress = getIpAddress(request.headers);
    const rateCheck = checkRateLimit(
      `auth:login:${ipAddress}`,
      10,
      15 * 60_000,
    );
    if (rateCheck.isErr) {
      return this.respond(rateCheck);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return this.respond(err(new ValidationError("Body JSON tidak valid")));
    }

    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return this.respond(err(handleZodError(parsed.error)));
    }

    const result = await this.authService.login({
      username: parsed.data.username,
      password: parsed.data.password,
      ipAddress,
    });

    if (result.isErr) {
      return this.respond(result);
    }

    const response = this.respond(
      ok(stripSensitiveFields({ user: result.value.user })),
      { message: "Login berhasil" },
    );
    this.attachSessionCookies(
      response,
      result.value.accessToken,
      result.value.refreshToken,
    );
    return response;
  }

  public async refreshToken(request: NextRequest): Promise<NextResponse> {
    const csrfCheck = verifyCsrfToken(request);
    if (csrfCheck.isErr) {
      return this.respond(csrfCheck);
    }

    const refreshCookie = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    if (!refreshCookie) {
      return this.respond(
        err(new UnauthorizedError("Refresh token tidak ada")),
      );
    }

    const result = await this.authService.refreshToken({
      refreshToken: refreshCookie,
      ipAddress: getIpAddress(request.headers),
    });

    if (result.isErr) {
      return this.respond(result);
    }

    const response = this.respond(
      ok(stripSensitiveFields({ user: result.value.user })),
      { message: "Sesi berhasil diperbarui" },
    );
    this.attachSessionCookies(
      response,
      result.value.accessToken,
      result.value.refreshToken,
    );
    return response;
  }

  public async logout(request: NextRequest): Promise<NextResponse> {
    const csrfCheck = verifyCsrfToken(request);
    if (csrfCheck.isErr) {
      return this.respond(csrfCheck);
    }

    const accessCookie = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshCookie = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    const authContext = accessCookie
      ? await verifyAccessToken(accessCookie, this.accessSecret)
      : null;

    const result = await this.authService.logout({
      refreshToken: refreshCookie,
      actorId: authContext?.userId ?? null,
      ipAddress: getIpAddress(request.headers),
    });

    const response = this.respond(result, { message: "Logout berhasil" });
    response.cookies.set(
      ACCESS_TOKEN_COOKIE,
      "",
      buildSessionCookieOptions(this.cookieSecure, 0),
    );
    response.cookies.set(
      REFRESH_TOKEN_COOKIE,
      "",
      buildSessionCookieOptions(this.cookieSecure, 0),
    );
    response.cookies.set(
      CSRF_TOKEN_COOKIE,
      "",
      buildCsrfCookieOptions(this.cookieSecure, 0),
    );
    return response;
  }
}
