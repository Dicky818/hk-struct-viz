/**
 * HKStructViz Stage B (v0.10.0) — Traceable Gravity Load Transfer Engine
 * First-edition scope: Single-storey, gravity-only, UDL, 1-way simply-supported slab
 * -> simply-supported parallel beams -> columns (S1 -> B1/B2 -> C1..C4).
 *
 * Non-goals in v1: No rigid-frame joint moments, no automatic wind distribution,
 * no two-way averaging onto 4 beams, no envelope sent downstream as a single action.
 */

import { invalidSectionGeometry } from './geometryValidation';

export const PROJECT_SCHEMA_VERSION = '1.0.0';
export const CONCRETE_UNIT_WEIGHT_KNM3 = 24.5;

export type ProjectNodeKind = 'slab' | 'beam' | 'column';
export type TransferUnit = 'kN/m' | 'kN';
export type TransferValueKind = 'characteristic_Gk_Qk' | 'locked_uls_factored';
export type FlangeWeightOwnership = 'in-slab' | 'web-drop-only' | 'full-beam';
export type MomentTransferStatus = 'not_provided' | 'pinned_concentric_zero';

export interface ProjectLoadCase {
  id: string;
  name: string;
  kind: 'SLS' | 'ULS';
  gammaG: number;
  gammaQ: number;
}

export interface ProjectSlabNode {
  id: string;
  kind: 'slab';
  label: string;
  spanShortM: number;       // One-way spanning direction Lx (m)
  lengthLongM: number;      // Parallel to supporting beams Ly (m)
  gkTotalKPa: number;       // Total characteristic dead load incl. slab self-weight (kPa)
  qkKPa: number;            // Characteristic imposed live load (kPa)
  includesSelfWeight: boolean;
  revision: number;
}

export interface ProjectBeamNode {
  id: string;
  kind: 'beam';
  label: string;
  spanM: number;
  widthMm: number;
  depthMm: number;
  flangeThicknessMm: number;
  includeExtraSelfWeight: boolean;
  flangeWeightOwnership: FlangeWeightOwnership;
  localExtraGkLineKNm: number;  // Local additional dead UDL (separate from transferred slab load)
  localExtraQkLineKNm: number;  // Local additional live UDL
  revision: number;
}

export interface ProjectColumnNode {
  id: string;
  kind: 'column';
  label: string;
  widthMm: number;
  depthMm: number;
  heightM: number;
  includeExtraSelfWeight: boolean;
  localExtraGkKN: number;       // Local additional point dead load on column
  localExtraQkKN: number;       // Local additional point live load on column
  revision: number;
}

export interface TransferLinkSpec {
  transferId: string;
  sourceId: string;
  sourceSupportOrSection: string;
  targetId: string;
  targetPosition: string;
  localAxis: string;
  /** Fraction of source span/reaction (e.g. 0.5 for half-span tributary width on 1-way slab, or 0.5 for simply-supported beam end) */
  tributaryFraction: number;
  expectedUnit: TransferUnit;
  valueKind: TransferValueKind;
  /** Used ONLY when valueKind === 'locked_uls_factored' */
  lockedUlsValue?: number;
  lockedLoadCaseId?: string;
  momentsStatus: MomentTransferStatus;
  /** Revision of source node at last user confirmation */
  confirmedSourceRevision: number;
}

export interface TransferRecord {
  transferId: string;
  sourceId: string;
  sourceSupportOrSection: string;
  targetId: string;
  targetPosition: string;
  localAxis: string;
  signConversion: string;
  valueKind: TransferValueKind;
  gkValue: number | null;
  qkValue: number | null;
  unit: TransferUnit;
  loadCategory: string;
  includedSelfWeight: string;
  flangeOwnership?: FlangeWeightOwnership;
  momentsStatus: MomentTransferStatus;
  sourceRevision: number;
  confirmedSourceRevision: number;
  status: 'synced' | 'stale';
  /** Per-load-case simultaneous values (NEVER envelope!) */
  caseActions: {
    caseId: string;
    caseName: string;
    kind: 'SLS' | 'ULS';
    gammaG: number;
    gammaQ: number;
    value: number | null; // null if locked ULS cannot derive SLS!
    note?: string;
  }[];
}

export interface ProjectModelState {
  schemaVersion: string;
  projectId: string;
  projectName: string;
  slabs: ProjectSlabNode[];
  beams: ProjectBeamNode[];
  columns: ProjectColumnNode[];
  loadCases: ProjectLoadCase[];
  links: TransferLinkSpec[];
}

