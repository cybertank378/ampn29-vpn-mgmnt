import {
  type ApiRequestOptions,
  type ApiResponse,
  ClientApiError,
} from "@/shared/lib/api/api.types";
import {
  createManagedAbortSignal,
  releaseAbortController,
} from "@/shared/lib/api/apiAbort";
import { attachCsrfHeader } from "@/shared/lib/api/apiCsrf";
import { refreshSessionOnce } from "@/shared/lib/api/apiRefresh";

async function parseJsonSafe<T>(response: Response): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    return {
      success: false,
      error: {
        code: "INVALID_RESPONSE",
        message: "Respons server tidak dapat dibaca",
      },
    };
  }
}

export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
): Promise<{ readonly response: Response; readonly payload: ApiResponse<T> }> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  const hasJsonBody =
    options.body !== undefined && !(options.body instanceof FormData);

  if (hasJsonBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  attachCsrfHeader(method, headers);

  const signal = createManagedAbortSignal(options.abortKey, options.signal);

  try {
    const response = await fetch(url, {
      ...options,
      method,
      headers,
      credentials: "same-origin",
      signal,
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    });

    if (
      response.status === 401 &&
      !options.skipRefresh &&
      !url.startsWith("/api/auth/")
    ) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return apiRequest<T>(url, { ...options, skipRefresh: true });
      }
      throw new ClientApiError(
        "UNAUTHORIZED",
        "Sesi Anda telah berakhir. Silakan masuk kembali.",
        401,
      );
    }

    const payload = await parseJsonSafe<T>(response);
    return { response, payload };
  } finally {
    releaseAbortController(options.abortKey);
  }
}
