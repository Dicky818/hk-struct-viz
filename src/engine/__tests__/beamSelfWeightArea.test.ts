import { describe, expect, it } from 'vitest';
import { analyzeBeam, CONCRETE_UNIT_WEIGHT_KN_M3, HK_BEAM_PRESETS } from '../beamSolver';
import type { BeamInputs, BeamSectionType } from '../../types/structural';

// Independent Decimal/Python references, not values copied from the engine:
// bw*(h-hf) = 300*590 = 177000 mm²; b_sw*hf = 3300*160 = 528000 mm².
// A_sw = 0.705 m², legacy A_c = 0.609 m²; density = 24.5 kN/m³
// (HK CoP DIL 2011 Appendix A, p.20). ULS gravity factor = 1.4
// (HK CoP Concrete 2013 Cl.2.3.2.1, Table 2.1).
const FLANGED_TYPES = ['t-beam', 'l-beam'] as const;
const ALL_TYPES = ['rectangular', ...FLANGED_TYPES] as const;
const LENGTH_M = 6;
const LEGACY_AREA_MM2 = 609000;
const LOAD_AREA_MM2 = 705000;
const LEGACY_WEIGHT_KNM = 14.9205;
const LOAD_WEIGHT_KNM = 17.2725;
const DELTA_ULS_KNM = 3.2928;
// Solver endpoint sampling uses a small coordinate offset: force equilibrium
// tolerance is 1e-4 kN, still much tighter than the 0.5% benchmark limit.
const RESPONSE_ABS_TOL = 1e-4;

function expectResponse(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThan(RESPONSE_ABS_TOL);
}

function gravityInputs(sectionType: BeamSectionType = 't-beam'): BeamInputs {
  return {
    ...HK_BEAM_PRESETS.residential.inputs,
    supportType: 'simply-supported',
    // The public SpanCount input is for continuous beams; analysis resolves this to one span.
    spanCount: 2,
    spanMode: 'equal',
    spanM: LENGTH_M,
    leftSupport: 'pinned',
    rightSupport: 'roller',
    sectionType,
    widthMm: 300,
    depthMm: 750,
    flangeThicknessMm: 160,
    flangeWidthMode: 'manual',
    flangeWidthMm: 2700,
    selfWeightFlangeWidthMm: undefined,
    includeSelfWeight: true,
    gkExtra: 0,
    qk: 0,
    tdlGkPeak: 0,
    tdlQkPeak: 0,
    pointLoadGk: 0,
    pointLoadQk: 0,
    axialNk: 0,
    redistributionPct: 0,
    // Do not let preset multi-case extras/patterns contaminate the analytic gravity reference.
    loadCases: undefined,
    activeLoadCaseId: 'envelope',
  };
}

// Keep trace assertions independent of LaTeX spacing, text wrappers and presentation wording.
function normalizeTrace(text: string): string {
  return text.replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/g, '$1')
    .replace(/\\(?:,|;|!|quad|qquad|times|cdot)/g, ' ')
    .replace(/[{}\s]/g, '');
}