export interface BeamResolvedSummary {
  beamId: string;
  transferredGkLineKNm: number;
  transferredQkLineKNm: number;
  localExtraSelfWeightGkKNm: number;
  localExtraGkLineKNm: number;
  localExtraQkLineKNm: number;
  totalGkLineKNm: number;
  totalQkLineKNm: number;
  reactionLeftGkKN: number;
  reactionLeftQkKN: number;
  reactionRightGkKN: number;
  reactionRightQkKN: number;
  isStale: boolean;
  incomingRecords: TransferRecord[];
}

export interface ColumnResolvedSummary {
  columnId: string;
  transferredGkKN: number | null;
  transferredQkKN: number | null;
  localExtraSelfWeightGkKN: number;
  localExtraGkKN: number;
  localExtraQkKN: number;
  /** Simultaneous per-case downward axial load (+downward compression) */
  caseTotals: {
    caseId: string;
    caseName: string;
    kind: 'SLS' | 'ULS';
    transferredDownKN: number | null;
    localDownKN: number;
    totalDownKN: number | null;
    blockedReason?: string;
  }[];
  momentsStatus: MomentTransferStatus;
  isStale: boolean;
  incomingRecords: TransferRecord[];
  tracePaths: string[];
}

export interface ProjectValidationError {
  code:
    | 'UNIT_MISMATCH'
    | 'LOAD_CASE_COLLISION'
    | 'CYCLIC_LINK'
    | 'LOCKED_ULS_REFACTOR'
    | 'LOCKED_ULS_REVERSE_SLS'
    | 'MISSING_NODE'
    | 'ENVELOPE_DOWNSTREAM_FORBIDDEN'
    | 'UPSTREAM_DELETE_BLOCKED'
    | 'INVALID_SECTION_GEOMETRY';
  messageZh: string;
  messageEn: string;
}

export interface ProjectEvaluationResult {
  valid: boolean;
  errors: ProjectValidationError[];
  hasStaleDownstream: boolean;
  staleNodeIds: string[];
  printBlocked: boolean;
  transferRecords: TransferRecord[];
  beamSummaries: Record<string, BeamResolvedSummary>;
  columnSummaries: Record<string, ColumnResolvedSummary>;
  equilibriumByCase: {
    caseId: string;
    caseName: string;
    kind: 'SLS' | 'ULS';
    totalAppliedDownKN: number;
    totalColumnDownKN: number | null;
    residualKN: number | null;
    balanced: boolean;
  }[];
}

