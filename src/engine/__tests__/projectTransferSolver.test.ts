import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROJECT_BENCHMARK,
  evaluateProjectModel,
  upsertTransferLink,
  validateTransferProposal,
  canDeleteNode,
  parseProjectModelJson,
  type ProjectModelState,
} from '../projectTransferSolver';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('Stage B: Traceable Gravity Load Transfer (S1 -> B1/B2 -> C1..C4)', () => {
  it('matches exact hand-calculated benchmark values and balances global equilibrium within 0.0001 kN', () => {
    const res = evaluateProjectModel(clone(DEFAULT_PROJECT_BENCHMARK));
    expect(res.valid).toBe(true);
    expect(res.hasStaleDownstream).toBe(false);
    expect(res.printBlocked).toBe(false);

    // S1 -> B1: Gk,line = 5 * 2 = 10 kN/m, Qk,line = 3 * 2 = 6 kN/m
    expect(res.beamSummaries.B1.transferredGkLineKNm).toBeCloseTo(10.0, 6);
    expect(res.beamSummaries.B1.transferredQkLineKNm).toBeCloseTo(6.0, 6);

    // B1 -> C1: RG = 10 * 6 / 2 = 30 kN, RQ = 6 * 6 / 2 = 18 kN
    expect(res.columnSummaries.C1.transferredGkKN).toBeCloseTo(30.0, 6);
    expect(res.columnSummaries.C1.transferredQkKN).toBeCloseTo(18.0, 6);

    // C1 SLS = 48.0 kN downward; C1 ULS = 1.4*30 + 1.6*18 = 70.8 kN downward
    const c1Sls = res.columnSummaries.C1.caseTotals.find((c) => c.caseId === 'SLS1')!;
    const c1Uls = res.columnSummaries.C1.caseTotals.find((c) => c.caseId === 'ULS1')!;
    expect(c1Sls.totalDownKN).toBeCloseTo(48.0, 6);
    expect(c1Uls.totalDownKN).toBeCloseTo(70.8, 6);
    expect(res.columnSummaries.C1.tracePaths[0]).toContain('C1 ← B1 左支座');
    expect(res.columnSummaries.C1.tracePaths[0]).toContain('S1');

    // Global equilibrium: 4 * 70.8 = 283.2 kN == (1.4*5 + 1.6*3) * 4 * 6
    const ulsEq = res.equilibriumByCase.find((e) => e.caseId === 'ULS1')!;
    expect(ulsEq.totalAppliedDownKN).toBeCloseTo(283.2, 6);
    expect(ulsEq.totalColumnDownKN).toBeCloseTo(283.2, 6);
    expect(ulsEq.residualKN!).toBeLessThanOrEqual(0.0001);
    expect(ulsEq.balanced).toBe(true);
  });

  it('isolates extra beam self-weight on B1 ONLY: B2, S1, and C3/C4 stay strictly unchanged', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    model.beams[0].includeExtraSelfWeight = true; // B1 ONLY (web drop 0.3*(0.6-0.15)*24.5 = 3.3075 kN/m)
    model.beams[0].revision += 1;
    // Confirm B1->C1/C2 links
    model.links.forEach((l) => {
      if (l.sourceId === 'B1') l.confirmedSourceRevision = model.beams[0].revision;
    });

    const res = evaluateProjectModel(model);
    expect(res.valid).toBe(true);
    expect(res.beamSummaries.B1.localExtraSelfWeightGkKNm).toBeCloseTo(24.5 * 0.3 * 0.45, 6);
    // B2 & C3/C4 completely untouched
    expect(res.beamSummaries.B2.totalGkLineKNm).toBeCloseTo(10.0, 6);
    expect(res.columnSummaries.C3.caseTotals.find((c) => c.caseId === 'ULS1')!.totalDownKN).toBeCloseTo(70.8, 6);
    // C1 increases by 1.4 * (3.3075 * 6 / 2) = 13.8915 kN
    expect(res.columnSummaries.C1.caseTotals.find((c) => c.caseId === 'ULS1')!.totalDownKN).toBeCloseTo(
      70.8 + 1.4 * (24.5 * 0.3 * 0.45 * 3.0),
      5
    );
    // Global equilibrium STILL holds within 0.0001 kN
    expect(res.equilibriumByCase.find((e) => e.caseId === 'ULS1')!.residualKN!).toBeLessThanOrEqual(0.0001);
  });

  it('Negative Case 1 (Idempotent): re-confirming same transfer updates in place without double-adding', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    const { links, action } = upsertTransferLink(model.links, { ...model.links[0] });
    expect(action).toBe('updated');
    expect(links).toHaveLength(model.links.length);
  });

  it('Negative Case 2 (Unit mismatch): rejects kN unit into Slab->Beam kN/m slot', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    const errs = validateTransferProposal(model, { ...model.links[0], expectedUnit: 'kN' });
    expect(errs.some((e) => e.code === 'UNIT_MISMATCH')).toBe(true);
  });

  it('Negative Case 3 (Same-name different load case): rejects conflicting load cases with identical name', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    model.loadCases.push({ id: 'ULS2', name: 'ULS Gravity (1.4G + 1.6Q)', kind: 'ULS', gammaG: 1.2, gammaQ: 1.2 });
    const res = evaluateProjectModel(model);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'LOAD_CASE_COLLISION')).toBe(true);
  });

  it('Negative Case 4 (Locked ULS factored): forbids re-factoring AND forbids dividing back to guess SLS', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    const lockedLink = {
      ...model.links[2],
      valueKind: 'locked_uls_factored' as const,
      lockedUlsValue: 70.8,
      lockedLoadCaseId: 'ULS1',
    };
    expect(
      validateTransferProposal(model, lockedLink, { attemptRefactorLockedUls: true }).some(
        (e) => e.code === 'LOCKED_ULS_REFACTOR'
      )
    ).toBe(true);
    expect(
      validateTransferProposal(model, lockedLink, { attemptReverseSlsFromLockedUls: true }).some(
        (e) => e.code === 'LOCKED_ULS_REVERSE_SLS'
      )
    ).toBe(true);
    // In evaluation, SLS1 must be null (blocked), while ULS1 preserves exact 70.8 without re-multiplying
    model.links[2] = lockedLink;
    const res = evaluateProjectModel(model);
    const c1Sls = res.columnSummaries.C1.caseTotals.find((c) => c.caseId === 'SLS1')!;
    const c1Uls = res.columnSummaries.C1.caseTotals.find((c) => c.caseId === 'ULS1')!;
    expect(c1Sls.totalDownKN).toBeNull();
    expect(c1Uls.totalDownKN).toBeCloseTo(70.8, 6);
  });

  it('Negative Case 5 (Cyclic link & envelope downstream): rejects B1->S1 cycle and envelope input', () => {
    const model = clone(DEFAULT_PROJECT_BENCHMARK);
    const cyclic = validateTransferProposal(model, {
      transferId: 'B1->S1',
      sourceId: 'B1',
      sourceSupportOrSection: 'B1',
      targetId: 'S1',
      targetPosition: 'S1',
      localAxis: 'Z',
      tributaryFraction: 0.5,
      expectedUnit: 'kN/m',
      valueKind: 'characteristic_Gk_Qk',
      momentsStatus: 'not_provided',
      confirmedSourceRevision: 1,
    });
    expect(cyclic.some((e) => e.code === 'CYCLIC_LINK')).toBe(true);

    const envErr = validateTransferProposal(model, model.links[2], { isEnvelopeInput: true });
    expect(envErr.some((e) => e.code === 'ENVELOPE_DOWNSTREAM_FORBIDDEN')).toBe(true);
  });

  it('Negative Case 6 (Delete upstream): blocks deleting S1 or B1 while downstream links exist', () => {
    const check = canDeleteNode(DEFAULT_PROJECT_BENCHMARK, 'B1');
    expect(check.allowed).toBe(false);
    expect(check.error?.code).toBe('UPSTREAM_DELETE_BLOCKED');
    expect(check.dependentTargets).toEqual(['C1', 'C2']);
  });

  it('Negative Case 7 (Stale propagation & print blocking): editing S1 marks downstream stale and blocks print', () => {
    const model: ProjectModelState = clone(DEFAULT_PROJECT_BENCHMARK);
    model.slabs[0].gkTotalKPa = 6.0;
    model.slabs[0].revision += 1; // Unconfirmed edit!

    const res = evaluateProjectModel(model);
    expect(res.hasStaleDownstream).toBe(true);
    expect(res.staleNodeIds).toEqual(expect.arrayContaining(['B1', 'B2', 'C1', 'C2', 'C3', 'C4']));
    expect(res.printBlocked).toBe(true);

    // JSON round-trip preserves exact project state
    const parsed = parseProjectModelJson(JSON.parse(JSON.stringify({ project: model })));
    expect(parsed?.slabs[0].gkTotalKPa).toBe(6.0);
  });
});
