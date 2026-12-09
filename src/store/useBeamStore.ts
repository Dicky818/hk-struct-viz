import type { BeamSectionIdentity } from '../engine/beamSectionSelection';
import { selectBeamSectionSide } from '../engine/beamSectionSelection';
import { create } from 'zustand';
import type {
  ActiveElement,
  BeamAnalysisResult,
  BeamInputs,
  BeamLoadCase,
  Language,
  ViewMode3D,
} from '../types/structural';
import {
  createDefaultBeamLoadCases,
  HK_BEAM_PRESETS,
} from '../engine/beamSolver';
import { useAppUiStore } from './useAppUiStore';
import { createDeferredLocalStorage, inputValuesEqual } from './deferredLocalStorage';
import { invalidSectionGeometry, preserveSectionDimension } from '../engine/geometryValidation';

const STORAGE_KEY = 'hkstructviz_beam_inputs_v050';

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function getEffectiveTotalLength(inputs: BeamInputs): number {
  if (inputs.supportType !== 'continuous') return inputs.spanM;
  if (inputs.spanMode === 'unequal' && inputs.spanLengthsM && inputs.spanLengthsM.length >= inputs.spanCount) {
    return inputs.spanLengthsM.slice(0, inputs.spanCount).reduce((a, b) => a + b, 0);
  }
  return inputs.spanM * inputs.spanCount;
}

function migrateLegacyInputs(raw: Record<string, unknown>): BeamInputs {
  const base = { ...HK_BEAM_PRESETS.residential.inputs };
  const merged = { ...base, ...raw } as Record<string, unknown>;
  merged.depthMm = preserveSectionDimension(raw, 'depthMm');

  // Missing / null means a provisional legacy assumption, never preset geometry.
  // Preserve explicit numeric values (including invalid geometry) for engine fallback + UI warning.
  if (typeof raw.selfWeightFlangeWidthMm === 'number') {
    merged.selfWeightFlangeWidthMm = raw.selfWeightFlangeWidthMm;
  } else {
    delete merged.selfWeightFlangeWidthMm;
  }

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

  const supportType = merged.supportType as BeamInputs['supportType'];
  const spanCount = Number(merged.spanCount ?? 2) as BeamInputs['spanCount'];
  const spanM = Number(merged.spanM ?? 6.0);

  if (!merged.leftSupport) {
    merged.leftSupport = supportType === 'cantilever' ? 'fixed' : 'pinned';
  }
  if (!merged.rightSupport) {
    merged.rightSupport = supportType === 'cantilever' ? 'free' : 'roller';
  }
  if (!merged.sectionType) {
    merged.sectionType = 'rectangular';
  }
  if (!merged.flangeWidthMode) {
    merged.flangeWidthMode = 'auto';
  }
  if (!merged.flangeThicknessMm) {
    merged.flangeThicknessMm = 150;
  }
  if (!merged.slabClearDistMm) {
    merged.slabClearDistMm = 2000;
  }
  if (!merged.spanMode) {
    merged.spanMode = 'equal';
  }
  if (!Array.isArray(merged.spanLengthsM) || merged.spanLengthsM.length < spanCount) {
    merged.spanLengthsM = Array.from({ length: spanCount }, () => spanM);
  }
  if (!Array.isArray(merged.loadCases) || merged.loadCases.length === 0) {
    merged.loadCases = createDefaultBeamLoadCases(supportType === 'continuous');
  }
  if (!merged.activeLoadCaseId) {
    merged.activeLoadCaseId = 'envelope';
  }

  return merged as unknown as BeamInputs;
}

// An explicit worked-example URL starts a fresh in-memory illustration. It
// neither overwrites saved inputs on open nor takes precedence over a shared project.
function beamExample(): 'beam-area' | 'beam-workings' | null {
  if (typeof window === 'undefined' || window.location.hash.startsWith('#state=')) return null;
  const key = new URLSearchParams(window.location.search).get('example');
  return key === 'beam-area' || key === 'beam-workings' ? key : null;
}