export const DEFAULT_PROJECT_BENCHMARK: ProjectModelState = {
  schemaVersion: PROJECT_SCHEMA_VERSION,
  projectId: 'HK-PROJ-01',
  projectName: '單層重力荷載傳遞基準模型 S1 → B1/B2 → C1–C4',
  slabs: [
    {
      id: 'S1',
      kind: 'slab',
      label: 'S1 單向簡支板 (4.0m × 6.0m)',
      spanShortM: 4.0,
      lengthLongM: 6.0,
      gkTotalKPa: 5.0,
      qkKPa: 3.0,
      includesSelfWeight: true,
      revision: 1,
    },
  ],
  beams: [
    {
      id: 'B1',
      kind: 'beam',
      label: 'B1 簡支主梁 (6.0m · 承擔 S1 左半 2.0m)',
      spanM: 6.0,
      widthMm: 300,
      depthMm: 600,
      flangeThicknessMm: 150,
      includeExtraSelfWeight: false,
      flangeWeightOwnership: 'in-slab',
      localExtraGkLineKNm: 0,
      localExtraQkLineKNm: 0,
      revision: 1,
    },
    {
      id: 'B2',
      kind: 'beam',
      label: 'B2 簡支主梁 (6.0m · 承擔 S1 右半 2.0m)',
      spanM: 6.0,
      widthMm: 300,
      depthMm: 600,
      flangeThicknessMm: 150,
      includeExtraSelfWeight: false,
      flangeWeightOwnership: 'in-slab',
      localExtraGkLineKNm: 0,
      localExtraQkLineKNm: 0,
      revision: 1,
    },
  ],
  columns: [
    {
      id: 'C1',
      kind: 'column',
      label: 'C1 支柱 (B1 左支座)',
      widthMm: 450,
      depthMm: 450,
      heightM: 3.2,
      includeExtraSelfWeight: false,
      localExtraGkKN: 0,
      localExtraQkKN: 0,
      revision: 1,
    },
    {
      id: 'C2',
      kind: 'column',
      label: 'C2 支柱 (B1 右支座)',
      widthMm: 450,
      depthMm: 450,
      heightM: 3.2,
      includeExtraSelfWeight: false,
      localExtraGkKN: 0,
      localExtraQkKN: 0,
      revision: 1,
    },
    {
      id: 'C3',
      kind: 'column',
      label: 'C3 支柱 (B2 左支座)',
      widthMm: 450,
      depthMm: 450,
      heightM: 3.2,
      includeExtraSelfWeight: false,
      localExtraGkKN: 0,
      localExtraQkKN: 0,
      revision: 1,
    },
    {
      id: 'C4',
      kind: 'column',
      label: 'C4 支柱 (B2 右支座)',
      widthMm: 450,
      depthMm: 450,
      heightM: 3.2,
      includeExtraSelfWeight: false,
      localExtraGkKN: 0,
      localExtraQkKN: 0,
      revision: 1,
    },
  ],
  loadCases: [
    { id: 'SLS1', name: 'SLS Gravity (1.0G + 1.0Q)', kind: 'SLS', gammaG: 1.0, gammaQ: 1.0 },
    { id: 'ULS1', name: 'ULS Gravity (1.4G + 1.6Q)', kind: 'ULS', gammaG: 1.4, gammaQ: 1.6 },
  ],
  links: [
    {
      transferId: 'S1->B1',
      sourceId: 'S1',
      sourceSupportOrSection: 'S1 左支承邊 (x = 0)',
      targetId: 'B1',
      targetPosition: 'B1 全跨均布 (0–6.0 m)',
      localAxis: 'Global Z (垂直向下 +Down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN/m',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'pinned_concentric_zero',
      confirmedSourceRevision: 1,
    },
    {
      transferId: 'S1->B2',
      sourceId: 'S1',
      sourceSupportOrSection: 'S1 右支承邊 (x = 4.0 m)',
      targetId: 'B2',
      targetPosition: 'B2 全跨均布 (0–6.0 m)',
      localAxis: 'Global Z (垂直向下 +Down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN/m',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'pinned_concentric_zero',
      confirmedSourceRevision: 1,
    },
    {
      transferId: 'B1->C1',
      sourceId: 'B1',
      sourceSupportOrSection: 'B1 左支座 (x = 0.0 m)',
      targetId: 'C1',
      targetPosition: 'C1 柱頂中心 (z = H)',
      localAxis: 'Column Local -Z (軸壓向下 +N_down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'not_provided',
      confirmedSourceRevision: 1,
    },
    {
      transferId: 'B1->C2',
      sourceId: 'B1',
      sourceSupportOrSection: 'B1 右支座 (x = 6.0 m)',
      targetId: 'C2',
      targetPosition: 'C2 柱頂中心 (z = H)',
      localAxis: 'Column Local -Z (軸壓向下 +N_down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'not_provided',
      confirmedSourceRevision: 1,
    },
    {
      transferId: 'B2->C3',
      sourceId: 'B2',
      sourceSupportOrSection: 'B2 左支座 (x = 0.0 m)',
      targetId: 'C3',
      targetPosition: 'C3 柱頂中心 (z = H)',
      localAxis: 'Column Local -Z (軸壓向下 +N_down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'not_provided',
      confirmedSourceRevision: 1,
    },
    {
      transferId: 'B2->C4',
      sourceId: 'B2',
      sourceSupportOrSection: 'B2 右支座 (x = 6.0 m)',
      targetId: 'C4',
      targetPosition: 'C4 柱頂中心 (z = H)',
      localAxis: 'Column Local -Z (軸壓向下 +N_down)',
      tributaryFraction: 0.5,
      expectedUnit: 'kN',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'not_provided',
      confirmedSourceRevision: 1,
    },
  ],
};

export function computeBeamExtraSelfWeightKNm(beam: ProjectBeamNode): number {
  if (!beam.includeExtraSelfWeight) return 0;
  const bwM = beam.widthMm / 1000;
  const hM = beam.depthMm / 1000;
  const hfM = beam.flangeThicknessMm / 1000;
  if (beam.flangeWeightOwnership === 'in-slab') {
    // Only count web drop below slab soffit to prevent double counting slab volume
    const dropM = Math.max(0, hM - hfM);
    return CONCRETE_UNIT_WEIGHT_KNM3 * bwM * dropM;
  }
  if (beam.flangeWeightOwnership === 'web-drop-only') {
    const dropM = Math.max(0, hM - hfM);
    return CONCRETE_UNIT_WEIGHT_KNM3 * bwM * dropM;
  }
  // full-beam rectangular web height (use only if slab does not cover beam top)
  return CONCRETE_UNIT_WEIGHT_KNM3 * bwM * hM;
}

