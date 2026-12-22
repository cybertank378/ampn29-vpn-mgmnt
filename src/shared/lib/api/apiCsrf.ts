import { CSRF_HEADER_NAME, CSRF_TOKEN_COOKIE } from "@/security/cookieConfig";

const MUTATION_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export function readCsrfTokenFromCookie(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const segments = document.cookie.split(";");
  for (const segment of segments) {
    const trimmed = segment.trim();
    if (trimmed.startsWith(`${CSRF_TOKEN_COOKIE}=`)) {
      return decodeURIComponent(trimmed.slice(CSRF_TOKEN_COOKIE.length + 1));
    }
  }
  return null;
}

export function attachCsrfHeader(method: string, headers: Headers): Headers {
  if (!MUTATION_METHODS.has(method.toUpperCase())) {
    return headers;
  }

  const token = readCsrfTokenFromCookie();
  if (token && !headers.has(CSRF_HEADER_NAME)) {
    headers.set(CSRF_HEADER_NAME, token);
  }
  return headers;
}
