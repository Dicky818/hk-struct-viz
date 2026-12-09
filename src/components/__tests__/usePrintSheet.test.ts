import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePrintSheet } from '../usePrintSheet';

const state = vi.hoisted(() => ({ value: false, cleanup: undefined as undefined | (() => void) }));
vi.mock('react', () => ({
  useState: (initial: () => boolean) => [state.value = initial(), (v: boolean) => { state.value = v; }],
  useLayoutEffect: (setup: () => () => void) => { state.cleanup = setup(); },
}));
vi.mock('react-dom', () => ({ flushSync: (fn: () => void) => fn() }));

let win: EventTarget;
let media: EventTarget & { matches: boolean };
function flip(matches: boolean) {
  media.matches = matches;
  media.dispatchEvent(Object.assign(new Event('change'), { matches }));
}
beforeEach(() => {
  media = Object.assign(new EventTarget(), { matches: false });
  win = Object.assign(new EventTarget(), { matchMedia: () => media });
  vi.stubGlobal('window', win);
});
afterEach(() => { state.cleanup?.(); vi.unstubAllGlobals(); });

describe('synchronous A4 snapshot', () => {
  it('keeps the same sheet through Chromium pagination media transitions', () => {
    expect(usePrintSheet()).toBe(false);
    win.dispatchEvent(new Event('beforeprint'));
    expect(state.value).toBe(true);
    for (const matches of [false, true, false]) { flip(matches); expect(state.value).toBe(true); }
    win.dispatchEvent(new Event('afterprint'));
    expect(state.value).toBe(false);
  });
  it('also follows explicit print-media emulation without native events', () => {
    usePrintSheet(); flip(true); expect(state.value).toBe(true);
    flip(false); expect(state.value).toBe(false);
  });
  it('mounts if the browser was already printing when the workspace opened', () => {
    media.matches = true; expect(usePrintSheet()).toBe(true);
  });
});