export function computeColumnExtraSelfWeightKN(col: ProjectColumnNode): number {
  if (!col.includeExtraSelfWeight) return 0;
  return CONCRETE_UNIT_WEIGHT_KNM3 * (col.widthMm / 1000) * (col.depthMm / 1000) * col.heightM;
}

/**
 * Guard 1: Check for cyclic dependencies across links (DAG verification).
 */
export function detectCycles(links: TransferLinkSpec[]): boolean {
  const adj = new Map<string, string[]>();
  for (const l of links) {
    const arr = adj.get(l.sourceId) ?? [];
    arr.push(l.targetId);
    adj.set(l.sourceId, arr);
  }
  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const dfs = (u: string): boolean => {
    state.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      if (state.get(v) === 1) return true;
      if ((state.get(v) ?? 0) === 0 && dfs(v)) return true;
    }
    state.set(u, 2);
    return false;
  };
  for (const node of adj.keys()) {
    if ((state.get(node) ?? 0) === 0 && dfs(node)) return true;
  }
  return false;
}

/**
 * Guard 2: Idempotent upsert of a transfer link (never duplicates an existing source->target path).
 */
export function upsertTransferLink(
  links: TransferLinkSpec[],
  incoming: TransferLinkSpec
): { links: TransferLinkSpec[]; action: 'updated' | 'added' } {
  const idx = links.findIndex(
    (l) =>
      l.transferId === incoming.transferId ||
      (l.sourceId === incoming.sourceId &&
        l.targetId === incoming.targetId &&
        l.sourceSupportOrSection === incoming.sourceSupportOrSection)
  );
  if (idx >= 0) {
    const next = [...links];
    next[idx] = { ...incoming };
    return { links: next, action: 'updated' };
  }
  return { links: [...links, { ...incoming }], action: 'added' };
}

/**
 * Guard 3: Prevent deleting an upstream node while active downstream links reference it.
 */
export function canDeleteNode(
  model: ProjectModelState,
  nodeId: string
): { allowed: boolean; error?: ProjectValidationError; dependentTargets: string[] } {
  const deps = model.links.filter((l) => l.sourceId === nodeId).map((l) => l.targetId);
  if (deps.length > 0) {
    return {
      allowed: false,
      dependentTargets: deps,
      error: {
        code: 'UPSTREAM_DELETE_BLOCKED',
        messageZh: `無法刪除上游構件 ${nodeId}：仍有下游傳力連線指向 ${deps.join(', ')}，請先解除連線或重新指定支承。`,
        messageEn: `Cannot delete upstream node ${nodeId}: active transfer links target ${deps.join(', ')}. Disconnect downstream links first.`,
      },
    };
  }
  return { allowed: true, dependentTargets: [] };
}

/**
 * Guard 4: Validate a proposed transfer link against unit, cycle, envelope, and locked-ULS rules.
 */
