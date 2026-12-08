import { create } from 'zustand';
import type {
  ColumnDiagramTab,
  ColumnInputs,
  ColumnLoadCase,
  ViewMode3D,
} from '../types/structural';
import { HK_COLUMN_PRESETS, validateColumnEndConditions } from '../engine/columnSolver';

const COL_STORAGE_KEY = 'hkstructviz_column_inputs_v030';
let initialSupportError: string | null = null;

function supportError(inputs: ColumnInputs): string | null {
  try {
    validateColumnEndConditions(inputs);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function cloneInputs(src: ColumnInputs): ColumnInputs {
  return {
    ...src,
    loadCases: src.loadCases.map((c) => ({ ...c,
      ...(c.sameSectionShear ? { sameSectionShear: { ...c.sameSectionShear } } : {}),
    })),
  };
}

function loadInitialColumnInputs(): ColumnInputs {
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      if (parsed && parsed.element === 'column' && parsed.inputs && typeof parsed.inputs.clearHeightM === 'number') {
        const next = { ...cloneInputs(HK_COLUMN_PRESETS.residential_rect.inputs), ...parsed.inputs };
        initialSupportError = supportError(next);
        if (!initialSupportError) return next;
        // Never reinterpret a stored free end as nominally restrained.
        return cloneInputs(HK_COLUMN_PRESETS.residential_rect.inputs);
      }
    }
  } catch {
    // ignore
  }

  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(COL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.clearHeightM === 'number' && Array.isArray(parsed.loadCases)) {
          const next = { ...cloneInputs(HK_COLUMN_PRESETS.residential_rect.inputs), ...parsed };
          initialSupportError = supportError(next);
          if (!initialSupportError) return next;
          return cloneInputs(HK_COLUMN_PRESETS.residential_rect.inputs);
        }
      }
    }
  } catch {
    // ignore
  }

  return cloneInputs(HK_COLUMN_PRESETS.residential_rect.inputs);
}

function persistColumn(inputs: ColumnInputs) {
  try {
    window.localStorage.setItem(COL_STORAGE_KEY, JSON.stringify(inputs));
  } catch {
    // ignore
  }
}

interface ColumnStoreState {
  inputs: ColumnInputs;
  /** Rejected attempted state; results must be hidden until a valid update/preset. */
  supportError: string | null;
  activePreset: string | null;
  viewMode3D: ViewMode3D;
  diagramTab: ColumnDiagramTab;
  showLoadArrows: boolean;
  showSectionOverlay: boolean;
  selectedStepId: string | null;

  updateInput: <K extends keyof ColumnInputs>(key: K, value: ColumnInputs[K]) => void;
  setInputs: (inputs: ColumnInputs, presetKey?: string | null) => void;
  applyPreset: (presetKey: string) => void;
  setActiveLoadCase: (id: string) => void;
  updateLoadCase: <K extends keyof ColumnLoadCase>(
    id: string,
    key: K,
    value: ColumnLoadCase[K]
  ) => void;
  addLoadCase: () => void;
  removeLoadCase: (id: string) => void;
  setViewMode3D: (mode: ViewMode3D) => void;
  setDiagramTab: (tab: ColumnDiagramTab) => void;
  toggleLoadArrows: () => void;
  toggleSectionOverlay: () => void;
  setSelectedStepId: (id: string | null) => void;
  encodeShareUrl: () => string;
}

