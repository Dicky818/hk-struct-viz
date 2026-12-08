import { describe, expect, it } from 'vitest';
import { analyzeColumn, checkColumnShear, generateColumnBars, HK_COLUMN_PRESETS } from '../columnSolver';
import type { ColumnInputs, ColumnSameSectionShearInput } from '../../types/structural';
import { useColumnStore } from '../../store/useColumnStore';

const base: ColumnInputs = {
  ...HK_COLUMN_PRESETS.residential_rect.inputs,
  shape: 'rectangular', widthMm: 400, depthMm: 600, fcu: 40,
  coverMm: 40, linkDia: 10, mainBarDia: 25, nx: 3, ny: 4,
  useEnlargedCorners: false, ductilityMode: false,
  linkSpacingCritMm: 100, linkSpacingGenMm: 100,
  loadCases: [{ id: 'SS', name: 'Verified section', enabled: true, N_kN: 400,
    MxTop_kNm: -300, MxBot_kNm: 0, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 0, Vy_kN: 50 }],
  activeLoadCaseId: 'SS',
};
const verified: ColumnSameSectionShearInput = {
  enabled: true, verified: true, N_kN: 400, Mx_kNm: -300, My_kNm: 0, Vx_kN: 0, Vy_kN: -200,
};
function inputs(ss?: ColumnSameSectionShearInput): ColumnInputs {
  return { ...base, loadCases: [{ ...base.loadCases[0], ...(ss ? { sameSectionShear: ss } : {}) }] };
}

