const controllers = new Map<string, AbortController>();

export function createManagedAbortSignal(
  key?: string,
  externalSignal?: AbortSignal | null,
): AbortSignal | undefined {
  if (!key) {
    return externalSignal ?? undefined;
  }

  const existing = controllers.get(key);
  if (existing) {
    existing.abort();
  }

  const controller = new AbortController();
  controllers.set(key, controller);

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener(
        "abort",
        () => controller.abort(externalSignal.reason),
        { once: true },
      );
    }
  }

  return controller.signal;
}

export function releaseAbortController(key?: string): void {
  if (key) {
    controllers.delete(key);
  }
}

export function abortRequest(key: string): void {
  const existing = controllers.get(key);
  if (existing) {
    existing.abort();
    controllers.delete(key);
  }
}
