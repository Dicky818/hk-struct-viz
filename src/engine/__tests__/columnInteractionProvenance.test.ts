import { describe, expect, it } from 'vitest';
import { analyzeColumn, HK_COLUMN_PRESETS } from '../columnSolver';
import { barAreaMm2 } from '../hkcpMaterials';
import type { ColumnInputs } from '../../types/structural';

function rectangularAt(N_kN: number): ColumnInputs {
  return {
    ...HK_COLUMN_PRESETS.residential_rect.inputs,
    widthMm: 400, depthMm: 400, coverMm: 40, linkDia: 10,
    fcu: 40, nx: 2, ny: 2, mainBarDia: 25, useEnlargedCorners: false,
    clearHeightM: 2,
    activeLoadCaseId: 'MODEL',
    loadCases: [{ id: 'MODEL', name: 'MODEL', enabled: true, N_kN,
      MxTop_kNm: 100, MxBot_kNm: 100, MyTop_kNm: 0, MyBot_kNm: 0,
      Vx_kN: 0, Vy_kN: 0 }],
  };
}

describe('Column interaction model provenance and implementation', () => {
  it('identifies numerical equilibrium separately from official section assumptions and simplified equations', () => {
    const result = analyzeColumn(rectangularAt(1200));
    const model = result.steps.find(s => s.stepId === 'col.exact.biaxial')!;
    expect(model.formulaKind).toBe('numerical');
    expect(model.sourcePages).toEqual([83, 45, 46, 21]);
    expect(model.copSource.equationNo).toBeUndefined();
    expect(model.copSource.clause).toContain('6.1.2.4(a)(i)–(iv)');
    expect(model.noteEn).toContain('not a code equation on p.83');
    expect(model.noteEn).toContain('not Fig. 3.8 nonlinear fibre integration');
    expect(model.formulaLatex).toContain('f_{si}-f_{cd}I_i');
    const simplified = result.steps.find(s => s.stepId === 'col.code.biaxial')!;
    expect(simplified.formulaKind).toBeUndefined();
    expect(simplified.sourcePages).toEqual([83, 84]);
    expect(simplified.copSource.equationNo).toBe('Eq. 6.57');
  });

  it('matches an independently evaluated rectangular-block resistance state within 0.5%', () => {
    // Independent closed-form state x=200 mm; both top/bottom bars yield.
    const fcd = 0.67 * 40 / 1.5;
    const fyd = 500 / 1.15;
    const twoBars = 2 * barAreaMm2(25);
    const concreteN = fcd * 400 * 180 / 1000;
    const targetN = concreteN - fcd * twoBars / 1000;
    const targetM = concreteN * 0.110 + (2 * fyd - fcd) * twoBars * 137.5 / 1e6;
    const result = analyzeColumn(rectangularAt(targetN));
    const capacity = result.activeCaseResult;
    expect(Math.abs(capacity.MresCapAtN_kNm - targetM) / targetM).toBeLessThan(0.005);
    expect(Math.abs(capacity.neutralAxisDepthMm - 200)).toBeLessThan(0.001);
    // Reconstruct N from the actual returned neutral axis and steel strains.
    const x = capacity.neutralAxisDepthMm;
    const s = Math.min(0.9 * x, 400);
    const reconstructedN = fcd * 400 * s + result.bars.reduce((sum, bar, i) => {
      const fs = Math.max(-fyd, Math.min(fyd, 200000 * capacity.barStrains[i]));
      return sum + (fs - (200 - bar.y <= s + 1e-6 ? fcd : 0)) * bar.area;
    }, 0);
    expect(Math.abs(reconstructedN / 1000 - targetN)).toBeLessThan(0.001);
  });

  it('returns evaluated converged states on sampled constant-N surface rings', () => {
    const result = analyzeColumn(rectangularAt(1200));
    const rings = result.surface3D.rings;
    const nLo = rings[0][0].N;
    const nHi = rings[rings.length - 1][0].N;
    for (let i = 1; i < rings.length - 1; i++) {
      const targetN = nLo + i / (rings.length - 1) * (nHi - nLo);
      for (const point of rings[i]) expect(Math.abs(point.N - targetN)).toBeLessThan(0.0011);
    }
  });

  it('does not copy one circular meridian or claim a rectangular code option for discrete circular bars', () => {
    const result = analyzeColumn({
      ...HK_COLUMN_PRESETS.circular_pier.inputs, circBarCount: 6,
      activeLoadCaseId: 'CIRCLE',
      loadCases: [{ id: 'CIRCLE', name: 'CIRCLE', enabled: true, N_kN: 500,
        MxTop_kNm: 100, MxBot_kNm: 100, MyTop_kNm: 75, MyBot_kNm: 75,
        Vx_kN: 0, Vy_kN: 0 }],
    });
    const differs = result.curveNMy.some((point, i) => Math.abs(point.My_kNm - result.curveNMx[i].Mx_kNm) > 0.01);
    expect(differs).toBe(true);
    expect(result.activeCaseResult.dcrSimplified).toBe(result.activeCaseResult.dcrExact);
    const check = result.steps.find(s => s.stepId === 'col.code.biaxial')!;
    expect(check.formulaKind).toBe('numerical');
    expect(check.copSource.equationNo).toBeUndefined();
    expect(check.noteEn).toContain('not an independent BD simplified method');
  });
});