describe('Optional rectangular column same-section shear integration', () => {
  it('defaults off for old JSON and disabled data, without altering envelope results', () => {
    const old = analyzeColumn(JSON.parse(JSON.stringify(inputs())));
    const off = analyzeColumn(inputs({ ...verified, enabled: false }));
    expect(old.activeCaseResult.sameSectionShear).toBeUndefined();
    expect(off.activeCaseResult.sameSectionShear).toBeUndefined();
    expect(off.activeCaseResult.shear).toEqual(old.activeCaseResult.shear);
    expect(off.steps).toEqual(old.steps);
  });

  it('reuses the existing checker with genuine signed same-section inputs and independent N', () => {
    const r = analyzeColumn(inputs(verified));
    const ss = r.activeCaseResult.sameSectionShear!;
    const Asc = generateColumnBars(base).reduce((sum, bar) => sum + bar.area, 0);
    const direct = checkColumnShear(base, 400, -300, 0, 0, -200, 240000, Asc, 500,
      { Mx_kNm: -300, My_kNm: 0, sameSection: true });
    expect(ss.check).toEqual(direct);
    // Independent official Eq.6.22 reference, printed p51, signed inputs use magnitudes.
    expect(direct.rectangularPlanes![0].vcEnhanced_MPa).toBeCloseTo(
      direct.rectangularPlanes![0].vc_MPa + 0.6 * 400000 / 240000 * (200 * 600 / 300000), 10);
    expect(r.activeCaseResult.shear).toEqual(analyzeColumn(inputs()).activeCaseResult.shear);
    expect(ss.steps).toHaveLength(2);
    expect(ss.steps[0].substitutionLatex).toContain('M_x=-300');
    expect(ss.steps[0].substitutionLatex).toContain('V_Y=-200');
    expect(ss.steps[0].noteEn).toContain('Dimensions/spacing: mm');
    expect(ss.steps[0].sourcePages).toEqual([48, 49, 51, 84]);
    expect(ss.steps[0].copSource.equationNo).toContain('6.22');
    expect(ss.steps[0].noteEn).toContain('verified same-section moment');
  });

  it('requires all five finite values and explicit verification; blanks are not zero', () => {
    const invalid = [
      { enabled: true }, { ...verified, verified: false }, { ...verified, N_kN: undefined },
      ...(['N_kN', 'Mx_kNm', 'My_kNm', 'Vx_kN', 'Vy_kN'] as const).flatMap(key =>
        [null, undefined, Number.NaN, Infinity].map(value => ({ ...verified, [key]: value }))),
    ];
    for (const data of invalid) {
      const r = analyzeColumn(inputs(data));
      expect(r.activeCaseResult.sameSectionShear?.status).toBe('FAIL');
      expect(r.activeCaseResult.sameSectionShear?.check).toBeUndefined();
      expect(r.activeCaseResult.sameSectionShear?.validationError).toBeTruthy();
      expect(r.activeCaseResult.status).toBe('FAIL');
      expect(r.overallStatus).toBe('FAIL');
    }
  });

  it('accepts explicit zero actions and reuse case N only when explicitly selected', () => {
    const zeros = { ...verified, N_kN: 0, Mx_kNm: 0, My_kNm: 0, Vx_kN: 0, Vy_kN: 0 };
    expect(analyzeColumn(inputs(zeros)).activeCaseResult.sameSectionShear?.status).toBe('PASS');
    const reuse = analyzeColumn(inputs({ ...verified, N_kN: null, reuseCaseN: true }));
    expect(reuse.activeCaseResult.sameSectionShear?.check).toEqual(analyzeColumn(inputs(verified)).activeCaseResult.sameSectionShear?.check);
    expect(reuse.activeCaseResult.sameSectionShear?.steps[0].noteEn).toContain('case N explicitly reused');
  });

  it('cannot hide an envelope failure even when the additional check passes', () => {
    const data = inputs({ ...verified, N_kN: 0, Vx_kN: 0, Vy_kN: 0 });
    data.loadCases[0].Vy_kN = 2000;
    const r = analyzeColumn(data);
    expect(r.activeCaseResult.sameSectionShear?.status).toBe('PASS');
    expect(r.activeCaseResult.shear.status).toBe('FAIL');
    expect(r.activeCaseResult.status).toBe('FAIL');
    expect(r.overallStatus).toBe('FAIL');
  });

  it('propagates additional failure from a non-active enabled case and includes its cards', () => {
    const data = inputs();
    data.loadCases.push({ ...base.loadCases[0], id: 'OTHER', name: 'Other',
      sameSectionShear: { ...verified, Vy_kN: 2000 } });
    const r = analyzeColumn(data);
    expect(r.caseResults[0].sameSectionShear).toBeUndefined();
    expect(r.caseResults[1].sameSectionShear?.status).toBe('FAIL');
    expect(r.overallStatus).toBe('FAIL');
    expect(r.steps.filter(step => step.stepId.startsWith('col.shear.same-section.OTHER.'))).toHaveLength(2);
    expect(r.warningsEn.some(w => w.includes('Other') && w.includes('same-section shear: FAIL'))).toBe(true);
    data.loadCases[1].enabled = false;
    expect(analyzeColumn(data).overallStatus).toBe(analyzeColumn(inputs()).overallStatus);
  });

  it('round-trips optional data through JSON/store/share, invalidates reused-N verification, and starts new cases off', () => {
    const data = inputs({ ...verified, reuseCaseN: true, N_kN: null });
    useColumnStore.getState().setInputs(JSON.parse(JSON.stringify(data)));
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', { configurable: true, value: {
      location: { origin: 'https://example.test', pathname: '/' }, localStorage: { setItem() {} },
    } });
    try {
      const url = useColumnStore.getState().encodeShareUrl();
      const decoded = JSON.parse(decodeURIComponent(atob(url.split('#state=')[1])));
      expect(decoded.inputs.loadCases[0].sameSectionShear).toEqual(data.loadCases[0].sameSectionShear);
      expect(analyzeColumn(decoded.inputs).activeCaseResult.sameSectionShear?.status).not.toBe('FAIL');
      useColumnStore.getState().updateLoadCase('SS', 'N_kN', 401);
      expect(useColumnStore.getState().inputs.loadCases[0].sameSectionShear?.verified).toBe(false);
      useColumnStore.getState().addLoadCase();
      expect(useColumnStore.getState().inputs.loadCases.at(-1)?.sameSectionShear).toBeUndefined();
    } finally {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
      useColumnStore.getState().applyPreset('residential_rect');
    }
  });

  it('uses the circular-specific branch and rejects incomplete optional circular inputs', () => {
    const data = { ...HK_COLUMN_PRESETS.circular_pier.inputs };
    data.loadCases = data.loadCases.map(lc => ({ ...lc, sameSectionShear: { enabled: true } }));
    const r = analyzeColumn(data);
    expect(r.caseResults.every(cr => cr.sameSectionShear?.status === 'FAIL')).toBe(true);
    expect(r.caseResults.every(cr => cr.sameSectionShear?.check === undefined)).toBe(true);
    expect(r.overallStatus).toBe('FAIL');
  });
});
