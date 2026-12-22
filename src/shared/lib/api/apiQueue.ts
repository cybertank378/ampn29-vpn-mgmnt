type QueueEntry = {
  readonly resolve: (ok: boolean) => void;
};

let isRefreshing = false;
const waiters: QueueEntry[] = [];

export function getIsRefreshing(): boolean {
  return isRefreshing;
}

export function setRefreshingState(active: boolean): void {
  isRefreshing = active;
}

export function enqueueRefreshWaiter(): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    waiters.push({ resolve });
  });
}

export function flushRefreshQueue(succeeded: boolean): void {
  const pending = waiters.splice(0, waiters.length);
  for (const entry of pending) {
    entry.resolve(succeeded);
  }
}
