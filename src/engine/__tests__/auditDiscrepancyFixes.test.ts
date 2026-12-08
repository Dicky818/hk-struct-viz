import { describe, expect, it } from 'vitest';
import { analyzeBeam } from '../beamSolver';
import { analyzeColumn } from '../columnSolver';
import { analyzeSlab } from '../slabSolver';
import { findWorkedExampleById } from '../../data/workedExamples';
import { migrateAndValidateBeamInputs } from '../../utils/elementTransfer';
import type { BeamInputs, ColumnInputs } from '../../types/structural';
import type { SlabInputs } from '../../types/slab';

describe('v0.12.0 Audit Discrepancy Regression Suite (DISC-01 through DISC-05)', () => {
  it('DISC-01: column raw dcrExact > 1.0000 (e.g. 1.00005) strictly classifies as FAIL, never WARN', () => {
    const cl1 = findWorkedExampleById('CL1')!.payload.inputs as ColumnInputs;
    const base: ColumnInputs = {
      ...cl1,
      shape: 'rectangular',
      widthMm: 500,
      depthMm: 500,
      clearHeightM: 3.0,
      bracing: 'braced',
      endCondTopX: 1,
      endCondBotX: 1,
      endCondTopY: 1,
      endCondBotY: 1,
      fcu: 45,
      nx: 3,
      ny: 3,
      mainBarDia: 25,
    };
    let lo = 100;
    let hi = 600;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const r = analyzeColumn({
        ...base,
        loadCases: [
          {
            id: 'B',
            name: 'B',
            enabled: true,
            N_kN: 1500,
            MxTop_kNm: mid,
            MxBot_kNm: -mid / 2,
            MyTop_kNm: 0,
            MyBot_kNm: 0,
            Vx_kN: 10,
            Vy_kN: 0,
          },
        ],
        activeLoadCaseId: 'B',
      });
      if (r.governingCaseResult.dcrExact < 1.00005) lo = mid;
      else hi = mid;
    }
    const res = analyzeColumn({
      ...base,
      loadCases: [
        {
          id: 'B',
          name: 'B',
          enabled: true,
          N_kN: 1500,
          MxTop_kNm: (lo + hi) / 2,
          MxBot_kNm: -(lo + hi) / 4,
          MyTop_kNm: 0,
          MyBot_kNm: 0,
          Vx_kN: 10,
          Vy_kN: 0,
        },
      ],
      activeLoadCaseId: 'B',
    });
    expect(res.governingCaseResult.dcrExact).toBeGreaterThan(1.0);
    expect(res.governingCaseResult.dcrExact).toBeLessThan(1.0001);
    expect(res.governingCaseResult.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('DISC-02: slab raw utilRatio > 1.0000 (e.g. 1.0005) strictly classifies as FAIL, never WARN', () => {
    const sl1 = findWorkedExampleById('SL1')!.payload.inputs as SlabInputs;
    let lo = 1.0;
    let hi = 25.0;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const rs = analyzeSlab({ ...sl1, qkImposedKPa: mid });
      if (rs.governingStrip.utilRatio < 1.0005) lo = mid;
      else hi = mid;
    }
    const res = analyzeSlab({ ...sl1, qkImposedKPa: (lo + hi) / 2 });
    expect(res.governingStrip.utilRatio).toBeGreaterThan(1.0);
    expect(res.governingStrip.utilRatio).toBeLessThan(1.001);
    expect(res.governingStrip.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('DISC-03: column with all load cases disabled blocks PASS verdict explicitly', () => {
    const cl1 = findWorkedExampleById('CL1')!.payload.inputs as ColumnInputs;
    const res = analyzeColumn({
      ...cl1,
      loadCases: cl1.loadCases.map((lc) => ({ ...lc, enabled: false })),
    });
    expect(res.noEnabledCases).toBe(true);
    expect(res.overallStatus).toBe('FAIL');
    expect(res.warningsEn.some((w) => /All load cases are disabled/i.test(w))).toBe(true);
  });

  it('DISC-04: column shear-FAIL case governs overall report even when another case has higher flexure DCR', () => {
    const cl1 = findWorkedExampleById('CL1')!.payload.inputs as ColumnInputs;
    const res = analyzeColumn({
      ...cl1,
      widthMm: 500,
      depthMm: 500,
      clearHeightM: 3.0,
      loadCases: [
        {
          id: 'LC-FLEX',
          name: 'Higher Flexure PASS',
          enabled: true,
          N_kN: 1500,
          MxTop_kNm: 260,
          MxBot_kNm: -130,
          MyTop_kNm: 0,
          MyBot_kNm: 0,
          Vx_kN: 20,
          Vy_kN: 0,
        },
        {
          id: 'LC-SHEAR',
          name: 'Lower Flexure SHEAR FAIL',
          enabled: true,
          N_kN: 1500,
          MxTop_kNm: 50,
          MxBot_kNm: -25,
          MyTop_kNm: 0,
          MyBot_kNm: 0,
          Vx_kN: 1800,
          Vy_kN: 0,
        },
      ],
      activeLoadCaseId: 'LC-FLEX',
    });
    expect(res.overallStatus).toBe('FAIL');
    expect(res.governingCaseResult.caseId).toBe('LC-SHEAR');
    expect(res.governingFlexureCaseResult?.caseId).toBe('LC-FLEX');
    expect(res.governingShearCaseResult?.caseId).toBe('LC-SHEAR');
  });

  it('DISC-05: beam rejects legacy BeamLoadCase missing extraPoint_kN directly, while migrator upgrades explicitly', () => {
    const bm1 = findWorkedExampleById('BM1')!.payload.inputs as BeamInputs;
    const legacyCase = { ...bm1.loadCases![0] } as Record<string, unknown>;
    delete legacyCase.extraPoint_kN;
    expect(() =>
      analyzeBeam({
        ...bm1,
        loadCases: [legacyCase as never],
      })
    ).toThrow(/extraPoint_kN/);

    const migrated = migrateAndValidateBeamInputs({
      ...bm1,
      includeSelfWeight: false,
      gkExtra: 10,
      qk: 0,
      loadCases: [{ ...legacyCase, gammaG: 1.0, gammaQ: 0.0 }],
    });
    expect(migrated).not.toBeNull();
    const res = analyzeBeam(migrated!);
    expect(Number.isFinite(res.loadCaseResults[0].ulsTrace!.spans[0].reactionLeft_kN)).toBe(true);
  });
});
