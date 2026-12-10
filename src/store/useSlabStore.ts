import { create } from 'zustand';
import type { ViewMode3D } from '../types/structural';
import type { SlabInputs, SlabPreset } from '../types/slab';
import { createDeferredLocalStorage, inputValuesEqual } from './deferredLocalStorage';
import { invalidSectionGeometry, preserveSectionDimension } from '../engine/geometryValidation';

const SLAB_STORAGE_KEY = 'hkstructviz_slab_state_v040';

export const HK_SLAB_PRESETS: Record<string, SlabPreset> = {
  residential_two_way: {
    id: 'residential_two_way',
    name: '標準住宅雙向連續板 (5.4m × 6.6m)',
    nameEn: 'HK Residential Two-Way Slab (5.4m × 6.6m)',
    description: 'Table 6.6 兩鄰邊連續 (Case 4)、Table 6.7 梁傳荷與 Cl. 9.3.1.1 裂縫控制',
    descriptionEn: 'Table 6.6 Case 4 (2 adj. disc.), Table 6.7 beam load & Cl. 9.3.1.1 spacing',
    inputs: {
      slabType: 'two-way',
      lxM: 5.4,
      lyM: 6.6,
      thicknessMm: 165,
      coverMm: 25,
      oneWaySupport: 'continuous',
      oneWaySpanCount: 3,
      twoWayCase: 'case4_two_adj_disc',
      columnLocation: 'internal',
      colWidthXmm: 600,
      colWidthYmm: 600,
      hasDropPanel: false,
      dropSizeXmm: 2400,
      dropSizeYmm: 2400,
      dropExtraDepthMm: 125,
      hasColumnHead: false,
      columnHeadDiaMm: 1200,
      useExactMomentTransfer: true,
      mtTransferKNm: 120,
      applyFlatSlab09Factor: true,
      hasOpening: false,
      openingOffsetXmm: 600,
      openingOffsetYmm: 0,
      openingWidthXmm: 350,
      openingWidthYmm: 350,
      waffleDirection: 'two-way',
      toppingMm: 90,
      ribWidthMm: 150,
      ribSpacingMm: 900,
      solidHeadSizeMm: 2700,
      fcu: 35,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      barDiaX: 12,
      barSpacingXmm: 150,
      barDiaY: 10,
      barSpacingYmm: 175,
      topBarDia: 12,
      topBarSpacingMm: 150,
      waffleBarsPerRib: 2,
      punchLinkDia: 10,
      includeSelfWeight: true,
      gkFinishesKPa: 2.0,
      qkImposedKPa: 2.0,
      crackLimitMm: 0.3,
    },
  },
  commercial_flat_slab: {
    id: 'commercial_flat_slab',
    name: '商廈無梁樓蓋連開孔沖切 (8.0m × 8.0m)',
    nameEn: 'Commercial Flat Slab w/ Drop & Opening (8.0m × 8.0m)',
    description: 'Table 6.10 柱／跨中帶、Drop Panel、Fig. 6.14 開孔扣減與 Eq. 6.44 多圈沖切',
    descriptionEn: 'Table 6.10 strips, drop panel, Fig. 6.14 opening & Eq. 6.44 multi-ring punching',
    inputs: {
      slabType: 'flat-slab',
      lxM: 8.0,
      lyM: 8.0,
      thicknessMm: 275,
      coverMm: 30,
      oneWaySupport: 'continuous',
      oneWaySpanCount: 3,
      twoWayCase: 'case1_interior',
      columnLocation: 'internal',
      colWidthXmm: 700,
      colWidthYmm: 700,
      hasDropPanel: true,
      dropSizeXmm: 2800,
      dropSizeYmm: 2800,
      dropExtraDepthMm: 125,
      hasColumnHead: false,
      columnHeadDiaMm: 1400,
      useExactMomentTransfer: true,
      mtTransferKNm: 165,
      applyFlatSlab09Factor: true,
      hasOpening: true,
      openingOffsetXmm: 750,
      openingOffsetYmm: 150,
      openingWidthXmm: 400,
      openingWidthYmm: 400,
      waffleDirection: 'two-way',
      toppingMm: 100,
      ribWidthMm: 175,
      ribSpacingMm: 900,
      solidHeadSizeMm: 2700,
      fcu: 45,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      barDiaX: 16,
      barSpacingXmm: 150,
      barDiaY: 16,
      barSpacingYmm: 175,
      topBarDia: 20,
      topBarSpacingMm: 150,
      topBarDiaY: 20,
      topBarSpacingYmm: 150,
      dropEdgeTopBarDia: 16,
      dropEdgeTopBarSpacingMm: 150,
      dropEdgeTopBarDiaY: 16,
      dropEdgeTopBarSpacingYmm: 150,
      waffleBarsPerRib: 2,
      punchLinkDia: 10,
      includeSelfWeight: true,
      gkFinishesKPa: 2.5,
      qkImposedKPa: 4.0,
      crackLimitMm: 0.3,
    },
  },
  carpark_waffle: {
    id: 'carpark_waffle',
    name: '停車場大跨井字密肋板 (9.6m × 9.6m · Waffle)',
    nameEn: 'Carpark Long-Span Waffle Slab (9.6m × 9.6m)',
    description: 'Cl. 6.1.4 幾何檢核、柱頂 Solid Head 沖切、Eq. 6.36 肋剪力與 Table 7.3 翼緣撓度',
    descriptionEn: 'Cl. 6.1.4 geometry, Solid Head punching, Eq. 6.36 rib shear & flanged Table 7.3',
    inputs: {
      slabType: 'waffle',
      lxM: 9.6,
      lyM: 9.6,
      thicknessMm: 450,
      coverMm: 30,
      oneWaySupport: 'continuous',
      oneWaySpanCount: 3,
      twoWayCase: 'case1_interior',
      columnLocation: 'internal',
      colWidthXmm: 750,
      colWidthYmm: 750,
      hasDropPanel: false,
      dropSizeXmm: 2700,
      dropSizeYmm: 2700,
      dropExtraDepthMm: 0,
      hasColumnHead: false,
      columnHeadDiaMm: 1200,
      useExactMomentTransfer: false,
      mtTransferKNm: 140,
      applyFlatSlab09Factor: true,
      hasOpening: false,
      openingOffsetXmm: 850,
      openingOffsetYmm: 0,
      openingWidthXmm: 350,
      openingWidthYmm: 350,
      waffleDirection: 'two-way',
      toppingMm: 100,
      ribWidthMm: 175,
      ribSpacingMm: 900,
      solidHeadSizeMm: 2700,
      fcu: 40,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      barDiaX: 25,
      barSpacingXmm: 900,
      barDiaY: 20,
      barSpacingYmm: 900,
      topBarDia: 20,
      topBarSpacingMm: 150,
      waffleBarsPerRib: 2,
      punchLinkDia: 10,
      includeSelfWeight: true,
      gkFinishesKPa: 1.5,
      qkImposedKPa: 2.5,
      crackLimitMm: 0.3,
    },
  },
  balcony_one_way: {
    id: 'balcony_one_way',
    name: '連續單向板／陽台懸臂板 (3.6m · One-Way)',
    nameEn: 'Continuous One-Way / Balcony Slab (3.6m)',
    description: 'Table 6.4 連續板係數、Cl. 9.4 懸臂最小厚度警戒與 Eq. 6.35 板線抗剪',
    descriptionEn: 'Table 6.4 continuous coefficients, Cl. 9.4 cantilever guard & Eq. 6.35 shear',
    inputs: {
      slabType: 'one-way',
      lxM: 3.6,
      lyM: 7.5,
      thicknessMm: 150,
      coverMm: 25,
      oneWaySupport: 'continuous',
      oneWaySpanCount: 3,
      twoWayCase: 'case1_interior',
      columnLocation: 'internal',
      colWidthXmm: 500,
      colWidthYmm: 500,
      hasDropPanel: false,
      dropSizeXmm: 2000,
      dropSizeYmm: 2000,
      dropExtraDepthMm: 100,
      hasColumnHead: false,
      columnHeadDiaMm: 1000,
      useExactMomentTransfer: false,
      mtTransferKNm: 80,
      applyFlatSlab09Factor: true,
      hasOpening: false,
      openingOffsetXmm: 600,
      openingOffsetYmm: 0,
      openingWidthXmm: 300,
      openingWidthYmm: 300,
      waffleDirection: 'one-way',
      toppingMm: 80,
      ribWidthMm: 150,
      ribSpacingMm: 900,
      solidHeadSizeMm: 1800,
      fcu: 35,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      barDiaX: 12,
      barSpacingXmm: 150,
      barDiaY: 10,
      barSpacingYmm: 200,
      topBarDia: 12,
      topBarSpacingMm: 150,
      waffleBarsPerRib: 2,
      punchLinkDia: 10,
      includeSelfWeight: true,
      gkFinishesKPa: 2.0,
      qkImposedKPa: 3.0,
      crackLimitMm: 0.3,
    },
  },
  transfer_plate: {
    id: 'transfer_plate',
    name: '香港高層平台轉換板 (8.4m × 8.4m × 2200mm · Transfer Plate)',
    nameEn: 'HK High-Rise Transfer Plate (8.4m × 8.4m × 2200mm, C50)',
    description: 'Cl. 5.5 轉換結構、Cl. 6.1.5.7 上／下柱雙重沖切與 2024 年 4 月修訂 Cl. 6.9 三維壓拉桿檢核',
    descriptionEn: 'Cl. 5.5 transfer structure, Cl. 6.1.5.7 dual punching & Apr 2024 Cl. 6.9 3D STM',
    inputs: {
      slabType: 'transfer-slab',
      lxM: 8.4,
      lyM: 8.4,
      thicknessMm: 2200,
      coverMm: 50,
      oneWaySupport: 'continuous',
      oneWaySpanCount: 3,
      twoWayCase: 'case1_interior',
      columnLocation: 'internal',
      colWidthXmm: 1200,
      colWidthYmm: 1200,
      hasDropPanel: false,
      dropSizeXmm: 2800,
      dropSizeYmm: 2800,
      dropExtraDepthMm: 0,
      hasColumnHead: false,
      columnHeadDiaMm: 1200,
      useExactMomentTransfer: false,
      mtTransferKNm: 0,
      applyFlatSlab09Factor: false,
      hasOpening: false,
      openingOffsetXmm: 800,
      openingOffsetYmm: 0,
      openingWidthXmm: 350,
      openingWidthYmm: 350,
      waffleDirection: 'two-way',
      toppingMm: 100,
      ribWidthMm: 175,
      ribSpacingMm: 900,
      solidHeadSizeMm: 2700,
      fcu: 50,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      barDiaX: 32,
      barSpacingXmm: 150,
      barDiaY: 32,
      barSpacingYmm: 150,
      topBarDia: 32,
      topBarSpacingMm: 150,
      waffleBarsPerRib: 2,
      punchLinkDia: 16,
      includeSelfWeight: true,
      gkFinishesKPa: 5.0,
      qkImposedKPa: 5.0,
      transferUpperLoadGkKN: 6500,
      transferUpperLoadQkKN: 1800,
      transferUpperColXmm: 900,
      transferUpperColYmm: 900,
      transferEccXmm: 0,
      transferEccYmm: 0,
      transferStrutOffsetMm: 3000,
      transferBarLayers: 2,
      transferStoreyHeightBelowM: 6.0,
      crackLimitMm: 0.3,
    },
  },
};

