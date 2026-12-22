import {
  type ApiMeta,
  type ApiResponse,
  ClientApiError,
} from "@/shared/lib/api/api.types";

export interface UnwrappedApiData<T> {
  readonly data: T;
  readonly message: string;
  readonly meta?: ApiMeta;
}

export function unwrapApiResponse<T>(
  response: Response,
  payload: ApiResponse<T>,
): UnwrappedApiData<T> {
  if (!response.ok || !payload.success) {
    const errorBody = payload.success
      ? { code: "UNKNOWN_ERROR", message: "Terjadi kesalahan pada server" }
      : payload.error;
    throw new ClientApiError(
      errorBody.code,
      errorBody.message,
      response.status,
      errorBody.details,
    );
  }

  return {
    data: payload.data,
    message: payload.message,
    meta: payload.meta,
  };
}