export function validateTransferProposal(
  model: ProjectModelState,
  proposal: TransferLinkSpec,
  options?: { isEnvelopeInput?: boolean; attemptRefactorLockedUls?: boolean; attemptReverseSlsFromLockedUls?: boolean }
): ProjectValidationError[] {
  const errs: ProjectValidationError[] = [];
  if (options?.isEnvelopeInput) {
    errs.push({
      code: 'ENVELOPE_DOWNSTREAM_FORBIDDEN',
      messageZh: '禁止把多工況包絡（Envelope）當作單一同時作用傳送至下游構件，必須保留每組同時作用記錄。',
      messageEn: 'Envelope extrema cannot be transferred downstream as a single simultaneous action.',
    });
  }
  if (proposal.valueKind === 'locked_uls_factored' && options?.attemptRefactorLockedUls) {
    errs.push({
      code: 'LOCKED_ULS_REFACTOR',
      messageZh: '已分項 ULS 傳入值已鎖定工況 ID，禁止再次乘上 γG / γQ 分項係數。',
      messageEn: 'Locked already-factored ULS transfer cannot be re-factored with γG / γQ.',
    });
  }
  if (proposal.valueKind === 'locked_uls_factored' && options?.attemptReverseSlsFromLockedUls) {
    errs.push({
      code: 'LOCKED_ULS_REVERSE_SLS',
      messageZh: '已分項 ULS 傳入值禁止除以分項係數反推 SLS 服務荷載。',
      messageEn: 'Cannot divide back a locked ULS factored action to guess SLS service load.',
    });
  }

  const allNodeKinds = new Map<string, ProjectNodeKind>();
  model.slabs.forEach((s) => allNodeKinds.set(s.id, 'slab'));
  model.beams.forEach((b) => allNodeKinds.set(b.id, 'beam'));
  model.columns.forEach((c) => allNodeKinds.set(c.id, 'column'));

  const srcKind = allNodeKinds.get(proposal.sourceId);
  const tgtKind = allNodeKinds.get(proposal.targetId);
  if (!srcKind || !tgtKind) {
    errs.push({
      code: 'MISSING_NODE',
      messageZh: `找不到來源 (${proposal.sourceId}) 或目標 (${proposal.targetId}) 構件。`,
      messageEn: `Source (${proposal.sourceId}) or target (${proposal.targetId}) node does not exist.`,
    });
    return errs;
  }

  // Unit compatibility check: slab->beam expects kN/m; beam->column expects kN
  if (srcKind === 'slab' && tgtKind === 'beam' && proposal.expectedUnit !== 'kN/m') {
    errs.push({
      code: 'UNIT_MISMATCH',
      messageZh: `單位不符：板→梁線荷載傳遞須為 kN/m，但傳入單位為 ${proposal.expectedUnit}。`,
      messageEn: `Unit mismatch: Slab → Beam transfer requires kN/m, got ${proposal.expectedUnit}.`,
    });
  }
  if (srcKind === 'beam' && tgtKind === 'column' && proposal.expectedUnit !== 'kN') {
    errs.push({
      code: 'UNIT_MISMATCH',
      messageZh: `單位不符：梁→柱支座反力傳遞須為 kN，但傳入單位為 ${proposal.expectedUnit}。`,
      messageEn: `Unit mismatch: Beam → Column reaction transfer requires kN, got ${proposal.expectedUnit}.`,
    });
  }
  if (srcKind === 'column' || (srcKind === 'slab' && tgtKind === 'column') || (srcKind === 'beam' && tgtKind === 'slab')) {
    errs.push({
      code: 'CYCLIC_LINK',
      messageZh: `不允許的傳力方向 (${srcKind} → ${tgtKind})：首版僅允許 單向板 → 梁 → 柱 單向無環重力路徑。`,
      messageEn: `Unsupported or cyclic direction (${srcKind} → ${tgtKind}): v1 permits acyclic Slab → Beam → Column gravity transfers only.`,
    });
  }

  const candidateLinks = upsertTransferLink(model.links, proposal).links;
  if (detectCycles(candidateLinks)) {
    errs.push({
      code: 'CYCLIC_LINK',
      messageZh: `偵測到循環連線（${proposal.sourceId} → ${proposal.targetId}），已拒絕建立。`,
      messageEn: `Cyclic transfer link detected (${proposal.sourceId} → ${proposal.targetId}); rejected.`,
    });
  }

  return errs;
}

/**
 * Evaluate the entire gravity load transfer model and verify equilibrium per load case.
 */
