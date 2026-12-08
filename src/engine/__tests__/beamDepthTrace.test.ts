import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { analyzeBeam, HK_BEAM_PRESETS } from '../beamSolver';
import { createBeamDepthTrace, resolveBeamDepthGeometry } from '../beamDepthTrace';
import type { BeamInputs } from '../../types/structural';

const baseline = HK_BEAM_PRESETS.residential.inputs;
const traceOf = (inputs: BeamInputs) => {
  const result = analyzeBeam(inputs);
  const step = result.steps.find(s => s.stepId === 'beam.geometry.depth')!;
  expect(step).toBeDefined();
  return { result, step };
};

describe('Beam effective-depth geometry trace', () => {
  it('traces every baseline input and the single-layer centroid independently', () => {
    // Independently calculated in Python: 600 - (30 + 10 + 25/2) = 547.5; d′ = 30 + 10 + 16/2 = 48.
    const { result, step } = traceOf(baseline);
    expect(result.d_mm).toBe(547.5);
    expect(result.d_prime_mm).toBe(48);
    expect(step.status).toBe('INFO');
    expect(step.formulaKind).toBe('geometry-load');
    expect(step.sourcePages).toEqual([4, 28]);
    expect(step.copSource.equationNo).toBeUndefined();
    expect(step.copSource.clause).toContain('Cl. 1.5');
    for (const value of ['h=600', 'c=30', '\\phi_{link}=10', '\\phi_t=25', '\\phi_t/2=12.5', '=52.5', '=547.5', '\\phi_c=16', '\\phi_c/2=8', '=48']) {
      expect(step.substitutionLatex).toContain(value);
    }
    expect(step.noteEn).toContain('OUTSIDE');
    expect(step.noteEn).toContain('Single-layer');
    expect(step.noteEn).toContain('multilayer');
    expect(step.noteEn).toContain('NOT a numbered code equation');
    expect(step.noteEn).toContain('100 mm floor is NOT a code requirement');
    expect(step.note).toContain('單層');
    expect(step.note).toContain('外緣');
  });

  it('matches parent demo depth 692.5 mm and compression depth 53 mm', () => {
    const { result, step } = traceOf({ ...baseline, depthMm: 750, coverMm: 35, linkDia: 10, mainBarDia: 25, compBarDia: 16 });
    expect(result.d_mm).toBe(692.5);
    expect(result.d_prime_mm).toBe(53);
    expect(step.substitutionLatex).toContain('=57.5');
    expect(step.substitutionLatex).toContain('=692.5');
    expect(step.value).toBe("d = 692.5 / d' = 53");
  });

  it('uses main diameter for BOTH signs, not the compression/hanger diameter', () => {
    const inputs: BeamInputs = { ...baseline, sectionType: 'rectangular', leftSupport: 'fixed', rightSupport: 'fixed', loadCases: undefined, mainBarDia: 32, compBarDia: 16 };
    const { result, step } = traceOf(inputs);
    expect(result.maxSagging_kNm).toBeGreaterThan(0);
    expect(result.maxHogging_kNm).toBeLessThan(0);
    // Geometric d = 600 - 30 - 10 - 32/2 = 544 mm in each design zone.
    expect(result.d_mm).toBe(544);
    expect(result.d_prime_mm).toBe(48);
    for (const flexure of [result.saggingFlexure, result.hoggingFlexure]) {
      const inferredD = Math.sqrt(flexure.M_kNm * 1e6 / (inputs.widthMm * inputs.fcu * flexure.K));
      expect(inferredD).toBeCloseTo(544, 10);
      expect(flexure.mainBarLabel).toMatch(/T32$/);
      expect(flexure.compBarLabel).toMatch(/T16$/);
    }
    expect(step.noteEn).toContain('Diameters are not swapped');
    expect(step.noteEn).toContain('hogging (-M) has bottom compression / top tension');
    const changedComp = analyzeBeam({ ...inputs, compBarDia: 25 });
    expect(changedComp.d_mm).toBe(result.d_mm);
    expect(changedComp.d_prime_mm).toBe(52.5);
    expect(changedComp.hoggingFlexure.K).toBe(result.hoggingFlexure.K);
  });

  it('traces identical role geometry for a purely hogging cantilever', () => {
    const { result, step } = traceOf({ ...baseline, supportType: 'cantilever', leftSupport: 'fixed', rightSupport: 'free' });
    expect(result.maxSagging_kNm).toBe(0);
    expect(result.maxHogging_kNm).toBeLessThan(0);
    expect(result.d_mm).toBe(547.5);
    expect(step.status).toBe('INFO');
  });

  it('retains the legacy 100 mm floor while explicitly failing non-geometric adopted depth', () => {
    const { result, step } = traceOf({ ...baseline, depthMm: 140 });
    expect(result.d_mm).toBe(100);
    expect(step.substitutionLatex).toContain('=87.5');
    expect(step.substitutionLatex).toContain('d_{solver}=100');
    expect(step.status).toBe('FAIL');
    expect(result.overallStatus).toBe('FAIL');
    expect(step.value).toContain('NOT VALIDATED');
    expect(result.warningsEn.join(' ')).toContain('NOT validated physical depths');
  });

  it.each([
    { coverMm: -5 }, { coverMm: 900 }, { coverMm: NaN },
    { linkDia: 0 }, { mainBarDia: Infinity }, { compBarDia: NaN },
    { depthMm: 0 }, { depthMm: Infinity },
  ])('flags invalid depth input %j without inventing a finite raw geometry', (override) => {
    const geometry = resolveBeamDepthGeometry({ ...baseline, ...override } as BeamInputs);
    const step = createBeamDepthTrace(geometry);
    expect(geometry.valid).toBe(false);
    expect(Number.isFinite(geometry.d)).toBe(true);
    expect(Number.isFinite(geometry.dPrime)).toBe(true);
    expect(step.status).toBe('FAIL');
    expect(step.noteEn).toContain('do not use the resulting design');
    katex.renderToString(step.substitutionLatex, { throwOnError: true });
  });

  it('propagates invalid imported cover to solver FAIL instead of a false PASS', () => {
    const { result, step } = traceOf({ ...baseline, coverMm: NaN });
    expect(result.d_mm).toBe(100);
    expect(result.d_prime_mm).toBe(0);
    expect(result.overallStatus).toBe('FAIL');
    expect(step.substitutionLatex).toContain('\\text{NaN}');
    expect(step.noteEn).toContain("non-finite d' falls back to 0");
  });

  it('renders both depth formulae as valid KaTeX', () => {
    const { step } = traceOf(baseline);
    expect(() => katex.renderToString(step.formulaLatex, { throwOnError: true })).not.toThrow();
    expect(() => katex.renderToString(step.substitutionLatex, { throwOnError: true })).not.toThrow();
  });
});
