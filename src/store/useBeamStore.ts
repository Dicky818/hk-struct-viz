import { create } from 'zustand';
import type { BeamInputs, ViewMode3D } from '../types/structural';
import { HK_BEAM_PRESETS } from '../engine/beamSolver';

const STORAGE_KEY = 'hkstructviz_beam_inputs_v010';

function loadInitialInputs(): BeamInputs {
  // 1. Try URL hash #state=<base64>
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      if (parsed && typeof parsed.spanM === 'number' && typeof parsed.fcu === 'number') {
        return { ...HK_BEAM_PRESETS.residential.inputs, ...parsed };
      }
    }
  } catch {
    // Fallback silently
  }

  // 2. Try LocalStorage
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.spanM === 'number') {
          return { ...HK_BEAM_PRESETS.residential.inputs, ...parsed };
        }
      }
    }
  } catch {
    // Fallback silently
  }

  return HK_BEAM_PRESETS.residential.inputs;
}

interface BeamStoreState {
  inputs: BeamInputs;
  activePreset: string | null;
  viewMode3D: ViewMode3D;
  showNeutralAxis: boolean;
  showLoadArrows: boolean;
  hoverX: number | null;
  selectedStepId: string | null;
  changelogOpen: boolean;

  updateInput: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
  setInputs: (inputs: BeamInputs, presetKey?: string | null) => void;
  applyPreset: (presetKey: string) => void;
  setViewMode3D: (mode: ViewMode3D) => void;
  toggleNeutralAxis: () => void;
  toggleLoadArrows: () => void;
  setHoverX: (x: number | null) => void;
  setSelectedStepId: (id: string | null) => void;
  setChangelogOpen: (open: boolean) => void;
  encodeShareUrl: () => string;
}

export const useBeamStore = create<BeamStoreState>((set, get) => ({
  inputs: loadInitialInputs(),
  activePreset: 'residential',
  viewMode3D: 'rebar',
  showNeutralAxis: false,
  showLoadArrows: true,
  hoverX: null,
  selectedStepId: 'beam.flexure.k_factor',
  changelogOpen: false,

  updateInput: (key, value) =>
    set((state) => {
      const next = { ...state.inputs, [key]: value };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { inputs: next, activePreset: null };
    }),

  setInputs: (inputs, presetKey = null) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inputs));
    } catch {
      // ignore
    }
    set({ inputs, activePreset: presetKey });
  },

  applyPreset: (presetKey) => {
    const preset = HK_BEAM_PRESETS[presetKey];
    if (!preset) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preset.inputs));
    } catch {
      // ignore
    }
    set({ inputs: { ...preset.inputs }, activePreset: presetKey, hoverX: null });
  },

  setViewMode3D: (mode) => set({ viewMode3D: mode }),
  toggleNeutralAxis: () => set((s) => ({ showNeutralAxis: !s.showNeutralAxis })),
  toggleLoadArrows: () => set((s) => ({ showLoadArrows: !s.showLoadArrows })),
  setHoverX: (x) => set({ hoverX: x }),
  setSelectedStepId: (id) => set({ selectedStepId: id }),
  setChangelogOpen: (open) => set({ changelogOpen: open }),

  encodeShareUrl: () => {
    const json = JSON.stringify(get().inputs);
    const encoded = btoa(encodeURIComponent(json));
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#state=${encoded}`;
  },
}));
