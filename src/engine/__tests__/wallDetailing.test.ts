import { describe, expect, it } from 'vitest';
import type { WallInputs } from '../wallSolver';
import { analyzeWallBars, DEFAULT_WALL_BARS } from '../wallDetailing';

const wall: WallInputs = { heightM: 6, lengthM: 3, thicknessMm: 200, topHkN: 120, udlKNm: 10, topNkN: 600, includeSelfWeight: true, gammaG: 1.4 };
// Independent Python math.pi reference values, not outputs from the tested engine.
describe('Wall vertical-bar density — Cl. 9.6.1/9.6.2 only', () => {
  it('defaults to 12 mm @ 200 mm on each face', () => {
    expect(DEFAULT_WALL_BARS).toEqual({ verticalDiaMm: 12, verticalSpacingMm: 200 });
  });
  it('matches the 200 mm wall reference per metre, not full-wall area', () => {
    const r = analyzeWallBars(wall, DEFAULT_WALL_BARS);
    expect(r.available).toBe(true);
    expect(r.providedMm2PerM).toBeCloseTo(1130.9733552923256, 8);
    expect(r.providedEachFaceMm2PerM).toBeCloseTo(565.4866776461628, 8);
    expect(r.concreteAreaMm2PerM).toBe(200000);
    expect(r.minimumMm2PerM).toBe(800);
    expect(r.minimumEachFaceMm2PerM).toBe(400);
    expect(r.maximumMm2PerM).toBe(8000);
    expect(r.rhoPct).toBeCloseTo(0.5654866776461628, 10);
    expect(r.spacingLimitMm).toBe(400);
    expect(r.localStatus).toBe('SATISFIED');
    expect(r.checks).toEqual({ minimum: true, maximum: true, spacing: true, equalFaces: true });
    expect(r).not.toHaveProperty('overallStatus');
    expect(r).not.toHaveProperty('capacity');
  });
  it('fails 8 mm @ 200 minimum on both faces', () => {
    const r = analyzeWallBars(wall, { verticalDiaMm: 8, verticalSpacingMm: 200 });
    expect(r.providedMm2PerM).toBeCloseTo(502.65482457436684, 8);
    expect(r.checks.minimum).toBe(false);
    expect(r.checks.equalFaces).toBe(true);
    expect(r.steps.find(s => s.stepId === 'wall-bars-faces')?.status).toBe('FAIL');
    expect(r.localStatus).toBe('NOT_SATISFIED');
  });
  it('fails 32 mm @ 100 maximum, without permitting lap doubling', () => {
    const r = analyzeWallBars(wall, { verticalDiaMm: 32, verticalSpacingMm: 100 });
    expect(r.providedMm2PerM).toBeCloseTo(16084.954386379739, 8);
    expect(r.checks.maximum).toBe(false);
    expect(r.maximumMm2PerM).toBe(8000);
  });
  it('takes 3t at 100 mm and accepts exactly the 300 mm spacing limit', () => {
    const r = analyzeWallBars({ ...wall, thicknessMm: 100 }, { verticalDiaMm: 12, verticalSpacingMm: 300 });
    expect(r.spacingLimitMm).toBe(300);
    expect(r.checks.spacing).toBe(true);
    expect(r.providedMm2PerM).toBeCloseTo(753.9822368615504, 8);
    expect(analyzeWallBars({ ...wall, thicknessMm: 100 }, { verticalDiaMm: 12, verticalSpacingMm: 300.00001 }).checks.spacing).toBe(false);
  });
  it('takes 400 mm rather than 3t and accepts equality without rounding', () => {
    expect(analyzeWallBars(wall, { verticalDiaMm: 16, verticalSpacingMm: 400 }).checks.spacing).toBe(true);
    expect(analyzeWallBars(wall, { verticalDiaMm: 16, verticalSpacingMm: 400.000001 }).checks.spacing).toBe(false);
  });
  it('uses unrounded values near the minimum and maximum boundaries', () => {
    const minimumBoundarySpacing = 282.7433388230814;
    const maximumBoundarySpacing = 201.06192982974676;
    expect(analyzeWallBars(wall, { verticalDiaMm: 12, verticalSpacingMm: minimumBoundarySpacing - 0.000001 }).checks.minimum).toBe(true);
    expect(analyzeWallBars(wall, { verticalDiaMm: 12, verticalSpacingMm: minimumBoundarySpacing + 0.000001 }).checks.minimum).toBe(false);
    expect(analyzeWallBars(wall, { verticalDiaMm: 32, verticalSpacingMm: maximumBoundarySpacing - 0.000001 }).checks.maximum).toBe(false);
    expect(analyzeWallBars(wall, { verticalDiaMm: 32, verticalSpacingMm: maximumBoundarySpacing + 0.000001 }).checks.maximum).toBe(true);
  });
  it('accepts L/t = 4 for detailing explicitly, unlike stricter action-model wall definition', () => {
    const r = analyzeWallBars({ ...wall, lengthM: 0.8 }, DEFAULT_WALL_BARS);
    expect(r.lengthThicknessRatio).toBe(4);
    expect(r.available).toBe(true);
    expect(r.steps[0].copSource.clause).toBe('Cl. 9.6.1');
  });
  it('is unavailable below L/t = 4, with no detailed PASS', () => {
    const r = analyzeWallBars({ ...wall, lengthM: 0.79999 }, DEFAULT_WALL_BARS);
    expect(r.available).toBe(false);
    expect(r.localStatus).toBe('UNAVAILABLE');
    expect(r.providedMm2PerM).toBeNull();
    expect(r.checks.minimum).toBeNull();
    expect(r.steps.some(s => s.status === 'PASS')).toBe(false);
  });
  it.each([0, -1, NaN, Infinity, 13, 12.5])('rejects invalid/unallowed HK diameter %s', d => {
    const r = analyzeWallBars(wall, { verticalDiaMm: d, verticalSpacingMm: 200 });
    expect(r.available).toBe(false);
    expect(r.steps).toEqual([]);
  });
  it.each([0, -1, NaN, Infinity])('rejects nonpositive/nonfinite spacing %s', s => {
    expect(analyzeWallBars(wall, { verticalDiaMm: 12, verticalSpacingMm: s }).available).toBe(false);
  });
  it.each([0, -1, NaN, Infinity])('rejects invalid thickness %s', t => {
    expect(analyzeWallBars({ ...wall, thicknessMm: t }, DEFAULT_WALL_BARS).available).toBe(false);
  });
  it('rejects missing geometry and bar input instead of silently defaulting', () => {
    expect(analyzeWallBars({ ...wall, heightM: undefined as unknown as number }, DEFAULT_WALL_BARS).available).toBe(false);
    expect(analyzeWallBars(wall, {} as typeof DEFAULT_WALL_BARS).available).toBe(false);
  });
  it('rejects impossible thin two-face placement and touching/overlapping adjacent bars', () => {
    for (const [t, d, s] of [[24, 12, 200], [23, 12, 200], [200, 12, 12], [200, 12, 10]]) {
      const r = analyzeWallBars({ ...wall, thicknessMm: t }, { verticalDiaMm: d, verticalSpacingMm: s });
      expect(r.available).toBe(false);
      expect(r.localStatus).toBe('UNAVAILABLE');
      expect(r.steps).toEqual([]);
    }
  });
  it('does not claim verified cover even with geometrically separated faces', () => {
    const r = analyzeWallBars(wall, DEFAULT_WALL_BARS);
    expect(r.warnings.join(' ')).toContain('Cover, clear spacing');
    expect(r.warnings.join(' ')).toContain('strength analysis');
    expect(r.steps[0].status).toBe('WARN');
  });
  it('preserves exact source pages and distinguishes derived density from code rules', () => {
    const r = analyzeWallBars(wall, DEFAULT_WALL_BARS);
    expect(r.steps[0].sourcePages).toEqual([143]);
    expect(r.steps[0].copSource.pdfPage).toBe(157);
    expect(r.steps.slice(1).every(s => s.sourcePages?.[0] === 144 && s.copSource.pdfPage === 158)).toBe(true);
    expect(r.steps.find(s => s.stepId === 'wall-bars-provided')?.formulaKind).toBe('geometry-load');
    expect(r.steps.find(s => s.stepId === 'wall-bars-maximum')?.copSource.equationNo).toBeUndefined();
  });
  it('has no dependence on full-wall N, V, M, self-weight or wall length once eligible', () => {
    const a = analyzeWallBars(wall, DEFAULT_WALL_BARS);
    const b = analyzeWallBars({ ...wall, lengthM: 6, topHkN: -9999, topNkN: 99999, udlKNm: -200, includeSelfWeight: false, gammaG: 0 }, DEFAULT_WALL_BARS);
    expect(b.providedMm2PerM).toBe(a.providedMm2PerM);
    expect(b.minimumMm2PerM).toBe(a.minimumMm2PerM);
    expect(b.checks).toEqual(a.checks);
  });
  it('rejects overflow arithmetic instead of evaluating Infinity comparisons', () => {
    const r = analyzeWallBars({ ...wall, lengthM: 1e307, thicknessMm: 1e308 }, DEFAULT_WALL_BARS);
    expect(r.available).toBe(false);
    expect(r.steps).toEqual([]);
  });
});
