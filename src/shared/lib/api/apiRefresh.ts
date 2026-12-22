import { attachCsrfHeader } from "@/shared/lib/api/apiCsrf";
import {
  enqueueRefreshWaiter,
  flushRefreshQueue,
  getIsRefreshing,
  setRefreshingState,
} from "@/shared/lib/api/apiQueue";

export async function refreshSessionOnce(): Promise<boolean> {
  if (getIsRefreshing()) {
    return enqueueRefreshWaiter();
  }

  setRefreshingState(true);
  try {
    const headers = attachCsrfHeader("POST", new Headers());
    const response = await fetch("/api/auth/refresh-token", {
      method: "POST",
      headers,
      credentials: "same-origin",
    });

    const succeeded = response.ok;
    flushRefreshQueue(succeeded);
    return succeeded;
  } catch {
    flushRefreshQueue(false);
    return false;
  } finally {
    setRefreshingState(false);
  }
}
