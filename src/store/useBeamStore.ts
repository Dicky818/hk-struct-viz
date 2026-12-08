import { create } from 'zustand';
import type { ActiveElement, BeamInputs, Language, ViewMode3D } from '../types/structural';
import { HK_BEAM_PRESETS } from '../engine/beamSolver';

const STORAGE_KEY = 'hkstructviz_beam_inputs_v020';
const LANG_STORAGE_KEY = 'hkstructviz_lang';

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function migrateLegacyInputs(raw: Record<string, unknown>): BeamInputs {
  const base = { ...HK_BEAM_PRESETS.residential.inputs };
  const merged = { ...base, ...raw } as Record<string, unknown>;

  if (merged.supportType === 'two-span-continuous') {
    merged.supportType = 'continuous';
    merged.spanCount = 2;
  }
  if (!merged.mainSteelGrade && typeof raw.fy === 'number') {
    merged.mainSteelGrade = raw.fy === 250 ? '250' : '500B';
  }
  if (!merged.linkSteelGrade && typeof raw.fyv === 'number') {
    merged.linkSteelGrade = raw.fyv === 250 ? '250' : '500B';
  }

  return merged as unknown as BeamInputs;
}

function loadInitialInputs(): BeamInputs {
  // 1. Try URL hash #state=<base64>
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      if (parsed && typeof parsed.spanM === 'number' && typeof parsed.fcu === 'number') {
        return migrateLegacyInputs(parsed);
      }
    }
  } catch {
    // Fallback silently
  }

  // 2. Try LocalStorage
  try {
    if (typeof window !== 'undefined') {
      const saved =
        window.localStorage.getItem(STORAGE_KEY) ??
        window.localStorage.getItem('hkstructviz_beam_inputs_v010');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.spanM === 'number') {
          return migrateLegacyInputs(parsed);
        }
      }
    }
  } catch {
    // Fallback silently
  }

  return HK_BEAM_PRESETS.residential.inputs;
}

function loadInitialLang(): Language {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'zh-HK') return saved;
    }
  } catch {
    // ignore
  }
  return 'zh-HK';
}

function loadInitialActiveElement(): ActiveElement {
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      if (parsed && parsed.element === 'column') return 'column';
      if (parsed && parsed.element === 'slab') return 'slab';
    }
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('hkstructviz_active_element');
      if (saved === 'column' || saved === 'beam' || saved === 'slab') return saved;
    }
  } catch {
    // ignore
  }
  return 'beam';
}

interface BeamStoreState {
  lang: Language;
  activeElement: ActiveElement;
  inputs: BeamInputs;
  activePreset: string | null;
  viewMode3D: ViewMode3D;
  showNeutralAxis: boolean;
  showLoadArrows: boolean;
  hoverX: number | null;
  selectedStepId: string | null;
  changelogOpen: boolean;

  setLang: (lang: Language) => void;
  setActiveElement: (el: ActiveElement) => void;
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
  lang: loadInitialLang(),
  activeElement: loadInitialActiveElement(),
  inputs: loadInitialInputs(),
  activePreset: 'residential',
  viewMode3D: 'rebar',
  showNeutralAxis: false,
  showLoadArrows: true,
  hoverX: null,
  selectedStepId: 'beam.flexure.steel',
  changelogOpen: false,

  setLang: (lang) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    set({ lang });
  },

  setActiveElement: (activeElement) => {
    try {
      window.localStorage.setItem('hkstructviz_active_element', activeElement);
    } catch {
      // ignore
    }
    set({ activeElement });
  },

  updateInput: (key, value) =>
    set((state) => {
      const next: BeamInputs = { ...state.inputs, [key]: value };
      const totalL =
        next.supportType === 'continuous' ? next.spanM * next.spanCount : next.spanM;

      if (key === 'supportType') {
        if (value === 'cantilever') {
          next.spanM = round2(Math.min(next.spanM, 6.0));
          next.pointLoadPosM = next.spanM;
        } else {
          const nextTotal =
            value === 'continuous' ? next.spanM * next.spanCount : next.spanM;
          next.pointLoadPosM = round2(nextTotal / 2);
        }
      } else if (key === 'spanM' || key === 'spanCount') {
        next.pointLoadPosM = round2(Math.min(Math.max(next.pointLoadPosM, 0), totalL));
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { inputs: next, activePreset: null };
    }),

  setInputs: (rawInputs, presetKey = null) => {
    const migrated = migrateLegacyInputs(rawInputs as unknown as Record<string, unknown>);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    } catch {
      // ignore
    }
    set({ inputs: migrated, activePreset: presetKey });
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
