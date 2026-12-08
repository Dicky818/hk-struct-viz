import { describe, expect, it } from 'vitest';
import { analyzeColumn, checkColumnShear, generateColumnBars, HK_COLUMN_PRESETS } from '../columnSolver';
import type { ColumnInputs } from '../../types/structural';

// References verified directly against /tmp/CoP_SUC2013e.pdf printed pp.48,
// 49, 51 and 84. Feb 2022 / Jun 2023 / Apr 2024 amendments do not change
// Eq.6.22 or the rectangular compression exemption. Table63 references
// below are independent of the shared material helper (which has different
// legacy strength/size caps). Reference C40/C80 vc values verified in Python.
const base: ColumnInputs = {
  ...HK_COLUMN_PRESETS.residential_rect.inputs,
  shape: 'rectangular', widthMm: 400, depthMm: 600,
  coverMm: 40, linkDia: 10, mainBarDia: 25,
  nx: 3, ny: 4, useEnlargedCorners: false, fcu: 40,
  linkSteelGrade: '500B', linkSpacingCritMm: 100, linkSpacingGenMm: 100,
};
function run(N = 0, Mx = 300, My = 0, Vx = 0, Vy = 200, overrides: Partial<ColumnInputs> = {}, sameSection?: boolean) {
  const inputs = { ...base, ...overrides };
  const Asc = generateColumnBars(inputs).reduce((sum, bar) => sum + bar.area, 0);
  return checkColumnShear(inputs, N, Mx, My, Vx, Vy,
    inputs.widthMm * inputs.depthMm, Asc, 500,
    sameSection === undefined ? undefined : { Mx_kNm: Mx, My_kNm: My, sameSection });
}
const y = (r: ReturnType<typeof run>) => r.rectangularPlanes![0];
const x = (r: ReturnType<typeof run>) => r.rectangularPlanes![1];

