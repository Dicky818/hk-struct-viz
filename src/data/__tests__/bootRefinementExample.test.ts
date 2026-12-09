import { afterEach, describe, expect, it } from 'vitest';
import { bootRefinementExample } from '../bootRefinementExample';
import { openRefinementExample } from '../openRefinementExample';
import { useBeamStore } from '../../store/useBeamStore';
import { useColumnStore } from '../../store/useColumnStore';
import { useSlabStore } from '../../store/useSlabStore';
import { useStairStore } from '../../store/useStairStore';
import { useWallStore } from '../../store/useWallStore';
import { useAppUiStore } from '../../store/useAppUiStore';

const stores = [useBeamStore, useColumnStore, useSlabStore, useStairStore, useWallStore, useAppUiStore] as const;
const initial = stores.map(store => store.getState());
const restore = stores.map(store => {
  const state = store.getState();
  return () => (store.setState as (snapshot: typeof state, replace: true) => void)(state, true);
});
function reset() {
  restore.forEach(resetStore => resetStore());
}
afterEach(reset);

describe('isolated refinement startup', () => {
  it.each(['audit-beam', 'audit-slab', 'audit-column', 'audit-wall', 'slab-uls', 'column-actions', 'wall-cantilever', 'stair-flight'])('matches synchronous compatibility state for %s', async example => {
    openRefinementExample(`?example=${example}`, '');
    const expected = stores.map(store => store.getState());
    reset();
    await bootRefinementExample(`?example=${example}`, '');
    expect(stores.map(store => store.getState())).toEqual(expected);
  });
  it.each(['', '?example=unknown', '?example=BM1'])('does not change ordinary/non-refinement URL %s', async search => {
    await bootRefinementExample(search, '');
    stores.forEach((store, i) => expect(store.getState()).toBe(initial[i]));
  });
  it('gives an explicit shared calculation precedence over every refinement route', async () => {
    for (const example of ['audit-beam', 'audit-slab', 'audit-column', 'audit-wall', 'slab-uls', 'column-actions', 'wall-cantilever', 'stair-flight']) {
      await bootRefinementExample(`?example=${example}`, '#state=encoded-export');
      stores.forEach((store, i) => expect(store.getState()).toBe(initial[i]));
    }
  });
});
