export interface DeferredPersistenceOptions<T> {
  readLatest: () => T;
  write: (value: T) => void;
  delayMs?: number;
  maxWaitMs?: number;
}

/** One pending write per store, never a captured input snapshot. */
export function createDeferredPersistence<T>({
  readLatest,
  write,
  delayMs = 150,
  maxWaitMs = 1000,
}: DeferredPersistenceOptions<T>) {
  let pending = false;
  let revision = 0;
  let batchRevision = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let maxWaitTimer: ReturnType<typeof setTimeout> | undefined;
  let detach: (() => void) | undefined;

  function clearPending() {
    pending = false;
    revision += 1;
    batchRevision += 1;
    clearTimeout(debounceTimer);
    clearTimeout(maxWaitTimer);
    debounceTimer = undefined;
    maxWaitTimer = undefined;
    detach?.();
    detach = undefined;
  }

  function flush() {
    if (!pending) return;
    // Clear first: a reentrant write that schedules another edit owns new timers.
    clearPending();
    try {
      write(readLatest());
    } catch {
      // Persistence is best effort (unavailable storage, security or quota errors).
    }
  }

  function attachLifecycle() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const interactionEvents = ['blur', 'pointerup', 'pointercancel', 'keyup'] as const;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    interactionEvents.forEach((event) => window.addEventListener(event, flush, true));
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    detach = () => {
      interactionEvents.forEach((event) => window.removeEventListener(event, flush, true));
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  function schedule() {
    const wasPending = pending;
    pending = true;
    const scheduledRevision = ++revision;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (pending && revision === scheduledRevision) flush();
    }, delayMs);
    if (!wasPending) {
      attachLifecycle();
      // This timer deliberately spans successive edits, bounding continuous drags.
      const scheduledBatch = batchRevision;
      maxWaitTimer = setTimeout(() => {
        if (pending && batchRevision === scheduledBatch) flush();
      }, maxWaitMs);
    }
  }

  return { schedule, flush, cancel: clearPending, dispose: clearPending };
}

export function createDeferredLocalStorage<T>(key: string, readLatest: () => T) {
  return createDeferredPersistence({
    readLatest,
    write: (value) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    },
  });
}

/** Compare canonical plain input data without serializing in interaction handlers. */
export function inputValuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return aKeys.every((key) => Object.prototype.hasOwnProperty.call(right, key)
    && inputValuesEqual(left[key], right[key]));
}
