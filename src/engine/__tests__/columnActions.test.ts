import { describe, expect, it } from 'vitest';
import { analyzeColumn } from '../columnSolver';
import { snapshotColumnActions } from '../columnActions';
import { makeColumnActionsExample } from '../../data/columnActionsExample';

const real = (data = makeColumnActionsExample(), index = 0) => snapshotColumnActions(data.loadCases[index]).find(a => a.origin === 'engineer-section-input')!;

describe('Column coincident signed demand provenance (no new capacity claim)', () => {
  it('validates independent resultant arithmetic and both distinct cases in the fixture', () => {
    const data = makeColumnActionsExample();
    expect([data.widthMm, data.depthMm]).toEqual([400, 600]);
    // Independent force/eccentricity reference, not calculated by the subject helper.
    expect([600 + 400, 600 * -0.12 + 400 * 0.04, 600 * 0.05 + 400 * 0.08]).toEqual([1000, -56, 62]);
    expect(real(data)).toMatchObject({ caseId: 'LC-A', sectionId: 'S1', N_kN: 1000, Mx_kNm: -56, My_kNm: 62, state: 'VERIFIED' });
    expect(real(data, 1)).toMatchObject({ caseId: 'LC-B', sectionId: 'S2', N_kN: 1600, Mx_kNm: 110, My_kNm: -75, state: 'VERIFIED' });
    expect(real(data).sectionLabel).toContain('not site certified');
    const result = analyzeColumn(data);
    expect(result.caseResults[0].Mdx_kNm).toBe(-90);
    expect(result.caseResults[0].Mdy_kNm).toBe(95);
    expect(result.caseResults[0].actionSets).toEqual(snapshotColumnActions(data.loadCases[0]));
    expect(result.caseResults[1].actionSets).toEqual(snapshotColumnActions(data.loadCases[1]));
  });

  it('mirrors only the signed real My and leaves the numerical envelope untouched', () => {
    const data = makeColumnActionsExample();
    const baseline = analyzeColumn(data);
    data.loadCases[0].sameSectionShear!.My_kNm = -62;
    const mirrored = analyzeColumn(data);
    expect(real(data)).toMatchObject({ N_kN: 1000, Mx_kNm: -56, My_kNm: -62 });
    expect(mirrored.activeCaseResult.Mdx_kNm).toBe(baseline.activeCaseResult.Mdx_kNm);
    expect(mirrored.activeCaseResult.Mdy_kNm).toBe(baseline.activeCaseResult.Mdy_kNm);
    expect(mirrored.activeCaseResult.dcrExact).toBe(baseline.activeCaseResult.dcrExact);
    expect(mirrored.activeCaseResult.shear).toEqual(baseline.activeCaseResult.shear);
    expect(real(data, 1).My_kNm).toBe(-75);
  });

  it('separates complete attested triple from incomplete five-action shear input', () => {
    const data = makeColumnActionsExample();
    data.loadCases[0].sameSectionShear!.Vx_kN = null;
    data.loadCases[0].sameSectionShear!.Vy_kN = undefined;
    const r = analyzeColumn(data);
    expect(real(data).state).toBe('VERIFIED');
    expect(r.activeCaseResult.sameSectionShear?.status).toBe('FAIL');
    expect(r.activeCaseResult.sameSectionShear?.check).toBeUndefined();
    expect(r.steps.find(s => s.stepId === 'col.exact.biaxial')?.noteEn).toContain('flexural capacity is NOT CHECKED');
  });

  it('distinguishes blank/nonfinite from explicit zero, missing identity, verification and disablement', () => {
    for (const missing of [null, undefined, NaN, Infinity]) {
      const data = makeColumnActionsExample();
      data.loadCases[0].sameSectionShear!.Mx_kNm = missing;
      expect(real(data)).toMatchObject({ state: 'INCOMPLETE', Mx_kNm: null, missing: ['Mx'] });
    }
    const data = makeColumnActionsExample();
    data.loadCases[0].sameSectionShear!.Mx_kNm = 0;
    expect(real(data)).toMatchObject({ state: 'VERIFIED', Mx_kNm: 0, missing: [] });
    data.loadCases[0].sameSectionShear!.sectionId = '';
    expect(real(data).state).toBe('INCOMPLETE');
    data.loadCases[0].sameSectionShear!.sectionId = 'S1';
    data.loadCases[0].sameSectionShear!.verified = false;
    expect(real(data).state).toBe('UNVERIFIED');
    data.loadCases[0].sameSectionShear!.enabled = false;
    expect(real(data).state).toBe('DISABLED');
    data.loadCases[0].enabled = false;
    expect(snapshotColumnActions(data.loadCases[0]).every(a => a.state === 'DISABLED')).toBe(true);
  });

  it('provides modelled paired end tuples without fabricating optional same-section evidence', () => {
    const data = makeColumnActionsExample();
    delete data.loadCases[0].sameSectionShear;
    expect(snapshotColumnActions(data.loadCases[0])).toMatchObject([
      { caseId: 'LC-A', sectionId: 'TOP', state: 'MODELLED', N_kN: 1000, Mx_kNm: -90, My_kNm: 18 },
      { caseId: 'LC-A', sectionId: 'BOTTOM', state: 'MODELLED', N_kN: 1000, Mx_kNm: 12, My_kNm: 95 },
    ]);
  });

  it('round-trips identity and values; selection keeps each case intact and governing is an enabled whole case', () => {
    const data = JSON.parse(JSON.stringify(makeColumnActionsExample()));
    expect(real(data).sectionId).toBe('S1');
    expect(real(data, 1).sectionId).toBe('S2');
    const first = analyzeColumn(data);
    data.activeLoadCaseId = 'LC-B';
    const selected = analyzeColumn(data);
    expect(selected.activeCaseResult.caseId).toBe('LC-B');
    expect(selected.activeCaseResult.actionSets).toEqual(first.caseResults[1].actionSets);
    expect(selected.governingCaseResult.caseId).toBe(first.governingCaseResult.caseId);
    data.loadCases[1].enabled = false;
    expect(analyzeColumn(data).governingCaseResult.caseId).toBe('LC-A');
  });
});
