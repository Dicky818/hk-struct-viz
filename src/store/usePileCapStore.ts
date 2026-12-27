import { create } from 'zustand';
import {
  DEFAULT_PILE_CAP_INPUTS,
  type PileCapInputs,
} from '../engine/pileCapSolver';

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function parsePileCapProject(raw: unknown): PileCapInputs | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const inp = (o.inputs && typeof o.inputs === 'object' ? o.inputs : o) as Record<string, unknown>;
  if (
    (inp.pileCount !== 2 && inp.pileCount !== 3 && inp.pileCount !== 4) ||
    typeof inp.pileDiaMm !== 'number' ||
    typeof inp.thicknessMm !== 'number'
  ) {
    return null;
  }
  // Never synthesize a missing allowable pile working load or GI provenance note.
  const pAllow = inp.pileAllowableLoadKN;
  return {
    ...clone(DEFAULT_PILE_CAP_INPUTS),
    ...(clone(inp) as Partial<PileCapInputs>),
    pileAllowableLoadKN: typeof pAllow === 'number' && Number.isFinite(pAllow) ? pAllow : null,
    pileProvenanceNote: typeof inp.pileProvenanceNote === 'string' ? inp.pileProvenanceNote : '',
  };
}

export function initialPileCapInputs(hash: string): PileCapInputs {
  if (hash.startsWith('#state=')) {
    try {
      const shared = JSON.parse(decodeURIComponent(atob(hash.slice(7))));
      if (shared?.element === 'pile-cap') {
        return (
          parsePileCapProject(shared) ?? {
            ...clone(DEFAULT_PILE_CAP_INPUTS),
            pileAllowableLoadKN: null,
            pileProvenanceNote: '',
          }
        );
      }
    } catch {
      return {
        ...clone(DEFAULT_PILE_CAP_INPUTS),
        pileAllowableLoadKN: null,
        pileProvenanceNote: '',
      };
    }
  }
  return clone(DEFAULT_PILE_CAP_INPUTS);
}

interface PileCapStoreState {
  inputs: PileCapInputs;
  viewMode: '3d' | '2d';
  selectedStepId: string | null;
  setInputs: (inputs: PileCapInputs) => void;
  updateInput: <K extends keyof PileCapInputs>(key: K, value: PileCapInputs[K]) => void;
  setViewMode: (m: '3d' | '2d') => void;
  setSelectedStepId: (id: string | null) => void;
  reset: () => void;
}

export const usePileCapStore = create<PileCapStoreState>((set) => ({
  inputs: initialPileCapInputs(typeof window === 'undefined' ? '' : window.location.hash),
  viewMode: '3d',
  selectedStepId: 'pc.truss.tension',

  setInputs: (inputs) => set({ inputs: clone(inputs) }),
  updateInput: (key, value) =>
    set((s) => ({
      inputs: { ...s.inputs, [key]: value },
    })),
  setViewMode: (viewMode) => set({ viewMode }),
  setSelectedStepId: (selectedStepId) => set({ selectedStepId }),
  reset: () => set({ inputs: clone(DEFAULT_PILE_CAP_INPUTS) }),
}));
