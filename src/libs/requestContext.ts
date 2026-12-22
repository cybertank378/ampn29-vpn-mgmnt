import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContextData {
  readonly requestId: string;
  readonly ipAddress: string;
  readonly userId?: number;
  readonly role?: string;
}

export const requestContextStorage =
  new AsyncLocalStorage<RequestContextData>();

export function getRequestContext(): RequestContextData | undefined {
  return requestContextStorage.getStore();
}
