import { create } from 'zustand';
import {
  DEFAULT_PROJECT_BENCHMARK,
  evaluateProjectModel,
  parseProjectModelJson,
  upsertTransferLink,
  validateTransferProposal,
  canDeleteNode,
  type ProjectBeamNode,
  type ProjectColumnNode,
  type ProjectModelState,
  type ProjectSlabNode,
  type ProjectValidationError,
  type TransferLinkSpec,
} from '../engine/projectTransferSolver';

const STORAGE_KEY = 'hkstructviz_project_model_v010';

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function projectShareUrl(model: ProjectModelState, base: string): string {
  const cleanBase = base.split(/[?#]/)[0];
  const payload = { element: 'project', project: model };
  return `${cleanBase}#state=${btoa(encodeURIComponent(JSON.stringify(payload)))}`;
}

export function loadProjectFromHash(hash: string): ProjectModelState | null {
  if (!hash.startsWith('#state=')) return null;
  try {
    const shared = JSON.parse(decodeURIComponent(atob(hash.slice('#state='.length))));
    if (shared && (shared.element === 'project' || shared.project)) {
      const parsed = parseProjectModelJson(shared);
      if (parsed && evaluateProjectModel(parsed).valid) return parsed;
    }
  } catch {
    // Ignore malformed share hash and fall back safely
  }
  return null;
}

function loadInitialProject(): ProjectModelState {
  try {
    if (typeof window !== 'undefined') {
      const fromHash = loadProjectFromHash(window.location.hash);
      if (fromHash) return fromHash;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = parseProjectModelJson(JSON.parse(raw));
        if (parsed) return parsed;
      }
    }
  } catch {
    // Fallback cleanly to benchmark
  }
  return clone(DEFAULT_PROJECT_BENCHMARK);
}

function persistProject(model: ProjectModelState) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface ProjectStoreState {
  model: ProjectModelState;
  selectedNodeId: string;
  previewOpen: boolean;
  lastError: ProjectValidationError | null;
  lastActionNotice: string | null;

  setSelectedNodeId: (id: string) => void;
  setPreviewOpen: (open: boolean) => void;
  clearNotices: () => void;

  /** Updating an upstream slab increments its revision, marking downstream links STALE until confirmed! */
  updateSlab: (id: string, patch: Partial<Omit<ProjectSlabNode, 'id' | 'kind' | 'revision'>>) => void;
  /** Updating a beam increments its revision, marking downstream column links STALE until confirmed! */
  updateBeam: (id: string, patch: Partial<Omit<ProjectBeamNode, 'id' | 'kind' | 'revision'>>) => void;
  updateColumn: (id: string, patch: Partial<Omit<ProjectColumnNode, 'id' | 'kind' | 'revision'>>) => void;

  /** Idempotent confirmation of all pending/stale transfer links after user reviews preview */
  confirmAllPendingTransfers: () => void;
  /** Idempotent upsert of a single transfer link with validation guards */
  proposeAndConfirmLink: (
    link: TransferLinkSpec,
    options?: { isEnvelopeInput?: boolean; attemptRefactorLockedUls?: boolean; attemptReverseSlsFromLockedUls?: boolean }
  ) => { ok: boolean; action?: 'updated' | 'added'; errors: ProjectValidationError[] };
  /** Guarded deletion test */
  attemptDeleteNode: (nodeId: string) => { ok: boolean; error?: ProjectValidationError };

  resetBenchmark: () => void;
  importProjectJson: (raw: unknown) => boolean;
}

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  model: loadInitialProject(),
  selectedNodeId: 'C1',
  previewOpen: false,
  lastError: null,
  lastActionNotice: null,

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setPreviewOpen: (open) => set({ previewOpen: open }),
  clearNotices: () => set({ lastError: null, lastActionNotice: null }),

  updateSlab: (id, patch) =>
    set((s) => {
      const next: ProjectModelState = {
        ...s.model,
        slabs: s.model.slabs.map((sl) =>
          sl.id === id ? { ...sl, ...patch, revision: sl.revision + 1 } : sl
        ),
      };
      persistProject(next);
      return {
        model: next,
        lastError: null,
        lastActionNotice: `已更新上游 ${id}（修訂號遞增）；受影響下游已標記「待重算 Stale」，請預覽並確認傳遞。`,
      };
    }),

  updateBeam: (id, patch) =>
    set((s) => {
      const next: ProjectModelState = {
        ...s.model,
        beams: s.model.beams.map((b) =>
          b.id === id ? { ...b, ...patch, revision: b.revision + 1 } : b
        ),
      };
      persistProject(next);
      return {
        model: next,
        lastError: null,
        lastActionNotice: `已更新上游 ${id}（修訂號遞增）；僅 ${id} 下游支柱已標記「待重算 Stale」，未影響獨立支路。`,
      };
    }),

  updateColumn: (id, patch) =>
    set((s) => {
      const next: ProjectModelState = {
        ...s.model,
        columns: s.model.columns.map((c) =>
          c.id === id ? { ...c, ...patch, revision: c.revision + 1 } : c
        ),
      };
      persistProject(next);
      return { model: next, lastError: null };
    }),

  confirmAllPendingTransfers: () =>
    set((s) => {
      const slabRev = new Map(s.model.slabs.map((x) => [x.id, x.revision]));
      const beamRev = new Map(s.model.beams.map((x) => [x.id, x.revision]));
      const syncedLinks = s.model.links.map((l) => ({
        ...l,
        confirmedSourceRevision: slabRev.get(l.sourceId) ?? beamRev.get(l.sourceId) ?? l.confirmedSourceRevision,
      }));
      const next: ProjectModelState = { ...s.model, links: syncedLinks };
      persistProject(next);
      return {
        model: next,
        previewOpen: false,
        lastError: null,
        lastActionNotice: '已確認並同步全部重力傳力記錄（原地更新既有 transferId，無重複累加）。 / All gravity transfers synced idempotently.',
      };
    }),

  proposeAndConfirmLink: (link, options) => {
    const model = get().model;
    const errors = validateTransferProposal(model, link, options);
    if (errors.length > 0) {
      set({ lastError: errors[0] });
      return { ok: false, errors };
    }
    const { links, action } = upsertTransferLink(model.links, link);
    const next = { ...model, links };
    const evalCheck = evaluateProjectModel(next);
    if (!evalCheck.valid) {
      set({ lastError: evalCheck.errors[0] });
      return { ok: false, errors: evalCheck.errors };
    }
    persistProject(next);
    set({
      model: next,
      lastError: null,
      lastActionNotice:
        action === 'updated'
          ? `連線 ${link.transferId} 已原地更新（不重複累加）。 / Updated existing link ${link.transferId} (idempotent).`
          : `已新增傳力連線 ${link.transferId}。 / Added transfer link ${link.transferId}.`,
    });
    return { ok: true, action, errors: [] };
  },

  attemptDeleteNode: (nodeId) => {
    const check = canDeleteNode(get().model, nodeId);
    if (!check.allowed) {
      set({ lastError: check.error ?? null });
      return { ok: false, error: check.error };
    }
    set((s) => {
      const next: ProjectModelState = {
        ...s.model,
        slabs: s.model.slabs.filter((x) => x.id !== nodeId),
        beams: s.model.beams.filter((x) => x.id !== nodeId),
        columns: s.model.columns.filter((x) => x.id !== nodeId),
        links: s.model.links.filter((l) => l.targetId !== nodeId && l.sourceId !== nodeId),
      };
      persistProject(next);
      return { model: next, lastError: null };
    });
    return { ok: true };
  },

  resetBenchmark: () => {
    const fresh = clone(DEFAULT_PROJECT_BENCHMARK);
    persistProject(fresh);
    set({
      model: fresh,
      selectedNodeId: 'C1',
      previewOpen: false,
      lastError: null,
      lastActionNotice: '已還原基準驗收模型 HK-PROJ-01（S1 4m×6m → B1/B2 → C1–C4，ULS 總平衡 283.2 kN）。',
    });
  },

  importProjectJson: (raw) => {
    const parsed = parseProjectModelJson(raw);
    if (!parsed) {
      set({
        lastError: {
          code: 'MISSING_NODE',
          messageZh: '無效的工程模型 JSON 檔案，已拒絕載入。',
          messageEn: 'Invalid Project JSON schema; import rejected.',
        },
      });
      return false;
    }
    const ev = evaluateProjectModel(parsed);
    if (!ev.valid) {
      set({ lastError: ev.errors[0] });
      return false;
    }
    persistProject(parsed);
    set({
      model: parsed,
      lastError: null,
      lastActionNotice: `已匯入工程模型 ${parsed.projectId}。 / Imported project ${parsed.projectId}.`,
    });
    return true;
  },
}));