export function evaluateProjectModel(model: ProjectModelState): ProjectEvaluationResult {
  const errors: ProjectValidationError[] = [];
  // No transfer actions from invalid beam geometry, even when self-weight is OFF.
  for (const beam of model.beams) {
    const blocked = invalidSectionGeometry('beam', beam);
    if (blocked) errors.push({ code: 'INVALID_SECTION_GEOMETRY', messageZh: `${beam.id}: ${blocked}`, messageEn: `${beam.id}: ${blocked}` });
  }
  if (errors.length) return {
    valid: false, errors, hasStaleDownstream: false, staleNodeIds: [], printBlocked: true,
    transferRecords: [], beamSummaries: {}, columnSummaries: {}, equilibriumByCase: [],
  };

  // Validate load case name/id collisions (same name with different factors or duplicate IDs)
  const seenNames = new Map<string, ProjectLoadCase>();
  const seenIds = new Set<string>();
  for (const lc of model.loadCases) {
    if (seenIds.has(lc.id)) {
      errors.push({
        code: 'LOAD_CASE_COLLISION',
        messageZh: `重複的工況識別碼 ${lc.id}。`,
        messageEn: `Duplicate load case ID ${lc.id}.`,
      });
    }
    seenIds.add(lc.id);
    const prev = seenNames.get(lc.name.trim());
    if (prev && (prev.gammaG !== lc.gammaG || prev.gammaQ !== lc.gammaQ || prev.id !== lc.id)) {
      errors.push({
        code: 'LOAD_CASE_COLLISION',
        messageZh: `同名不同工況衝突：「${lc.name}」同時對應不同分項係數，已拒絕混用。`,
        messageEn: `Same-name conflicting load case "${lc.name}" with differing partial factors rejected.`,
      });
    }
    seenNames.set(lc.name.trim(), lc);
  }

  // Validate every link
  for (const link of model.links) {
    const linkErrs = validateTransferProposal(model, link);
    errors.push(...linkErrs);
  }

  const slabMap = new Map(model.slabs.map((s) => [s.id, s]));
  const beamMap = new Map(model.beams.map((b) => [b.id, b]));
  const colMap = new Map(model.columns.map((c) => [c.id, c]));

  const transferRecords: TransferRecord[] = [];
  const beamSummaries: Record<string, BeamResolvedSummary> = {};
  const columnSummaries: Record<string, ColumnResolvedSummary> = {};
  const staleSet = new Set<string>();

  // Step 1: Slab -> Beam transfers
  for (const beam of model.beams) {
    const incomingLinks = model.links.filter((l) => l.targetId === beam.id && slabMap.has(l.sourceId));
    let tGk = 0;
    let tQk = 0;
    let beamStale = false;
    const beamRecords: TransferRecord[] = [];

    for (const link of incomingLinks) {
      const slab = slabMap.get(link.sourceId)!;
      const tribWidthM = slab.spanShortM * link.tributaryFraction;
      const isLinkStale = link.confirmedSourceRevision !== slab.revision;
      if (isLinkStale) {
        beamStale = true;
        staleSet.add(beam.id);
      }
      const gkLine = link.valueKind === 'characteristic_Gk_Qk' ? slab.gkTotalKPa * tribWidthM : null;
      const qkLine = link.valueKind === 'characteristic_Gk_Qk' ? slab.qkKPa * tribWidthM : null;
      if (gkLine !== null) tGk += gkLine;
      if (qkLine !== null) tQk += qkLine;

      const caseActions = model.loadCases.map((lc) => {
        if (link.valueKind === 'locked_uls_factored') {
          if (lc.id === link.lockedLoadCaseId && typeof link.lockedUlsValue === 'number') {
            return {
              caseId: lc.id,
              caseName: lc.name,
              kind: lc.kind,
              gammaG: 1.0,
              gammaQ: 0.0,
              value: link.lockedUlsValue,
              note: '已分項鎖定值（不再乘分項係數）/ Locked factored ULS (no re-factoring)',
            };
          }
          return {
            caseId: lc.id,
            caseName: lc.name,
            kind: lc.kind,
            gammaG: lc.gammaG,
            gammaQ: lc.gammaQ,
            value: null,
            note: '鎖定 ULS 不可反推其他工況 / Locked ULS cannot derive other cases or SLS',
          };
        }
        return {
          caseId: lc.id,
          caseName: lc.name,
          kind: lc.kind,
          gammaG: lc.gammaG,
          gammaQ: lc.gammaQ,
          value: lc.gammaG * (gkLine ?? 0) + lc.gammaQ * (qkLine ?? 0),
        };
      });

      const rec: TransferRecord = {
        transferId: link.transferId,
        sourceId: slab.id,
        sourceSupportOrSection: link.sourceSupportOrSection,
        targetId: beam.id,
        targetPosition: link.targetPosition,
        localAxis: link.localAxis,
        signConversion: `板支承向上反力 (+R_slab) → 梁頂向下均布線荷載 (+w_down，分擔寬 ${tribWidthM.toFixed(2)} m)`,
        valueKind: link.valueKind,
        gkValue: gkLine,
        qkValue: qkLine,
        unit: 'kN/m',
        loadCategory: 'Gravity UDL (1-Way Slab Tributary)',
        includedSelfWeight: slab.includesSelfWeight
          ? `${slab.id} 已含板自重 / Slab SW included`
          : `${slab.id} 未含板自重 / Slab SW excluded`,
        flangeOwnership: beam.flangeWeightOwnership,
        momentsStatus: link.momentsStatus,
        sourceRevision: slab.revision,
        confirmedSourceRevision: link.confirmedSourceRevision,
        status: isLinkStale ? 'stale' : 'synced',
        caseActions,
      };
      beamRecords.push(rec);
      transferRecords.push(rec);
    }

    const extraSw = computeBeamExtraSelfWeightKNm(beam);
    const totalGk = tGk + extraSw + beam.localExtraGkLineKNm;
    const totalQk = tQk + beam.localExtraQkLineKNm;
    // Simply supported uniform beam: R_L = R_R = w * L / 2
    beamSummaries[beam.id] = {
      beamId: beam.id,
      transferredGkLineKNm: tGk,
      transferredQkLineKNm: tQk,
      localExtraSelfWeightGkKNm: extraSw,
      localExtraGkLineKNm: beam.localExtraGkLineKNm,
      localExtraQkLineKNm: beam.localExtraQkLineKNm,
      totalGkLineKNm: totalGk,
      totalQkLineKNm: totalQk,
      reactionLeftGkKN: (totalGk * beam.spanM) / 2,
      reactionLeftQkKN: (totalQk * beam.spanM) / 2,
      reactionRightGkKN: (totalGk * beam.spanM) / 2,
      reactionRightQkKN: (totalQk * beam.spanM) / 2,
      isStale: beamStale,
      incomingRecords: beamRecords,
    };
  }

  // Step 2: Beam -> Column transfers
  for (const col of model.columns) {
    const incomingLinks = model.links.filter((l) => l.targetId === col.id && beamMap.has(l.sourceId));
    let tGkSum: number | null = 0;
    let tQkSum: number | null = 0;
    let colStale = false;
    const colRecords: TransferRecord[] = [];
    const tracePaths: string[] = [];
    let momentsStatus: MomentTransferStatus = 'not_provided';

    for (const link of incomingLinks) {
      const beam = beamMap.get(link.sourceId)!;
      const bSum = beamSummaries[beam.id];
      const isLinkStale = link.confirmedSourceRevision !== beam.revision || bSum.isStale;
      if (isLinkStale) {
        colStale = true;
        staleSet.add(col.id);
      }
      if (link.momentsStatus === 'pinned_concentric_zero') {
        momentsStatus = 'pinned_concentric_zero';
      }

      const rGk = link.valueKind === 'characteristic_Gk_Qk' ? bSum.totalGkLineKNm * beam.spanM * link.tributaryFraction : null;
      const rQk = link.valueKind === 'characteristic_Gk_Qk' ? bSum.totalQkLineKNm * beam.spanM * link.tributaryFraction : null;
      if (rGk === null || rQk === null) {
        tGkSum = null;
        tQkSum = null;
      } else if (tGkSum !== null && tQkSum !== null) {
        tGkSum += rGk;
        tQkSum += rQk;
      }

      const caseActions = model.loadCases.map((lc) => {
        if (link.valueKind === 'locked_uls_factored') {
          if (lc.id === link.lockedLoadCaseId && typeof link.lockedUlsValue === 'number') {
            return {
              caseId: lc.id,
              caseName: lc.name,
              kind: lc.kind,
              gammaG: 1.0,
              gammaQ: 0.0,
              value: link.lockedUlsValue,
              note: '已分項鎖定 ULS 軸力（禁止再分項）/ Locked ULS (no re-factoring)',
            };
          }
          return {
            caseId: lc.id,
            caseName: lc.name,
            kind: lc.kind,
            gammaG: lc.gammaG,
            gammaQ: lc.gammaQ,
            value: null,
            note: '鎖定 ULS 禁止反推 SLS / Locked ULS forbids dividing back to SLS',
          };
        }
        return {
          caseId: lc.id,
          caseName: lc.name,
          kind: lc.kind,
          gammaG: lc.gammaG,
          gammaQ: lc.gammaQ,
          value: lc.gammaG * (rGk ?? 0) + lc.gammaQ * (rQk ?? 0),
        };
      });

      const rec: TransferRecord = {
        transferId: link.transferId,
        sourceId: beam.id,
        sourceSupportOrSection: link.sourceSupportOrSection,
        targetId: col.id,
        targetPosition: link.targetPosition,
        localAxis: link.localAxis,
        signConversion: `梁支座向上反力 (+R_y,beam) → 支柱向下軸壓 (+N_down,col)；Mx/My：${
          link.momentsStatus === 'not_provided' ? '未提供 Not provided' : '鉸接對中零彎矩 Pinned zero'
        }`,
        valueKind: link.valueKind,
        gkValue: rGk,
        qkValue: rQk,
        unit: 'kN',
        loadCategory: 'Gravity Support Reaction',
        includedSelfWeight: beam.includeExtraSelfWeight
          ? `含板自重 + ${beam.id} 梁肋自重 (${beam.flangeWeightOwnership})`
          : `僅含上游板自重（${beam.id} 額外梁自重關閉）`,
        flangeOwnership: beam.flangeWeightOwnership,
        momentsStatus: link.momentsStatus,
        sourceRevision: beam.revision,
        confirmedSourceRevision: link.confirmedSourceRevision,
        status: isLinkStale ? 'stale' : 'synced',
        caseActions,
      };
      colRecords.push(rec);
      transferRecords.push(rec);

      // Build human-readable upstream chain (C1 <- B1 左支座 <- S1)
      const upstreamSlabs = bSum.incomingRecords.map((r) => r.sourceId);
      const chain = upstreamSlabs.length
        ? `${col.id} ← ${link.sourceSupportOrSection} ← ${upstreamSlabs.join(' + ')}`
        : `${col.id} ← ${link.sourceSupportOrSection}`;
      tracePaths.push(chain);
    }

    const extraColSw = computeColumnExtraSelfWeightKN(col);
    const caseTotals = model.loadCases.map((lc) => {
      const localDown = lc.gammaG * (extraColSw + col.localExtraGkKN) + lc.gammaQ * col.localExtraQkKN;
      let transDown = 0;
      let blockedReason: string | undefined;
      for (const rec of colRecords) {
        const ca = rec.caseActions.find((a) => a.caseId === lc.id);
        if (!ca || ca.value === null) {
          blockedReason = ca?.note ?? '缺少此工況同步傳遞值 / Missing simultaneous transfer value';
          break;
        }
        transDown += ca.value;
      }
      if (blockedReason) {
        return {
          caseId: lc.id,
          caseName: lc.name,
          kind: lc.kind,
          transferredDownKN: null,
          localDownKN: localDown,
          totalDownKN: null,
          blockedReason,
        };
      }
      return {
        caseId: lc.id,
        caseName: lc.name,
        kind: lc.kind,
        transferredDownKN: transDown,
        localDownKN: localDown,
        totalDownKN: transDown + localDown,
      };
    });

    columnSummaries[col.id] = {
      columnId: col.id,
      transferredGkKN: tGkSum,
      transferredQkKN: tQkSum,
      localExtraSelfWeightGkKN: extraColSw,
      localExtraGkKN: col.localExtraGkKN,
      localExtraQkKN: col.localExtraQkKN,
      caseTotals,
      momentsStatus,
      isStale: colStale,
      incomingRecords: colRecords,
      tracePaths,
    };
  }

  // Step 3: Global Vertical Equilibrium Verification per load case (residual <= 0.0001 kN)
  const equilibriumByCase = model.loadCases.map((lc) => {
    let applied = 0;
    for (const s of model.slabs) {
      applied += (lc.gammaG * s.gkTotalKPa + lc.gammaQ * s.qkKPa) * s.spanShortM * s.lengthLongM;
    }
    for (const b of model.beams) {
      const bExtraSw = computeBeamExtraSelfWeightKNm(b);
      applied += (lc.gammaG * (bExtraSw + b.localExtraGkLineKNm) + lc.gammaQ * b.localExtraQkLineKNm) * b.spanM;
    }
    for (const c of model.columns) {
      const cExtraSw = computeColumnExtraSelfWeightKN(c);
      applied += lc.gammaG * (cExtraSw + c.localExtraGkKN) + lc.gammaQ * c.localExtraQkKN;
    }

    let colTotal: number | null = 0;
    for (const col of model.columns) {
      const ct = columnSummaries[col.id]?.caseTotals.find((t) => t.caseId === lc.id);
      if (!ct || ct.totalDownKN === null) {
        colTotal = null;
        break;
      }
      colTotal += ct.totalDownKN;
    }
    const residual = colTotal === null ? null : Math.abs(colTotal - applied);
    return {
      caseId: lc.id,
      caseName: lc.name,
      kind: lc.kind,
      totalAppliedDownKN: applied,
      totalColumnDownKN: colTotal,
      residualKN: residual,
      balanced: residual !== null && residual <= 0.0001,
    };
  });

  const hasStaleDownstream = staleSet.size > 0;
  return {
    valid: errors.length === 0,
    errors,
    hasStaleDownstream,
    staleNodeIds: Array.from(staleSet),
    printBlocked: errors.length > 0 || hasStaleDownstream,
    transferRecords,
    beamSummaries,
    columnSummaries,
    equilibriumByCase,
  };
}

/**
 * Parse & validate imported versioned Project JSON cleanly (fail-closed on invalid schema).
 */
export function parseProjectModelJson(raw: unknown): ProjectModelState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const payload = (o.project && typeof o.project === 'object' ? o.project : o) as Record<string, unknown>;
  if (
    typeof payload.projectId !== 'string' ||
    !Array.isArray(payload.slabs) ||
    !Array.isArray(payload.beams) ||
    !Array.isArray(payload.columns) ||
    !Array.isArray(payload.loadCases) ||
    !Array.isArray(payload.links)
  ) {
    return null;
  }
  return JSON.parse(JSON.stringify(payload)) as ProjectModelState;
}