const BASE_SLAB_MERGE_FALLBACK: SlabInputs = (() => {
  const clone = { ...HK_SLAB_PRESETS.commercial_flat_slab.inputs };
  delete clone.topBarDiaY;
  delete clone.topBarSpacingYmm;
  delete clone.dropEdgeTopBarDia;
  delete clone.dropEdgeTopBarSpacingMm;
  delete clone.dropEdgeTopBarDiaY;
  delete clone.dropEdgeTopBarSpacingYmm;
  return clone;
})();

function preserveDropEdgeFields(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.slabType === 'flat-slab' && raw.hasDropPanel === true) {
    return {
      dropEdgeTopBarDia: Object.prototype.hasOwnProperty.call(raw, 'dropEdgeTopBarDia') ? raw.dropEdgeTopBarDia : undefined,
      dropEdgeTopBarSpacingMm: Object.prototype.hasOwnProperty.call(raw, 'dropEdgeTopBarSpacingMm') ? raw.dropEdgeTopBarSpacingMm : undefined,
    };
  }
  return {};
}

function loadInitialSlabInputs(): SlabInputs {
  const fallback = HK_SLAB_PRESETS.commercial_flat_slab.inputs;
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#state=')) {
      const encoded = window.location.hash.slice('#state='.length);
      const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
      const inputs = parsed?.inputs ?? parsed;
      if ((!parsed?.element || parsed.element === 'slab') && inputs && typeof inputs.lxM === 'number') {
        return { ...BASE_SLAB_MERGE_FALLBACK, ...inputs, ...preserveDropEdgeFields(inputs), thicknessMm: preserveSectionDimension(inputs, 'thicknessMm') } as SlabInputs;
      }
    }
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(SLAB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lxM === 'number') {
          return { ...BASE_SLAB_MERGE_FALLBACK, ...parsed, ...preserveDropEdgeFields(parsed), thicknessMm: preserveSectionDimension(parsed, 'thicknessMm') } as SlabInputs;
        }
      }
    }
  } catch {
    // Fallback cleanly
  }
  return fallback;
}