export const useColumnStore = create<ColumnStoreState>((set, get) => ({
  inputs: loadInitialColumnInputs(),
  supportError: initialSupportError,
  activePreset: 'residential_rect',
  viewMode3D: 'rebar',
  diagramTab: 'nm-2d',
  showLoadArrows: true,
  showSectionOverlay: true,
  selectedStepId: 'col.exact.biaxial',

  updateInput: (key, value) =>
    set((state) => {
      const next: ColumnInputs = { ...state.inputs, [key]: value };
      const error = supportError(next);
      if (error) return { supportError: error, activePreset: null };
      persistColumn(next);
      return { inputs: next, supportError: null, activePreset: null };
    }),

  setInputs: (rawInputs, presetKey = null) => {
    const merged = { ...HK_COLUMN_PRESETS.residential_rect.inputs, ...rawInputs };
    const error = supportError(merged);
    if (error) {
      set({ supportError: error, activePreset: null });
      return;
    }
    const next = cloneInputs(merged);
    persistColumn(next);
    set({ inputs: next, supportError: null, activePreset: presetKey });
  },

  applyPreset: (presetKey) => {
    const preset = HK_COLUMN_PRESETS[presetKey];
    if (!preset) return;
    const next = cloneInputs(preset.inputs);
    persistColumn(next);
    set({ inputs: next, supportError: null, activePreset: presetKey });
  },

  setActiveLoadCase: (id) =>
    set((state) => {
      const next = { ...state.inputs, activeLoadCaseId: id };
      persistColumn(next);
      return { inputs: next };
    }),

  updateLoadCase: (id, key, value) =>
    set((state) => {
      const next: ColumnInputs = {
        ...state.inputs,
        loadCases: state.inputs.loadCases.map((c) =>
          c.id === id ? { ...c, [key]: value,
            ...(key === 'N_kN' && c.sameSectionShear?.reuseCaseN === true
              ? { sameSectionShear: { ...c.sameSectionShear, verified: false } } : {}),
          } : c
        ),
      };
      persistColumn(next);
      return { inputs: next, activePreset: null };
    }),

  addLoadCase: () =>
    set((state) => {
      const existing = state.inputs.loadCases;
      const nextNum = existing.length + 1;
      const newId = `LC${Date.now().toString().slice(-4)}`;
      const active =
        existing.find((c) => c.id === state.inputs.activeLoadCaseId) ?? existing[0];
      const newCase: ColumnLoadCase = {
        id: newId,
        name: `LC${nextNum} Custom`,
        enabled: true,
        N_kN: active ? Math.round(active.N_kN * 0.8) : 1800,
        MxTop_kNm: active ? Math.round(active.MxTop_kNm * 1.1) : 150,
        MxBot_kNm: active ? Math.round(active.MxBot_kNm * 1.1) : -120,
        MyTop_kNm: active ? Math.round(active.MyTop_kNm * 1.1) : 100,
        MyBot_kNm: active ? Math.round(active.MyBot_kNm * 1.1) : -80,
        Vx_kN: active ? active.Vx_kN : 60,
        Vy_kN: active ? active.Vy_kN : 80,
      };
      const next: ColumnInputs = {
        ...state.inputs,
        loadCases: [...existing, newCase],
        activeLoadCaseId: newId,
      };
      persistColumn(next);
      return { inputs: next, activePreset: null };
    }),

  removeLoadCase: (id) =>
    set((state) => {
      if (state.inputs.loadCases.length <= 1) return state;
      const filtered = state.inputs.loadCases.filter((c) => c.id !== id);
      const nextActive =
        state.inputs.activeLoadCaseId === id ? filtered[0].id : state.inputs.activeLoadCaseId;
      const next: ColumnInputs = {
        ...state.inputs,
        loadCases: filtered,
        activeLoadCaseId: nextActive,
      };
      persistColumn(next);
      return { inputs: next, activePreset: null };
    }),

  setViewMode3D: (mode) => set({ viewMode3D: mode }),
  setDiagramTab: (tab) => set({ diagramTab: tab }),
  toggleLoadArrows: () => set((s) => ({ showLoadArrows: !s.showLoadArrows })),
  toggleSectionOverlay: () => set((s) => ({ showSectionOverlay: !s.showSectionOverlay })),
  setSelectedStepId: (id) => set({ selectedStepId: id }),

  encodeShareUrl: () => {
    const payload = { element: 'column', inputs: get().inputs };
    const encoded = btoa(encodeURIComponent(JSON.stringify(payload)));
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#state=${encoded}`;
  },
}));