function initialStep(): string {
  if (beamExample() === 'beam-workings') {
    const view = new URLSearchParams(window.location.search).get('step');
    return view === 'depth' ? 'beam.geometry.depth' : view === 'uls' ? 'beam.load.uls' : 'beam.flange.beff';
  }
  return beamExample() === 'beam-area' ? 'beam.load.uls' : 'beam.flexure.k_factor';
}

function loadInitialInputs(): BeamInputs {
  const example = beamExample();
  if (example) {
    const workings = example === 'beam-workings';
    return {
      ...HK_BEAM_PRESETS.residential.inputs, sectionType: 't-beam', widthMm: 300, depthMm: 750,
      flangeThicknessMm: 160, flangeWidthMode: workings ? 'auto' : 'manual', flangeWidthMm: 2700,
      selfWeightFlangeWidthMm: 3300, includeSelfWeight: true,
      gkExtra: workings ? 5 : 0, qk: workings ? 3 : 0,
      tdlGkPeak: 0, tdlQkPeak: 0, pointLoadGk: 0, pointLoadQk: 0,
      ...(workings && { spanM: 9, spanLengthsM: [9], slabClearDistMm: 1500, coverMm: 35 }),
      loadCases: [createDefaultBeamLoadCases(false)[0]], activeLoadCaseId: 'envelope',
    };
  }
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      const inputs = parsed?.inputs ?? parsed;
      if ((!parsed?.element || parsed.element === 'beam') && inputs && typeof inputs.spanM === 'number' && typeof inputs.fcu === 'number') {
        return migrateLegacyInputs(inputs);
      }
    }
  } catch {
    // Fallback silently
  }

  try {
    if (typeof window !== 'undefined') {
      const saved =
        window.localStorage.getItem(STORAGE_KEY) ??
        window.localStorage.getItem('hkstructviz_beam_inputs_v020') ??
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

function loadInitialActiveElement(): ActiveElement {
  if (beamExample()) return 'beam';
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      if (parsed?.element === 'staircase') return 'staircase';
      if (parsed?.element === 'wall') return 'wall';
      if (parsed?.element === 'beam') return 'beam';
      if (typeof parsed?.lxM === 'number') return 'slab';
      if (typeof parsed?.spanM === 'number') return 'beam';
      if (parsed && parsed.element === 'column') return 'column';
      if (parsed && parsed.element === 'slab') return 'slab';
    }
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('hkstructviz_active_element');
      if (saved === 'column' || saved === 'beam' || saved === 'slab' || saved === 'wall' || saved === 'staircase') return saved;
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
  selectedSection: BeamSectionIdentity | null;
  pendingSection: { x: number; side: BeamSectionIdentity['side']; caseId: string } | null;
  sectionUnavailable: string | null;
  selectedStepId: string | null;
  changelogOpen: boolean;

  setActiveElement: (el: ActiveElement) => void;
  updateInput: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
  updateSpanLength: (index: number, lengthM: number) => void;
  setActiveLoadCaseId: (id: 'envelope' | string) => void;
  updateLoadCase: (id: string, patch: Partial<BeamLoadCase>) => void;
  addLoadCase: () => void;
  removeLoadCase: (id: string) => void;
  setInputs: (inputs: BeamInputs, presetKey?: string | null) => void;
  applyPreset: (presetKey: string) => void;
  setViewMode3D: (mode: ViewMode3D) => void;
  toggleNeutralAxis: () => void;
  toggleLoadArrows: () => void;
  setHoverX: (x: number | null) => void;
  setSelectedSection: (section: (BeamSectionIdentity & { sample: { x: number } }) | null) => void;
  setSelectedStepId: (id: string | null) => void;
  setChangelogOpen: (open: boolean) => void;
  flushInputsPersistence: () => void;
  encodeShareUrl: () => string;
}

export const useBeamStore = create<BeamStoreState>((set, get) => ({
  // Fixed bilingual mode (Traditional Chinese + English side-by-side, no switcher)
  lang: 'zh-HK',
  activeElement: loadInitialActiveElement(),
  inputs: loadInitialInputs(),
  activePreset: beamExample() ? null : 'residential',
  viewMode3D: 'rebar',
  showNeutralAxis: false,
  showLoadArrows: true,
  hoverX: null,
  selectedSection: null,
  pendingSection: null,
  sectionUnavailable: null,
  selectedStepId: initialStep(),
  changelogOpen: false,

  setActiveElement: (activeElement) => {
    try {
      window.localStorage.setItem('hkstructviz_active_element', activeElement);
    } catch {
      // ignore
    }
    if (useAppUiStore.getState().activeElement !== activeElement) {
      useAppUiStore.getState().setActiveElement(activeElement);
    }
    set({ activeElement });
  },

  updateInput: (key, value) =>
    set((state) => {
      const prev = state.inputs;
      const next: BeamInputs = { ...prev, [key]: value };

      if (key === 'supportType') {
        if (value === 'cantilever') {
          next.leftSupport = 'fixed';
          next.rightSupport = 'free';
          next.spanM = round2(Math.min(next.spanM, 6.0));
          next.pointLoadPosM = next.spanM;
          if (prev.supportType === 'continuous') {
            next.loadCases = createDefaultBeamLoadCases(false);
            next.activeLoadCaseId = 'envelope';
          }
        } else if (value === 'simply-supported') {
          if (next.rightSupport === 'free') {
            next.leftSupport = 'pinned';
            next.rightSupport = 'roller';
          }
          next.pointLoadPosM = round2(next.spanM / 2);
          if (prev.supportType === 'continuous') {
            next.loadCases = createDefaultBeamLoadCases(false);
            next.activeLoadCaseId = 'envelope';
          }
        } else if (value === 'continuous') {
          if (next.rightSupport === 'free') {
            next.rightSupport = 'roller';
          }
          const existing = next.spanLengthsM ?? [];
          next.spanLengthsM = Array.from(
            { length: next.spanCount },
            (_, i) => existing[i] ?? next.spanM
          );
          if (prev.supportType !== 'continuous') {
            next.loadCases = createDefaultBeamLoadCases(true);
            next.activeLoadCaseId = 'envelope';
          }
          next.pointLoadPosM = round2(getEffectiveTotalLength(next) / 2);
        }
      } else if (key === 'spanCount') {
        const cnt = Number(value);
        const existing = next.spanLengthsM ?? [];
        next.spanLengthsM = Array.from({ length: cnt }, (_, i) => existing[i] ?? next.spanM);
        const totalL = getEffectiveTotalLength(next);
        next.pointLoadPosM = round2(Math.min(Math.max(next.pointLoadPosM, 0), totalL));
      } else if (key === 'spanMode') {
        if (value === 'unequal') {
          const existing = next.spanLengthsM ?? [];
          next.spanLengthsM = Array.from(
            { length: next.spanCount },
            (_, i) => existing[i] ?? next.spanM
          );
        }
        const totalL = getEffectiveTotalLength(next);
        next.pointLoadPosM = round2(Math.min(Math.max(next.pointLoadPosM, 0), totalL));
      } else if (key === 'spanM') {
        if (next.spanMode !== 'unequal') {
          next.spanLengthsM = Array.from({ length: next.spanCount }, () => Number(value));
        }
        const totalL = getEffectiveTotalLength(next);
        next.pointLoadPosM = round2(Math.min(Math.max(next.pointLoadPosM, 0), totalL));
      } else if (key === 'rightSupport') {
        if (value === 'free' && next.supportType !== 'continuous') {
          next.supportType = 'cantilever';
          next.leftSupport = 'fixed';
        } else if (value !== 'free' && next.supportType === 'cantilever') {
          next.supportType = 'simply-supported';
        }
      } else if (key === 'leftSupport') {
        if (next.supportType === 'cantilever' && value !== 'fixed') {
          next.supportType = 'simply-supported';
          next.rightSupport = 'roller';
        }
      }

      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePreset: null };
    }),

  updateSpanLength: (index, lengthM) =>
    set((state) => {
      const cnt = state.inputs.spanCount;
      const arr = Array.from(
        { length: cnt },
        (_, i) => state.inputs.spanLengthsM?.[i] ?? state.inputs.spanM
      );
      arr[index] = round2(Math.max(1.0, Math.min(18.0, lengthM)));
      const next: BeamInputs = {
        ...state.inputs,
        spanMode: 'unequal',
        spanLengthsM: arr,
      };
      const totalL = getEffectiveTotalLength(next);
      next.pointLoadPosM = round2(Math.min(Math.max(next.pointLoadPosM, 0), totalL));
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePreset: null };
    }),

  setActiveLoadCaseId: (id) =>
    set((state) => {
      const next: BeamInputs = { ...state.inputs, activeLoadCaseId: id };
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next };
    }),

  updateLoadCase: (id, patch) =>
    set((state) => {
      const current = state.inputs.loadCases ?? createDefaultBeamLoadCases(state.inputs.supportType === 'continuous');
      const nextCases = current.map((lc) => (lc.id === id ? { ...lc, ...patch } : lc));
      // Guarantee at least one load case remains enabled
      if (!nextCases.some((c) => c.enabled)) {
        const idx = nextCases.findIndex((c) => c.id === id);
        if (idx >= 0) nextCases[idx] = { ...nextCases[idx], enabled: true };
      }
      const next: BeamInputs = { ...state.inputs, loadCases: nextCases };
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePreset: null };
    }),

  addLoadCase: () =>
    set((state) => {
      const current = state.inputs.loadCases ?? createDefaultBeamLoadCases(state.inputs.supportType === 'continuous');
      const nextIdx = current.length + 1;
      const newCase: BeamLoadCase = {
        id: `LC${nextIdx}`,
        name: `LC${nextIdx}: 自訂組合 Custom (1.2G+1.2Q+Wind)`,
        enabled: true,
        gammaG: 1.2,
        gammaGMin: 1.0,
        gammaQ: 1.2,
        patternMode: 'all-spans',
        extraUdl_kNm: 10,
        extraPoint_kN: 0,
        axialScale: 1.2,
      };
      const next: BeamInputs = {
        ...state.inputs,
        loadCases: [...current, newCase],
      };
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePreset: null };
    }),

  removeLoadCase: (id) =>
    set((state) => {
      const current = state.inputs.loadCases ?? [];
      if (current.length <= 1) return state;
      const nextCases = current.filter((c) => c.id !== id);
      if (!nextCases.some((c) => c.enabled) && nextCases.length > 0) {
        nextCases[0] = { ...nextCases[0], enabled: true };
      }
      const nextActive =
        state.inputs.activeLoadCaseId === id ? 'envelope' : state.inputs.activeLoadCaseId;
      const next: BeamInputs = {
        ...state.inputs,
        loadCases: nextCases,
        activeLoadCaseId: nextActive,
      };
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePreset: null };
    }),

  setInputs: (rawInputs, presetKey = null) => {
    const migrated = migrateLegacyInputs(rawInputs as unknown as Record<string, unknown>);
    const state = get();
    const inputs = inputValuesEqual(state.inputs, migrated) ? state.inputs : migrated;
    if (inputs !== state.inputs || presetKey !== state.activePreset) {
      set({ inputs, activePreset: presetKey, selectedSection: null, pendingSection: null, sectionUnavailable: null });
    }
    set({ selectedSection: null, pendingSection: null, sectionUnavailable: null });
    beamPersistence.flush();
  },

  applyPreset: (presetKey) => {
    const preset = HK_BEAM_PRESETS[presetKey];
    if (!preset) return;
    const cloned: BeamInputs = {
      ...preset.inputs,
      spanLengthsM: preset.inputs.spanLengthsM ? [...preset.inputs.spanLengthsM] : undefined,
      loadCases: preset.inputs.loadCases ? preset.inputs.loadCases.map((c) => ({ ...c })) : undefined,
    };
    const state = get();
    const inputs = inputValuesEqual(state.inputs, cloned) ? state.inputs : cloned;
    if (inputs !== state.inputs || presetKey !== state.activePreset || state.hoverX !== null) {
      set({ inputs, activePreset: presetKey, hoverX: null, selectedSection: null, pendingSection: null, sectionUnavailable: null });
    }
    beamPersistence.flush();
  },

  setViewMode3D: (mode) => set({ viewMode3D: mode }),
  toggleNeutralAxis: () => set((s) => ({ showNeutralAxis: !s.showNeutralAxis })),
  toggleLoadArrows: () => set((s) => ({ showLoadArrows: !s.showLoadArrows })),
  setHoverX: (x) => set((state) => Object.is(state.hoverX, x) && !state.selectedSection && !state.pendingSection && !state.sectionUnavailable ? state : { hoverX: x, selectedSection: null, pendingSection: null, sectionUnavailable: null }),
  setSelectedSection: (section) => set({ hoverX: section?.sample.x ?? null, pendingSection: null, sectionUnavailable: null, selectedSection: section ? { revision: section.revision, caseId: section.caseId, index: section.index, side: section.side } : null }),
  setSelectedStepId: (id) => set({ selectedStepId: id }),
  setChangelogOpen: (open) => set({ changelogOpen: open }),

  flushInputsPersistence: () => beamPersistence.flush(),

  encodeShareUrl: () => {
    const json = JSON.stringify(get().inputs);
    const encoded = btoa(encodeURIComponent(json));
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#state=${encoded}`;
  },
}));