interface SlabStoreState {
  inputs: SlabInputs;
  activePresetId: string | null;
  viewMode: ViewMode3D;
  showPunchingCones: boolean;
  showLoadArrows: boolean;
  hoverPosX: number | null;
  selectedStepId: string | null;
  setInput: <K extends keyof SlabInputs>(key: K, value: SlabInputs[K]) => void;
  setInputs: (next: SlabInputs, presetId?: string | null) => void;
  applyPreset: (presetId: string) => void;
  setViewMode: (mode: ViewMode3D) => void;
  setShowPunchingCones: (v: boolean) => void;
  setShowLoadArrows: (v: boolean) => void;
  setHoverPosX: (x: number | null) => void;
  setSelectedStepId: (id: string | null) => void;
  flushInputsPersistence: () => void;
  encodeShareUrl: () => string;
}

export const useSlabStore = create<SlabStoreState>((set, get) => ({
  inputs: loadInitialSlabInputs(),
  activePresetId: 'commercial_flat_slab',
  viewMode: 'rebar',
  showPunchingCones: true,
  showLoadArrows: true,
  hoverPosX: null,
  selectedStepId: 'slab.punching',

  setInput: (key, value) =>
    set((state) => {
      const next = { ...state.inputs, [key]: value };
      if (inputValuesEqual(state.inputs, next)) return state;
      return { inputs: next, activePresetId: null };
    }),

  setInputs: (next, presetId = null) => {
    const rawNext = next as unknown as Record<string, unknown>;
    const merged = { ...BASE_SLAB_MERGE_FALLBACK, ...next,
      ...preserveDropEdgeFields(rawNext),
      thicknessMm: preserveSectionDimension(next as unknown as Record<string, unknown>, 'thicknessMm') } as SlabInputs;
    const state = get();
    const inputs = inputValuesEqual(state.inputs, merged) ? state.inputs : merged;
    if (inputs !== state.inputs || presetId !== state.activePresetId) {
      set({ inputs, activePresetId: presetId });
    }
    slabPersistence.flush();
  },

  applyPreset: (presetId) => {
    const preset = HK_SLAB_PRESETS[presetId];
    if (!preset) return;
    const state = get();
    const inputs = inputValuesEqual(state.inputs, preset.inputs) ? state.inputs : { ...preset.inputs };
    if (inputs !== state.inputs || presetId !== state.activePresetId || state.hoverPosX !== null) {
      set({ inputs, activePresetId: presetId, hoverPosX: null });
    }
    slabPersistence.flush();
  },

  setViewMode: (viewMode) => set({ viewMode }),
  setShowPunchingCones: (showPunchingCones) => set({ showPunchingCones }),
  setShowLoadArrows: (showLoadArrows) => set({ showLoadArrows }),
  setHoverPosX: (hoverPosX) => set((state) => Object.is(state.hoverPosX, hoverPosX) ? state : { hoverPosX }),
  setSelectedStepId: (selectedStepId) => set({ selectedStepId }),

  flushInputsPersistence: () => slabPersistence.flush(),

  encodeShareUrl: () => {
    const payload = { element: 'slab', inputs: get().inputs };
    const encoded = btoa(encodeURIComponent(JSON.stringify(payload)));
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://dicky818.github.io/hk-struct-viz/';
    return `${base}#state=${encoded}`;
  },
}));

const slabPersistence = createDeferredLocalStorage(SLAB_STORAGE_KEY, () => useSlabStore.getState().inputs);
useSlabStore.subscribe((state, prev) => {
  if (state.inputs !== prev.inputs) {
    if (invalidSectionGeometry('slab', state.inputs)) useSlabStore.setState({ hoverPosX: null, selectedStepId: null });
    slabPersistence.schedule();
  }
});
if (import.meta.hot) import.meta.hot.dispose(() => slabPersistence.dispose());
