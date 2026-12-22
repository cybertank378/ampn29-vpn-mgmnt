import type { ApiRequestOptions } from "@/shared/lib/api/api.types";
import { apiRequest } from "@/shared/lib/api/apiRequest";
import {
  type UnwrappedApiData,
  unwrapApiResponse,
} from "@/shared/lib/api/unwrapApiResponse";

export function createApiExecutor(basePath: string) {
  return async function execute<T>(
    subPath = "",
    options: ApiRequestOptions = {},
  ): Promise<UnwrappedApiData<T>> {
    const targetUrl = `${basePath}${subPath}`;
    const { response, payload } = await apiRequest<T>(targetUrl, options);
    return unwrapApiResponse(response, payload);
  };
}
