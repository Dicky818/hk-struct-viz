import { create } from 'zustand';
import {
  DEFAULT_PAD_FOOTING_INPUTS,
  type PadFootingInputs,
} from '../engine/padFootingSolver';

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function parsePadFootingProject(raw: unknown): PadFootingInputs | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const inp = (o.inputs && typeof o.inputs === 'object' ? o.inputs : o) as Record<string, unknown>;
  if (typeof inp.lxM !== 'number' || typeof inp.lyM !== 'number' || typeof inp.thicknessMm !== 'number') {
    return null;
  }
  // A worked example is not site evidence. Keep finite zero/negative inputs
  // visible for correction; the existing solver rejects them. Never coerce strings.
  const qa = inp.soilBearingKPa;
  return {
    ...clone(DEFAULT_PAD_FOOTING_INPUTS),
    ...(clone(inp) as Partial<PadFootingInputs>),
    soilBearingKPa: typeof qa === 'number' && Number.isFinite(qa) ? qa : null,
    soilProvenanceNote: typeof inp.soilProvenanceNote === 'string' ? inp.soilProvenanceNote : '',
  };
}

// The navigation store selects the element from #state, but does not restore
// its data. Use the file importer for this element's own share payload too.
export function initialPadFootingInputs(hash: string): PadFootingInputs {
  if (hash.startsWith('#state=')) {
    try {
      const shared = JSON.parse(decodeURIComponent(atob(hash.slice(7))));
      if (shared?.element === 'pad-footing') {
        return parsePadFootingProject(shared) ?? {
          ...clone(DEFAULT_PAD_FOOTING_INPUTS), soilBearingKPa: null, soilProvenanceNote: '',
        };
      }
    } catch { /* A corrupt share supplies no geotechnical evidence. */
      return { ...clone(DEFAULT_PAD_FOOTING_INPUTS), soilBearingKPa: null, soilProvenanceNote: '' };
    }
  }
  return clone(DEFAULT_PAD_FOOTING_INPUTS);
}

interface PadFootingStoreState {
  inputs: PadFootingInputs;
  viewMode: '3d' | '2d';
  selectedStepId: string | null;
  setInputs: (inputs: PadFootingInputs) => void;
  updateInput: <K extends keyof PadFootingInputs>(key: K, value: PadFootingInputs[K]) => void;
  setViewMode: (m: '3d' | '2d') => void;
  setSelectedStepId: (id: string | null) => void;
  reset: () => void;
}

export const usePadFootingStore = create<PadFootingStoreState>((set) => ({
  inputs: initialPadFootingInputs(typeof window === 'undefined' ? '' : window.location.hash),
  viewMode: '3d',
  selectedStepId: 'pf.sls.bearing',

  setInputs: (inputs) => set({ inputs: clone(inputs) }),
  updateInput: (key, value) =>
    set((s) => ({
      inputs: { ...s.inputs, [key]: value },
    })),
  setViewMode: (viewMode) => set({ viewMode }),
  setSelectedStepId: (selectedStepId) => set({ selectedStepId }),
  reset: () => set({ inputs: clone(DEFAULT_PAD_FOOTING_INPUTS) }),
}));