describe('Rectangular column shear — official Eq.6.22 signed axial correction', () => {
  it('uses actual extreme-face tension steel, gamma_m=1.25 and the linked size floor 1', () => {
    const r = y(run());
    expect(r.d_eff_mm).toBe(537.5);
    expect(r.vc_MPa).toBeCloseTo(0.651590339779056, 10);
    expect(r.vcEnhanced_MPa).toBe(r.vc_MPa);
    expect(r.v_MPa).toBeCloseTo(200000 / (400 * 537.5), 10);
  });

  it('applies positive compression correction only from genuine available same-section moments', () => {
    const r = y(run(400, -300, 0, 0, -200));
    expect(r.exemptRectCheck).toBe(false); // 750mm > 0.6h=360mm
    const ratio = 200 * 600 / (300 * 1000);
    expect(r.vcEnhanced_MPa).toBeCloseTo(r.vc_MPa + 0.6 * 400000 / 240000 * ratio, 10);
  });

  it('applies negative tension correction and never grants the compression exemption', () => {
    const r = y(run(-200));
    expect(r.exemptRectCheck).toBe(false);
    expect(r.vcEnhanced_MPa).toBeCloseTo(r.vc_MPa - 0.6 * 200000 / 240000 * 0.4, 10);
  });

  it('caps Vh/M at 1 and floors negative concrete resistance at zero', () => {
    const r = y(run(-1000, 10));
    expect(r.vcEnhanced_MPa).toBe(0);
    expect(r.AsvReq_mm2).toBeCloseTo(400 * 100 * r.v_MPa / (0.87 * 500), 10);
  });

  it('does not clip Eq.6.22 at vmax; checks vmax as an independent demand limit', () => {
    const r = y(run(100000, 40000, 0, 0, 10000));
    expect(r.exemptRectCheck).toBe(false);
    expect(r.vcEnhanced_MPa).toBeGreaterThan(r.v_max_MPa);
    expect(r.status).toBe('FAIL');
  });

  it('permits the compression exemption exactly at M/N=0.6h', () => {
    const r = y(run(1000, 360));
    expect(r.exemptRectCheck).toBe(true);
    expect(r.AsvReq_mm2).toBe(0);
    expect(r.vcEnhanced_MPa).toBe(r.vc_MPa); // no claimed enhancement needed
    expect(y(run(1000, 360.001)).exemptRectCheck).toBe(false);
  });

  it('never exempts a section above the HK shear ceiling', () => {
    const r = y(run(1000, 1, 0, 0, 1600, { fcu: 80 }));
    expect(r.v_max_MPa).toBe(7);
    expect(r.exemptRectCheck).toBe(false);
    expect(r.status).toBe('FAIL');
  });

  it('uses conservative adverse tension bound when M=0, with a visible applicability warning', () => {
    const r = run(-50, 0, 0, 0, 20);
    expect(y(r).vcEnhanced_MPa).toBeCloseTo(y(r).vc_MPa - 0.6 * 50000 / 240000, 10);
    expect(y(r).status).toBe('WARN');
    expect(r.rectangularTrace![0].noteEn).toContain('ratio unavailable');
  });

  it('does not invent a moment or compression credit for zero supplied M', () => {
    const r = run(500, 0, 0, 0, 20);
    expect(y(r).exemptRectCheck).toBe(true);
    expect(y(r).vcEnhanced_MPa).toBe(y(r).vc_MPa);
    expect(r.rectangularTrace![0].substitutionLatex).toContain('M_x=0');
  });

  it('requires same-section justification for beneficial compression with end/shear envelopes', () => {
    const r = run(400, 300, 0, 0, 50, {}, false);
    expect(y(r).vcEnhanced_MPa).toBe(y(r).vc_MPa);
    expect(y(r).status).toBe('WARN');
    expect(r.rectangularTrace![0].copSource.applicabilityGuard).toContain('Same-section');
    const tension = y(run(-50, 300, 0, 0, 20, {}, false));
    expect(tension.vcEnhanced_MPa).toBeCloseTo(tension.vc_MPa - 0.6 * 50000 / 240000, 10);
  });

  it('uses zero axial correction when shear is zero, without an artificial missing-M warning', () => {
    const r = y(run(-50, 0, 0, 0, 0));
    expect(r.vcEnhanced_MPa).toBe(r.vc_MPa);
    expect(r.status).toBe('PASS');
  });

  it('checks both planes and cannot inherit exemption from the larger-v plane', () => {
    const r = run(1000, 50, 500, 200, 300);
    expect(y(r).v_MPa).toBeGreaterThan(x(r).v_MPa);
    expect(y(r).exemptRectCheck).toBe(true);
    expect(x(r).exemptRectCheck).toBe(false);
    expect(r.exemptRectCheck).toBe(false);
    expect(r.AsvReq_mm2).toBe(x(r).AsvReq_mm2);
  });

  it('implements Table6.3 C80 strength cap and Table6.2 high-strength vr cap', () => {
    const c80 = y(run(0, 300, 0, 0, 50, { fcu: 80 }));
    const c100 = y(run(0, 300, 0, 0, 50, { fcu: 100 }));
    expect(c80.vc_MPa).toBeCloseTo(0.8209523849957854, 10);
    expect(c100.vc_MPa).toBe(c80.vc_MPa);
    expect(c80.AsvReq_mm2).toBeCloseTo(0.6349604207872798 * 400 * 100 / 435, 10);
    expect(c100.AsvReq_mm2).toBe(c80.AsvReq_mm2);
  });

  it('does not reduce the printed C25 table value for C20', () => {
    // The current UI grade union starts at C25; exercise the official C20 table rule directly.
    expect(y(run(0, 300, 0, 0, 50, { fcu: 20 as ColumnInputs['fcu'] })).vc_MPa).toBeCloseTo(0.557101904054541, 10);
  });

  it('uses the 0.67 depth-factor floor when supplied links do not satisfy Table6.2 minimum', () => {
    const r = y(run(0, 300, 0, 0, 50, { linkDia: 6, linkSpacingCritMm: 400, linkSpacingGenMm: 400 }));
    const d = 600 - 40 - 6 - 12.5;
    const As = 3 * Math.PI * 25 ** 2 / 4;
    const expected = 0.79 / 1.25 * Math.cbrt(100 * As / (400 * d))
      * Math.max(0.67, (400 / d) ** 0.25) * Math.cbrt(40 / 25);
    expect(r.vc_MPa).toBeCloseTo(expected, 10);
    expect(r.status).toBe('FAIL');
  });

  it('checks the less dense link zone and 0.75d spacing, not just the critical-zone links', () => {
    const r = y(run(0, 300, 0, 0, 20, { linkSpacingCritMm: 50, linkSpacingGenMm: 450 }));
    expect(r.status).toBe('FAIL');
    expect(r.svReq_mm).toBeLessThanOrEqual(0.75 * r.d_eff_mm);
  });

  it('rejects non-finite signed inputs and invalid effective depth rather than granting PASS', () => {
    expect(run(Number.NaN).status).toBe('FAIL');
    expect(run(0, Number.NaN).status).toBe('FAIL');
    expect(run(0, 300, 0, 0, Number.NaN).status).toBe('FAIL');
    expect(run(0, 300, 0, 0, 50, { coverMm: 700 }).status).toBe('FAIL');
  });

  it('retains signed substitutions, actual equation, clipping condition, and printed-page sources', () => {
    const r = run(-200, -300, 0, 0, -200);
    const trace = r.rectangularTrace![0];
    expect(trace.substitutionLatex).toContain('N=-200');
    expect(trace.substitutionLatex).toContain('V_Y=-200');
    expect(trace.substitutionLatex).toContain('M_x=-300');
    expect(trace.formulaLatex).toContain('\\min(1,');
    expect(trace.formulaLatex).toContain('\\max(0,v_c\'');
    expect(trace.copSource.equationNo).toContain('6.22');
    expect((trace as typeof trace & { sourcePages: number[] }).sourcePages).toEqual([48, 49, 51, 84]);
    expect(trace.noteEn).toContain('Eq. 6.23 is conditional');
  });

  it('integrates both-plane provenance into analysis without claiming fabricated compression moments', () => {
    const inputs: ColumnInputs = { ...base, loadCases: [{
      id: 'SHEAR', name: 'Shear regression', enabled: true, N_kN: 400,
      MxTop_kNm: -300, MxBot_kNm: 0, MyTop_kNm: 0, MyBot_kNm: 0,
      Vx_kN: 0, Vy_kN: -50,
    }], activeLoadCaseId: 'SHEAR' };
    const result = analyzeColumn(inputs);
    const summary = result.steps.find(step => step.stepId === 'col.shear')!;
    expect(summary.titleEn).not.toContain('Enhancement');
    expect(summary.copSource.equationNo).toContain('6.22');
    expect(summary.substitutionLatex).toContain('M_x=-300');
    expect(result.steps.filter(step => step.stepId.startsWith('col.shear.rect.'))).toHaveLength(2);
    expect(result.activeCaseResult.shear.status).toBe('WARN');
  });
});
