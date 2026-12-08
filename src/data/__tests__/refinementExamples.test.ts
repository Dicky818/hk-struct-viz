import { afterEach, describe, expect, it } from 'vitest';
import { readRefinementExample } from '../refinementRoute';
import { openRefinementExample } from '../openRefinementExample';
import { useBeamStore } from '../../store/useBeamStore';
import { useColumnStore } from '../../store/useColumnStore';
import { useSlabStore } from '../../store/useSlabStore';

const initial = [useBeamStore.getState(), useColumnStore.getState(), useSlabStore.getState()] as const;
afterEach(() => {
  useBeamStore.setState(initial[0], true);
  useColumnStore.setState(initial[1], true);
  useSlabStore.setState(initial[2], true);
});

describe('worked example routes', () => {
  it('does not intercept the previous beam links or an unknown example', () => {
    for (const query of ['', '?example=beam-workings&step=uls', '?example=unknown']) {
      expect(readRefinementExample(query, '')).toBeNull();
      openRefinementExample(query, '');
      expect(useBeamStore.getState()).toBe(initial[0]);
    }
  });
  it.each(['slab-uls', 'column-actions'])('gives shared state precedence even when %s is requested', example => {
    openRefinementExample(`?example=${example}`, '#state=encoded-export');
    expect(useBeamStore.getState()).toBe(initial[0]);
    expect(useSlabStore.getState()).toBe(initial[2]);
    expect(useColumnStore.getState()).toBe(initial[1]);
  });
  it('opens the correct slab, leaves other inputs alone and starts with self-weight included', () => {
    openRefinementExample('?example=slab-uls', '');
    expect(useBeamStore.getState().activeElement).toBe('slab');
    expect(useSlabStore.getState()).toMatchObject({selectedStepId: 'slab.load', inputs: {thicknessMm: 160, lxM: 4, includeSelfWeight: true}});
    expect(useColumnStore.getState()).toBe(initial[1]);
  });
  it('opens the same-section column example without overwriting slab inputs or a stale support warning', () => {
    useColumnStore.setState({ supportError: 'previous rejected setting' });
    openRefinementExample('?example=column-actions', '');
    expect(useBeamStore.getState().activeElement).toBe('column');
    expect(useColumnStore.getState()).toMatchObject({selectedStepId: 'col.exact.biaxial', supportError: null});
    expect(useColumnStore.getState().inputs.loadCases.some(lc => lc.id === 'LC-A')).toBe(true);
    expect(useSlabStore.getState()).toBe(initial[2]);
  });
});
