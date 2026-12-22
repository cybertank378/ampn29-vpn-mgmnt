import {
  type RequestContextData,
  requestContextStorage,
} from "@/libs/requestContext";

export function runWithRequestContext<T>(
  context: RequestContextData,
  fn: () => Promise<T>,
): Promise<T> {
  return requestContextStorage.run(context, fn);
}
