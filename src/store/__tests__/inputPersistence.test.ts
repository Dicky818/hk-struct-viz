import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HK_BEAM_PRESETS } from '../../engine/beamSolver';
import { useBeamStore } from '../useBeamStore';
import { HK_SLAB_PRESETS, useSlabStore } from '../useSlabStore';

const beamKey = 'hkstructviz_beam_inputs_v050';
const slabKey = 'hkstructviz_slab_state_v040';
let storage: Map<string, string>;
let setItem: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  storage = new Map();
  setItem = vi.fn((key: string, value: string) => storage.set(key, value));
  vi.stubGlobal('window', Object.assign(new EventTarget(), {
    localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem },
    location: { origin: 'https://example.test', pathname: '/hk-struct-viz/', search: '', hash: '' },
  }));
  vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
  useBeamStore.getState().applyPreset('residential');
  useSlabStore.getState().applyPreset('commercial_flat_slab');
  setItem.mockClear();
});
afterEach(() => {
  useBeamStore.getState().flushInputsPersistence();
  useSlabStore.getState().flushInputsPersistence();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function saved(key: string) { return JSON.parse(storage.get(key)!); }

describe('canonical inputs remain synchronous with deferred persistence', () => {
  it('commits every beam/slab value immediately, serializes only once per store', () => {
    const stringify = vi.spyOn(JSON, 'stringify');
    for (let i = 0; i < 30; i += 1) {
      useBeamStore.getState().updateInput('widthMm', 300 + i);
      useSlabStore.getState().setInput('thicknessMm', 200 + i);
      expect(useBeamStore.getState().inputs.widthMm).toBe(300 + i);
      expect(useSlabStore.getState().inputs.thicknessMm).toBe(200 + i);
    }
    expect(stringify).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(setItem).toHaveBeenCalledTimes(2);
    expect(saved(beamKey).widthMm).toBe(329);
    expect(saved(slabKey).thicknessMm).toBe(229);
  });

  it('retains preset and input identity on actual no-ops, including same hover', () => {
    const beam = useBeamStore.getState();
    const slab = useSlabStore.getState();
    const notifyBeam = vi.fn();
    const notifySlab = vi.fn();
    const unsubBeam = useBeamStore.subscribe(notifyBeam);
    const unsubSlab = useSlabStore.subscribe(notifySlab);
    try {
      beam.updateInput('widthMm', beam.inputs.widthMm);
      beam.setActiveLoadCaseId(beam.inputs.activeLoadCaseId!);
      beam.updateLoadCase(beam.inputs.loadCases![0].id, { enabled: true });
      beam.removeLoadCase('not-present');
      beam.setHoverX(beam.hoverX);
      slab.setInput('thicknessMm', slab.inputs.thicknessMm);
      slab.setHoverPosX(slab.hoverPosX);
      expect(useBeamStore.getState()).toBe(beam);
      expect(useSlabStore.getState()).toBe(slab);
      expect(notifyBeam).not.toHaveBeenCalled();
      expect(notifySlab).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(setItem).not.toHaveBeenCalled();
    } finally { unsubBeam(); unsubSlab(); }
  });

  it('normalizes coupled beam values before deciding a same-key request is a no-op', () => {
    const original = useBeamStore.getState().inputs;
    useBeamStore.getState().setInputs({ ...original, pointLoadPosM: original.spanM + 10 });
    setItem.mockClear();
    useBeamStore.getState().updateInput('spanM', original.spanM);
    expect(useBeamStore.getState().inputs.pointLoadPosM).toBe(original.spanM);
    expect(setItem).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(saved(beamKey).pointLoadPosM).toBe(original.spanM);
  });

  it('compares span edits after clamp/round and preserves last-enabled load case', () => {
    const beam = useBeamStore.getState();
    beam.updateSpanLength(0, 0.2);
    expect(useBeamStore.getState().inputs.spanLengthsM![0]).toBe(1);
    useBeamStore.getState().flushInputsPersistence();
    const normalized = useBeamStore.getState();
    normalized.updateSpanLength(0, -2);
    expect(useBeamStore.getState()).toBe(normalized);
    const onlyCase = normalized.inputs.loadCases![0];
    normalized.setInputs({ ...normalized.inputs, loadCases: [{ ...onlyCase, enabled: true }] });
    const single = useBeamStore.getState();
    single.updateLoadCase(onlyCase.id, { enabled: false });
    expect(useBeamStore.getState()).toBe(single);
  });

  it('preset/reset supersedes pending edits immediately with no stale later overwrite', () => {
    useBeamStore.getState().updateInput('widthMm', 999);
    useSlabStore.getState().setInput('thicknessMm', 999);
    useBeamStore.getState().applyPreset('residential');
    useSlabStore.getState().applyPreset('transfer_plate');
    expect(saved(beamKey)).toEqual(HK_BEAM_PRESETS.residential.inputs);
    expect(saved(slabKey)).toEqual(HK_SLAB_PRESETS.transfer_plate.inputs);
    expect(setItem).toHaveBeenCalledTimes(2);
    vi.runAllTimers();
    expect(setItem).toHaveBeenCalledTimes(2);
  });

  it('imports preserve beam migration and all slab transfer fields while superseding queued edits', () => {
    useBeamStore.getState().updateInput('widthMm', 999);
    const beamImport = { ...HK_BEAM_PRESETS.residential.inputs, widthMm: 444 };
    delete beamImport.selfWeightFlangeWidthMm;
    useBeamStore.getState().setInputs(beamImport);
    expect(saved(beamKey).widthMm).toBe(444);
    expect(saved(beamKey)).not.toHaveProperty('selfWeightFlangeWidthMm');
    useSlabStore.getState().setInput('thicknessMm', 999);
    const slabImport = { ...HK_SLAB_PRESETS.transfer_plate.inputs, transferUpperLoadGkKN: 8765, transferEccXmm: 42 };
    useSlabStore.getState().setInputs(slabImport);
    expect(saved(slabKey)).toEqual(slabImport);
    vi.runAllTimers();
    expect(saved(beamKey).widthMm).toBe(444);
    expect(saved(slabKey)).toEqual(slabImport);
  });

  it('share URLs use current canonical inputs before pending persistence has run', () => {
    useBeamStore.getState().updateInput('widthMm', 432);
    useSlabStore.getState().setInput('transferUpperLoadGkKN', 7777);
    const decode = (url: string) => JSON.parse(decodeURIComponent(atob(url.split('#state=')[1])));
    expect(decode(useBeamStore.getState().encodeShareUrl()).widthMm).toBe(432);
    expect(decode(useSlabStore.getState().encodeShareUrl()).inputs.transferUpperLoadGkKN).toBe(7777);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('persistence reads the final value after a nested store subscriber edit', () => {
    const unsubscribe = useBeamStore.subscribe((state, previous) => {
      if (state.inputs.widthMm === 400 && previous.inputs.widthMm !== 400) {
        state.updateInput('widthMm', 450);
      }
    });
    try {
      useBeamStore.getState().updateInput('widthMm', 400);
      useBeamStore.getState().flushInputsPersistence();
      expect(saved(beamKey).widthMm).toBe(450);
      vi.runAllTimers();
      expect(setItem).toHaveBeenCalledTimes(1);
    } finally { unsubscribe(); }
  });
});
