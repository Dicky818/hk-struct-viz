import { create } from 'zustand';
import {
  computeExampleDiff,
  findWorkedExampleById,
  type AnyWorkedExample,
  type ExampleDiffItem,
} from '../data/workedExamples';
import { useBeamStore } from './useBeamStore';
import { useColumnStore } from './useColumnStore';
import { useSlabStore } from './useSlabStore';
import { useWallStore } from './useWallStore';
import { useStairStore } from './useStairStore';
import { usePadFootingStore } from './usePadFootingStore';
import { usePileCapStore } from './usePileCapStore';
import type { ActiveElement } from '../types/structural';

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function captureElementSnapshot(element: ActiveElement): Record<string, unknown> {
  if (element === 'beam') {
    const s = useBeamStore.getState();
    return { inputs: clone(s.inputs), stationM: s.hoverX ?? 0 };
  }
  if (element === 'column') {
    return { inputs: clone(useColumnStore.getState().inputs) };
  }
  if (element === 'slab') {
    return { inputs: clone(useSlabStore.getState().inputs) };
  }
  if (element === 'wall') {
    const s = useWallStore.getState();
    return { inputs: clone(s.inputs), bars: clone(s.bars), stationM: s.stationM };
  }
  if (element === 'pad-footing') {
    return { inputs: clone(usePadFootingStore.getState().inputs) };
  }
  if (element === 'pile-cap') {
    return { inputs: clone(usePileCapStore.getState().inputs) };
  }
  if (element === 'project') {
    return {};
  }
  const s = useStairStore.getState();
  return { inputs: clone(s.inputs), stationRatio: s.stationRatio };
}

export function applyWorkedExampleToStores(example: AnyWorkedExample): void {
  const beamStore = useBeamStore.getState();
  if (example.element === 'beam') {
    beamStore.setInputs(clone(example.payload.inputs), null);
    beamStore.setHoverX(example.payload.stationM);
    beamStore.setActiveElement('beam');
  } else if (example.element === 'column') {
    useColumnStore.getState().setInputs(clone(example.payload.inputs), null);
    beamStore.setActiveElement('column');
  } else if (example.element === 'slab') {
    useSlabStore.getState().setInputs(clone(example.payload.inputs), null);
    beamStore.setActiveElement('slab');
  } else if (example.element === 'wall') {
    useWallStore.getState().importProject({
      element: 'wall',
      inputs: clone(example.payload.inputs),
      bars: clone(example.payload.bars),
      stationM: example.payload.stationM,
    });
    beamStore.setActiveElement('wall');
  } else if (example.element === 'staircase') {
    useStairStore.getState().importProject({
      element: 'staircase',
      inputs: clone(example.payload.inputs),
      stationRatio: example.payload.stationRatio,
    });
    beamStore.setActiveElement('staircase');
  } else if (example.element === 'pad-footing') {
    usePadFootingStore.getState().setInputs(clone(example.payload.inputs));
    beamStore.setActiveElement('pad-footing');
  } else if (example.element === 'pile-cap') {
    usePileCapStore.getState().setInputs(clone(example.payload.inputs));
    beamStore.setActiveElement('pile-cap');
  }
}

interface WorkedExampleStoreState {
  modalOpen: boolean;
  /** Currently loaded example per element (null if custom/default) */
  loadedByElement: Partial<Record<ActiveElement, string>>;
  /** Snapshot captured when workspace was opened or last saved/loaded */
  cleanBaselineByElement: Partial<Record<ActiveElement, string>>;

  setModalOpen: (open: boolean) => void;
  markBaselineClean: (element: ActiveElement) => void;
  isElementDirty: (element: ActiveElement) => boolean;
  getActiveExample: (element: ActiveElement) => AnyWorkedExample | null;
  getActiveDiffs: (element: ActiveElement) => ExampleDiffItem[];
  loadExampleById: (id: string) => AnyWorkedExample | null;
  restoreExampleForElement: (element: ActiveElement) => boolean;
}

export const useWorkedExampleStore = create<WorkedExampleStoreState>((set, get) => ({
  modalOpen: false,
  loadedByElement: {},
  cleanBaselineByElement: {},

  setModalOpen: (open) => set({ modalOpen: open }),

  markBaselineClean: (element) => {
    const snap = JSON.stringify(captureElementSnapshot(element));
    set((s) => ({
      cleanBaselineByElement: { ...s.cleanBaselineByElement, [element]: snap },
    }));
  },

  isElementDirty: (element) => {
    const loadedId = get().loadedByElement[element];
    const currentSnap = captureElementSnapshot(element);
    if (loadedId) {
      const ex = findWorkedExampleById(loadedId);
      if (ex) {
        return computeExampleDiff(
          ex.payload as unknown as Record<string, unknown>,
          currentSnap
        ).length > 0;
      }
    }
    const clean = get().cleanBaselineByElement[element];
    if (!clean) return false;
    return JSON.stringify(currentSnap) !== clean;
  },

  getActiveExample: (element) => {
    const id = get().loadedByElement[element];
    return id ? (findWorkedExampleById(id) ?? null) : null;
  },

  getActiveDiffs: (element) => {
    const ex = get().getActiveExample(element);
    if (!ex) return [];
    const current = captureElementSnapshot(element);
    return computeExampleDiff(ex.payload as unknown as Record<string, unknown>, current);
  },

  loadExampleById: (id) => {
    const ex = findWorkedExampleById(id);
    if (!ex) return null;
    applyWorkedExampleToStores(ex);
    const cleanSnap = JSON.stringify(captureElementSnapshot(ex.element));
    set((s) => ({
      loadedByElement: { ...s.loadedByElement, [ex.element]: ex.id },
      cleanBaselineByElement: { ...s.cleanBaselineByElement, [ex.element]: cleanSnap },
      modalOpen: false,
    }));
    return ex;
  },

  restoreExampleForElement: (element) => {
    const id = get().loadedByElement[element];
    if (!id) return false;
    return get().loadExampleById(id) !== null;
  },
}));
