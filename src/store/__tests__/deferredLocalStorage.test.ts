import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDeferredLocalStorage, createDeferredPersistence, inputValuesEqual } from '../deferredLocalStorage';

let browser: EventTarget & { localStorage: { setItem: ReturnType<typeof vi.fn> } };
let page: EventTarget & { visibilityState: string };
const disposers: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
  browser = Object.assign(new EventTarget(), { localStorage: { setItem: vi.fn() } });
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  vi.stubGlobal('window', browser);
  vi.stubGlobal('document', page);
});
afterEach(() => {
  disposers.splice(0).forEach((dispose) => dispose());
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function scheduler(readLatest: () => number, write = vi.fn()) {
  const result = createDeferredPersistence({ readLatest, write });
  disposers.push(result.dispose);
  return { ...result, write };
}

describe('deferred persistence', () => {
  it('debounces serialization and stores only the latest canonical value', () => {
    let latest = { value: 1 };
    const stringify = vi.spyOn(JSON, 'stringify');
    const task = createDeferredLocalStorage('inputs', () => latest);
    disposers.push(task.dispose);
    task.schedule();
    vi.advanceTimersByTime(100);
    latest = { value: 2 };
    task.schedule();
    vi.advanceTimersByTime(149);
    expect(stringify).not.toHaveBeenCalled();
    expect(browser.localStorage.setItem).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(browser.localStorage.setItem).toHaveBeenCalledTimes(1);
    expect(browser.localStorage.setItem).toHaveBeenCalledWith('inputs', '{"value":2}');
    vi.runAllTimers();
    expect(stringify).toHaveBeenCalledTimes(1);
  });

  it('reads current canonical state at flush, even if replaced after scheduling', () => {
    let latest = 1;
    const task = scheduler(() => latest);
    task.schedule();
    latest = 50; // preset/import replacement, not a captured snapshot
    task.flush();
    task.flush();
    vi.runAllTimers();
    expect(task.write).toHaveBeenCalledTimes(1);
    expect(task.write).toHaveBeenCalledWith(50);
  });

  it('isolates concurrently pending stores and invalidates cancelled work', () => {
    let a = 1;
    const first = scheduler(() => a);
    const second = scheduler(() => 2);
    first.schedule();
    second.schedule();
    first.cancel();
    a = 3;
    first.schedule();
    second.flush();
    expect(second.write).toHaveBeenCalledTimes(1);
    expect(second.write).toHaveBeenCalledWith(2);
    expect(first.write).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(first.write).toHaveBeenCalledTimes(1);
    expect(first.write).toHaveBeenCalledWith(3);
    vi.runAllTimers();
    expect(first.write).toHaveBeenCalledTimes(1);
  });

  it('rejects already queued stale debounce and max-wait callbacks after cancellation', () => {
    const timeout = vi.spyOn(globalThis, 'setTimeout');
    const task = scheduler(() => 4);
    task.schedule();
    const oldCallbacks = timeout.mock.calls.map(([callback]) => callback as () => void);
    task.cancel();
    task.schedule();
    oldCallbacks.forEach((callback) => callback());
    expect(task.write).not.toHaveBeenCalled();
    task.flush();
    expect(task.write).toHaveBeenCalledTimes(1);
    expect(task.write).toHaveBeenCalledWith(4);
  });

  it('bounds writes during an uninterrupted drag with max-wait', () => {
    let latest = 0;
    const task = scheduler(() => latest);
    task.schedule();
    for (let i = 1; i <= 9; i += 1) {
      vi.advanceTimersByTime(100);
      latest = i;
      task.schedule();
    }
    expect(task.write).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(task.write).toHaveBeenCalledTimes(1);
    expect(task.write).toHaveBeenCalledWith(9);
  });

  it.each(['blur', 'pointerup', 'pointercancel', 'keyup', 'pagehide'])('flushes on %s exactly once', (event) => {
    const task = scheduler(() => 8);
    task.schedule();
    browser.dispatchEvent(new Event(event));
    browser.dispatchEvent(new Event(event));
    vi.runAllTimers();
    expect(task.write).toHaveBeenCalledTimes(1);
    expect(task.write).toHaveBeenCalledWith(8);
  });

  it('flushes only hidden visibility transitions and detaches disposed listeners', () => {
    const task = scheduler(() => 7);
    task.schedule();
    page.dispatchEvent(new Event('visibilitychange'));
    expect(task.write).not.toHaveBeenCalled();
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    expect(task.write).toHaveBeenCalledTimes(1);
    expect(task.write).toHaveBeenCalledWith(7);
    task.schedule();
    task.dispose();
    browser.dispatchEvent(new Event('pagehide'));
    vi.runAllTimers();
    expect(task.write).toHaveBeenCalledTimes(1);
  });

  it('does not lose a reentrant edit scheduled by the writer', () => {
    let latest = 1;
    const write = vi.fn(() => {
      if (latest === 1) { latest = 2; task.schedule(); }
    });
    const task = scheduler(() => latest, write);
    task.schedule();
    task.flush();
    vi.advanceTimersByTime(150);
    expect(write.mock.calls).toEqual([[1], [2]]);
  });

  it('tolerates storage errors without retaining a broken pending batch', () => {
    const write = vi.fn(() => { throw new Error('quota'); });
    const task = scheduler(() => 1, write);
    task.schedule();
    expect(() => task.flush()).not.toThrow();
    vi.runAllTimers();
    expect(write).toHaveBeenCalledTimes(1);
    task.schedule();
    task.flush();
    expect(write).toHaveBeenCalledTimes(2);
  });
});

describe('canonical equality without JSON', () => {
  it('compares nested input arrays by value and distinguishes missing fields', () => {
    expect(inputValuesEqual({ spans: [2, 3], cases: [{ enabled: true }] }, { spans: [2, 3], cases: [{ enabled: true }] })).toBe(true);
    expect(inputValuesEqual({ spans: [2, 3] }, { spans: [2, 4] })).toBe(false);
    expect(inputValuesEqual(Array(2), [])).toBe(false);
    expect(inputValuesEqual({ optional: undefined }, {})).toBe(false);
    expect(inputValuesEqual({ v: NaN }, { v: NaN })).toBe(true);
    expect(inputValuesEqual([], {})).toBe(false);
  });
});