const beamPersistence = createDeferredLocalStorage(STORAGE_KEY, () => useBeamStore.getState().inputs);
useBeamStore.subscribe((state, prev) => {
  if (state.inputs !== prev.inputs) {
    const displayOnly = state.inputs.activeLoadCaseId !== prev.inputs.activeLoadCaseId &&
      inputValuesEqual({ ...state.inputs, activeLoadCaseId: prev.inputs.activeLoadCaseId }, prev.inputs);
    if (displayOnly && state.selectedSection && state.hoverX !== null) {
      // Retain an invalid old identity only as a fail-closed guard until the new
      // result exists. The separate intent contains neither an index nor forces.
      useBeamStore.setState({ pendingSection: { x: state.hoverX, side: state.selectedSection.side, caseId: state.inputs.activeLoadCaseId ?? 'envelope' } });
    } else if (state.selectedSection || state.pendingSection || state.sectionUnavailable) {
      useBeamStore.setState({ selectedSection: null, pendingSection: null, sectionUnavailable: null });
    }
    if (invalidSectionGeometry('beam', state.inputs)) useBeamStore.setState({ hoverX: null, selectedStepId: null });
    beamPersistence.schedule();
  }
});
/** Called before paint after solving; missing side/case clears rather than defaulting x+. */
export function rebindBeamDisplaySection(result: BeamAnalysisResult) {
  const state = useBeamStore.getState();
  const intent = state.pendingSection;
  if (!intent) return;
  const section = result.activeLoadCaseId === intent.caseId
    ? selectBeamSectionSide(result, intent.x, intent.side) : null;
  if (section) state.setSelectedSection(section);
  else useBeamStore.setState({ selectedSection: null, hoverX: null, pendingSection: null,
    sectionUnavailable: `側別未提供 · Side not provided: ${intent.caseId} / ${intent.side} / x=${intent.x.toFixed(2)} m` });
}
if (import.meta.hot) import.meta.hot.dispose(() => beamPersistence.dispose());

useBeamStore.subscribe((state, prev) => {
  if (state.activeElement !== prev.activeElement && useAppUiStore.getState().activeElement !== state.activeElement) {
    useAppUiStore.setState({ activeElement: state.activeElement });
  }
  if (state.changelogOpen !== prev.changelogOpen && useAppUiStore.getState().changelogOpen !== state.changelogOpen) {
    useAppUiStore.setState({ changelogOpen: state.changelogOpen });
  }
});
useAppUiStore.subscribe((state, prev) => {
  if (state.activeElement !== prev.activeElement && useBeamStore.getState().activeElement !== state.activeElement) {
    useBeamStore.setState({ activeElement: state.activeElement });
  }
  if (state.changelogOpen !== prev.changelogOpen && useBeamStore.getState().changelogOpen !== state.changelogOpen) {
    useBeamStore.setState({ changelogOpen: state.changelogOpen });
  }
});