describe('Beam self-weight concrete load area is independent of design b_eff', () => {
  it.each(FLANGED_TYPES)('%s: undefined retains the legacy effective-width area', (sectionType) => {
    const inputs = gravityInputs(sectionType);
    const explicitUndefined = analyzeBeam(inputs);
    const { selfWeightFlangeWidthMm: _omitted, ...legacyInputs } = inputs;
    const omitted = analyzeBeam(legacyInputs);

    expect(explicitUndefined).toEqual(omitted);
    expect(omitted.effectiveFlangeWidthMm).toBe(2700);
    expect(omitted.selfWeightFlangeWidthMm).toBe(2700);
    expect(omitted.grossAreaMm2).toBe(LEGACY_AREA_MM2);
    expect(omitted.selfWeightAreaMm2).toBe(LEGACY_AREA_MM2);
    expect(omitted.selfWeight_kNm).toBeCloseTo(LEGACY_WEIGHT_KNM, 10);
  });

  it.each(FLANGED_TYPES)('%s: exact user case counts total load flange width including the web once', (sectionType) => {
    const result = analyzeBeam({ ...gravityInputs(sectionType), selfWeightFlangeWidthMm: 3300 });
    const webBelowFlangeM2 = (300 * (750 - 160)) / 1e6;
    const wholeFlangeM2 = (3300 * 160) / 1e6;

    expect(webBelowFlangeM2).toBeCloseTo(0.177, 12);
    expect(wholeFlangeM2).toBeCloseTo(0.528, 12);
    expect(result.selfWeightAreaMm2 / 1e6).toBeCloseTo(webBelowFlangeM2 + wholeFlangeM2, 12);
    expect(result.selfWeightAreaMm2).toBe(LOAD_AREA_MM2);
    expect(result.selfWeightFlangeWidthMm).toBe(3300);
    expect(result.selfWeight_kNm).toBeCloseTo(LOAD_WEIGHT_KNM, 10);
    expect(CONCRETE_UNIT_WEIGHT_KN_M3).toBe(24.5);
    // Load width must not leak into the design, stiffness or axial-ignore geometry.
    expect(result.effectiveFlangeWidthMm).toBe(2700);
    expect(result.saggingFlexure.bComp_mm).toBe(2700);
    expect(result.grossAreaMm2).toBe(LEGACY_AREA_MM2);
    expect(result.axialIgnoreLimit_kN).toBeCloseTo(2131.5, 8);
  });

  it.each(FLANGED_TYPES)('%s: load width may be smaller than design b_eff without changing it', (sectionType) => {
    const result = analyzeBeam({ ...gravityInputs(sectionType), selfWeightFlangeWidthMm: 1800 });
    expect(result.selfWeightFlangeWidthMm).toBe(1800);
    expect(result.selfWeightAreaMm2).toBe(300 * (750 - 160) + 1800 * 160);
    expect(result.effectiveFlangeWidthMm).toBe(2700);
    expect(result.grossAreaMm2).toBe(LEGACY_AREA_MM2);
  });

  it.each(FLANGED_TYPES)('%s: auto effective flange width remains independent of the load width', (sectionType) => {
    const inputs = { ...gravityInputs(sectionType), flangeWidthMode: 'auto' as const };
    const legacy = analyzeBeam(inputs);
    const changed = analyzeBeam({ ...inputs, selfWeightFlangeWidthMm: 3300 });
    expect(changed.effectiveFlangeWidthMm).toBe(legacy.effectiveFlangeWidthMm);
    expect(changed.grossAreaMm2).toBe(legacy.grossAreaMm2);
    expect(changed.axialIgnoreLimit_kN).toBe(legacy.axialIgnoreLimit_kN);
    expect(changed.selfWeightAreaMm2).toBe(LOAD_AREA_MM2);
    expect(legacy.selfWeightAreaMm2).toBe(legacy.grossAreaMm2);
    expect(legacy.selfWeightFlangeWidthMm).toBe(legacy.effectiveFlangeWidthMm);
  });

  it.each([true, false])('rectangular: ignores flange load width when self-weight is %s', (includeSelfWeight) => {
    const inputs = { ...gravityInputs('rectangular'), includeSelfWeight };
    const legacy = analyzeBeam(inputs);
    const changed = analyzeBeam({ ...inputs, selfWeightFlangeWidthMm: 3300 });
    expect(changed.selfWeightAreaMm2).toBe(225000);
    expect(changed.selfWeightFlangeWidthMm).toBe(300);
    expect(changed.grossAreaMm2).toBe(225000);
    expect(changed.selfWeight_kNm).toBeCloseTo(includeSelfWeight ? 5.5125 : 0, 10);
    expect(changed.wd_kNm).toBe(legacy.wd_kNm);
    expect(changed.reactions_kN).toEqual(legacy.reactions_kN);
    expect(changed.flexure).toEqual(legacy.flexure);
    expect(changed.maxDeflection_mm).toBe(legacy.maxDeflection_mm);
  });

  it.each(ALL_TYPES)('%s: disabled self-weight preserves area metadata but does not add loads or alter stiffness', (sectionType) => {
    const inputs = { ...gravityInputs(sectionType), includeSelfWeight: false, gkExtra: 10 };
    const legacy = analyzeBeam(inputs);
    const changed = analyzeBeam({ ...inputs, selfWeightFlangeWidthMm: 3300 });
    expect(changed.selfWeightAreaMm2).toBe(sectionType === 'rectangular' ? 225000 : LOAD_AREA_MM2);
    expect(changed.selfWeightFlangeWidthMm).toBe(sectionType === 'rectangular' ? 300 : 3300);
    expect(changed.selfWeight_kNm).toBe(0);
    expect(changed.wd_kNm).toBeCloseTo(14, 10);
    expect(changed.reactions_kN).toEqual(legacy.reactions_kN);
    expect(changed.stations).toEqual(legacy.stations);
    expect(changed.maxDeflection_mm).toBe(legacy.maxDeflection_mm);
    expect(changed.flexure).toEqual(legacy.flexure);
    expect(changed.deflection).toEqual(legacy.deflection);
    expect(changed.axialIgnoreLimit_kN).toBe(legacy.axialIgnoreLimit_kN);
  });

  it.each(FLANGED_TYPES)('%s: gravity load and force deltas satisfy independent single-span analytical formulas', (sectionType) => {
    const legacy = analyzeBeam(gravityInputs(sectionType));
    const changed = analyzeBeam({ ...gravityInputs(sectionType), selfWeightFlangeWidthMm: 3300 });
    expect(changed.spanCount).toBe(1);
    expect(changed.loadCaseResults).toHaveLength(1);
    expect(changed.tdlPeakWd_kNm).toBe(0);
    expect(changed.Pd_kN).toBe(0);
    expect(changed.Nd_kN).toBe(0);
    expect(legacy.wd_kNm).toBeCloseTo(20.8887, 10);
    expect(changed.wd_kNm).toBeCloseTo(24.1815, 10);
    expect(changed.wd_kNm - legacy.wd_kNm).toBeCloseTo(DELTA_ULS_KNM, 10);
    expect(changed.reactions_kN).toHaveLength(2);
    for (let i = 0; i < 2; i++) {
      expectResponse(changed.reactions_kN[i] - legacy.reactions_kN[i], 9.8784);
    }
    expectResponse(changed.reactions_kN.reduce((sum, reaction) => sum + reaction, 0), 24.1815 * LENGTH_M);
    expectResponse(changed.maxSagging_kNm - legacy.maxSagging_kNm, 14.8176);
    expectResponse(changed.maxShear_kN - legacy.maxShear_kN, 9.8784);
    expectResponse(changed.maxHogging_kNm, 0);

    // Check the entire interior response, not only extrema or an engine-derived ratio.
    expect(changed.stations).toHaveLength(legacy.stations.length);
    changed.stations.forEach((station, i) => {
      const previous = legacy.stations[i];
      expect(station.x).toBe(previous.x);
      if (station.x > 1e-6 && station.x < LENGTH_M - 1e-6) {
        expectResponse(station.M - previous.M, DELTA_ULS_KNM * station.x * (LENGTH_M - station.x) / 2);
        expectResponse(station.V - previous.V, DELTA_ULS_KNM * (LENGTH_M / 2 - station.x));
      }
    });
    // With unchanged EI, pure gravity elastic deflection scales only with the applied load.
    expect(changed.maxDeflection_mm / legacy.maxDeflection_mm)
      .toBeCloseTo(LOAD_WEIGHT_KNM / LEGACY_WEIGHT_KNM, 8);
  });

  it.each(FLANGED_TYPES)('%s: changing load width cannot relax the axial-ignore area threshold', (sectionType) => {
    // Nd = 1.4*1600 = 2240 kN > 2131.5 kN based on design area,
    // but < 2467.5 kN if the 0.705 m² load area were incorrectly substituted.
    const inputs = { ...gravityInputs(sectionType), axialNk: 1600 };
    const legacy = analyzeBeam(inputs);
    const changed = analyzeBeam({ ...inputs, selfWeightFlangeWidthMm: 3300 });
    expect(changed.Nd_kN).toBeCloseTo(2240, 8);
    expect(changed.axialIgnoreLimit_kN).toBeCloseTo(2131.5, 8);
    expect(changed.axialIgnoreLimit_kN).toBe(legacy.axialIgnoreLimit_kN);
    expect(changed.axialIgnoredOk).toBe(false);
    expect(changed.steps.find((step) => step.stepId === 'beam.axial.threshold')?.status).toBe('FAIL');
  });

  it('ULS trace exposes the web-below-flange and whole-flange area pieces with area/load units', () => {
    const result = analyzeBeam({ ...gravityInputs(), selfWeightFlangeWidthMm: 3300 });
    const step = result.steps.find((candidate) => candidate.stepId === 'beam.load.uls');
    expect(step).toBeDefined();
    expect(step?.category).toBe('LOAD');
    expect(step?.copSource.clause).toContain('2.3.2.1');
    expect(step?.copSource.tableOrFigure).toContain('DIL');
    const substitution = normalizeTrace(step!.substitutionLatex);
    // Accept mm² or m² and any sensible rounding; do not freeze the rendered sentence.
    expect(substitution).toMatch(/(?:0\.177(?:0*)|177000)/);
    expect(substitution).toMatch(/(?:0\.528(?:0*)|528000)/);
    expect(substitution).toMatch(/(?:0\.705(?:0*)|705000)/);
    expect(substitution).toContain('+');
    expect(substitution).toMatch(/(?:mm|m)(?:\^2|²)/);
    expect(substitution).toContain('kN/m');
    expect(substitution).toMatch(/17\.(?:27|272|2725)/);
  });

  it.each([0, -100, 299, Number.NaN, Number.POSITIVE_INFINITY])(
    'invalid total flange load width %s cannot create non-finite or sub-web concrete area',
    (selfWeightFlangeWidthMm) => {
      // Validation policy is intentionally not fixed: a clear rejection or a safe
      // finite fallback/clamp is acceptable, never a negative/sub-web/NaN load area.
      let result: ReturnType<typeof analyzeBeam>;
      try {
        result = analyzeBeam({ ...gravityInputs(), selfWeightFlangeWidthMm });
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toMatch(/width|flange|self.?weight|寬|翼緣|自重/i);
        return;
      }
      expect(Number.isFinite(result.selfWeightFlangeWidthMm)).toBe(true);
      expect(result.selfWeightFlangeWidthMm).toBeGreaterThanOrEqual(300);
      expect(Number.isFinite(result.selfWeightAreaMm2)).toBe(true);
      expect(result.selfWeightAreaMm2).toBeGreaterThanOrEqual(300 * 750);
      expect(Number.isFinite(result.selfWeight_kNm)).toBe(true);
      expect(result.selfWeight_kNm).toBeCloseTo(24.5 * result.selfWeightAreaMm2 / 1e6, 10);
      expect(result.effectiveFlangeWidthMm).toBe(2700);
    },
  );
});
