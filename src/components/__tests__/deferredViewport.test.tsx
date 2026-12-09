import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { ReactElement } from 'react';

// A small hook harness tests the gate without introducing a DOM dependency.
const hooks = vi.hoisted(() => ({ values: [] as unknown[], cursor: 0, effects: [] as (() => void | (() => void))[], element: null as unknown }));
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useRef: () => ({ current: hooks.element }),
    useEffect: (effect: () => void | (() => void)) => { if (!hooks.effects.length) hooks.effects.push(effect); },
    useState: (initial: unknown) => {
      const index = hooks.cursor++;
      if (!(index in hooks.values)) hooks.values[index] = initial;
      return [hooks.values[index], (value: unknown) => { hooks.values[index] = typeof value === 'function' ? value(hooks.values[index]) : value; }];
    },
  };
});
import { DeferredViewport, isViewportInView } from '../DeferredViewport';

let rect: { top: number; bottom: number; left: number; right: number };
let intersect: (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void;
let cleanup: (() => void) | undefined;
let listeners: Record<string, () => void>;
let print: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };
const children = vi.fn((visible: boolean) => <div data-visible={visible}>Canvas stand-in</div>);
function render() {
  hooks.cursor = 0;
  return DeferredViewport({ className: 'h-[295px] sm:h-[325px] shrink-0', testId: 'slab-viewport-slot', children });
}
function commit() { cleanup = hooks.effects[0]() || undefined; }
function observer(visible: boolean) { intersect([{ isIntersecting: visible, intersectionRatio: visible ? 1 : 0 }]); }

beforeEach(() => {
  hooks.values = []; hooks.effects = []; hooks.cursor = 0; cleanup = undefined;
  children.mockClear(); listeners = {};
  rect = { top: 1200, bottom: 1495, left: 0, right: 300 };
  hooks.element = { getBoundingClientRect: () => rect, parentElement: null };
  print = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('window', {
    innerHeight: 900, innerWidth: 1440, matchMedia: () => print,
    addEventListener: (name: string, fn: () => void) => { listeners[name] = fn; }, removeEventListener: vi.fn(),
  });
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('getComputedStyle', () => ({ overflowX: 'visible', overflowY: 'visible' }));
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => { fn(); return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof intersect) { intersect = callback; }
    observe() {} disconnect() {}
  });
});
afterEach(() => { cleanup?.(); vi.unstubAllGlobals(); });

describe('deferred viewport gate', () => {
  it('reserves geometry and does not invoke the lazy child before visibility', () => {
    const slot = render(); commit(); render();
    expect(slot.props.className).toContain('h-[295px]');
    expect(slot.props['data-testid']).toBe('slab-viewport-slot');
    expect(children).not.toHaveBeenCalled();
  });
  it('activates an on-screen desktop slot immediately after commit', () => {
    rect = { top: 150, bottom: 445, left: 350, right: 900 };
    render(); commit(); render();
    expect(children).toHaveBeenLastCalledWith(true);
  });
  it('retains the mounted child offscreen and resumes with actual visibility', () => {
    render(); commit(); observer(true); render();
    expect(children).toHaveBeenLastCalledWith(true);
    observer(false); const offscreen = render();
    expect(offscreen.props['data-activated']).toBe(true);
    expect(children).toHaveBeenLastCalledWith(false);
    observer(true); render(); expect(children).toHaveBeenLastCalledWith(true);
  });
  it('offers bilingual native-button activation without Observer', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const slot = render(); commit();
    const placeholder = slot.props.children as ReactElement;
    const button = placeholder.props.children[1] as ReactElement;
    expect(button.type).toBe('button');
    expect(button.props.children).toContain('啟用 3D');
    expect(button.props.children).toContain('Activate 3D');
    button.props.onClick(); render();
    expect(children).toHaveBeenLastCalledWith(false);
  });
  it('uses nested-scroll fallback when Observer is unavailable', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(); commit(); rect = { top: 120, bottom: 415, left: 0, right: 300 };
    listeners.scroll(); render(); expect(children).toHaveBeenLastCalledWith(true);
  });
  it('does not activate initially in print and pauses retained children for native printing', () => {
    rect = { top: 120, bottom: 415, left: 0, right: 300 };
    print.matches = true; render(); commit(); render(); expect(children).not.toHaveBeenCalled();
    print.matches = false; listeners.afterprint(); render(); expect(children).toHaveBeenLastCalledWith(true);
    listeners.beforeprint(); render(); expect(children).toHaveBeenLastCalledWith(false);
  });
  it('accounts for a clipped desktop scroll pane, not only the screen rectangle', () => {
    rect = { top: 120, bottom: 415, left: 350, right: 900 };
    const parent = { getBoundingClientRect: () => ({ top: 450, bottom: 850, left: 350, right: 900 }), parentElement: null };
    hooks.element = { getBoundingClientRect: () => rect, parentElement: parent };
    vi.stubGlobal('getComputedStyle', () => ({ overflowX: 'visible', overflowY: 'auto' }));
    expect(isViewportInView(hooks.element as HTMLElement)).toBe(false);
  });
});

describe('workspace performance contracts', () => {
  for (const kind of ['Beam', 'Slab']) {
    it(`${kind}: hover subscriptions stay below workspace and print remains synchronous`, () => {
      const source = readFileSync(new URL(`../${kind}Workspace.tsx`, import.meta.url), 'utf8');
      const hover = kind === 'Beam' ? 'hoverX' : 'hoverPosX';
      const identity = kind === 'Beam' ? ' selectedSection: _section,' : '';
      expect(source).toContain(`const { ${hover}: _hover,${identity} ...workspace } = state;`);
      expect(source).not.toContain(`const ${kind.toLowerCase()}Store = use${kind}Store();`);
      expect(source).toContain(`testId="${kind.toLowerCase()}-viewport-slot"`);
      expect(source).toContain('visible={visible}');
      expect(source).toContain('const printSheet = useMemo');
      expect(source).toContain('hidden print:block');
      expect(source).not.toContain('useDeferredValue');
    });
  }
});
