import { describe, expect, it } from 'vitest';
import fixture from '../../data/stair070.json';
import expected from '../../../docs/audits/v0.7.0/stair_reference_expected.json';
import { analyzeStair, stairStation, type StairInputs } from '../stairSolver';

// Generated exclusively by standalone Python stdlib arithmetic; never engine-derived.
const inputs: StairInputs = fixture.inputs as StairInputs;
const scalarKeys = ['runM', 'riseM', 'spanM', 'offsetM', 'cos', 'sin', 'wULS', 'reactionKN', 'maxMoment'] as const;
const stationKeys = ['xM', 'mKNm', 'vKN', 'nKN', 'verticalKN'] as const;
function close(actual: number, reference: number) {
  expect(Number.isFinite(actual)).toBe(true);
  // Much stricter than the QA protocol's <0.5%; absolute tolerance for zero.
  expect(Math.abs(actual - reference)).toBeLessThanOrEqual(Math.max(1e-9, Math.abs(reference) * 1e-9));
}
function compare(p: StairInputs, reference: typeof expected.fixed) {
  const r = analyzeStair(p);
  expect(r.valid).toBe(true);
  expect(r.errors).toEqual([]);
  for (const key of scalarKeys) close(r[key], reference[key]);
  close(r.selfWeightKPa, reference.selfWeightKPa);
  close(r.waistWeightKPa, reference.waistWeightKPa);
  close(r.stepWeightKPa, reference.stepWeightKPa);
  close(r.gKPa, reference.gkTotalKPa);
  close(r.dMm, reference.dMm);
  close(r.wholeReactionKN, reference.wholeReactionKN);
  for (const [actual, ref] of [
    [r.K, reference.midspanFlexure.K], [r.Klimit, reference.midspanFlexure.Kprime],
    [r.zMm, reference.midspanFlexure.zMm], [r.neutralAxisMm, reference.midspanFlexure.xMm],
    [r.asReqMm2, reference.midspanFlexure.AsReqMm2PerM], [r.asProvMm2, reference.midspanFlexure.AsProvMm2PerM],
    [r.asMinMm2, reference.midspanFlexure.AsMinMm2PerM], [r.asDesignMm2, reference.midspanFlexure.AsDesignMm2PerM],
  ]) { expect(actual).not.toBeNull(); close(actual!, ref!); }
  for (const [ratio, ref] of Object.entries(reference.stations)) {
    const s = stairStation(r, Number(ratio) * r.spanM);
    for (const key of stationKeys) close(s[key], ref[key]);
  }
  close(r.reactionKN * p.widthM, reference.wholeReactionKN);
  return r;
}

describe('v0.7.0 staircase — independent Python reference, not a pre-stair comparison', () => {
  it('fixed payload: 12 identical modules, horizontal effective span, normal waist and quarter station', () => {
    expect(fixture.element).toBe('staircase');
    expect(fixture.stationRatio).toBe(0.25);
    const r = compare(inputs, expected.fixed);
    const quarter = stairStation(r, fixture.stationRatio * r.spanM);
    expect(quarter.nKN).toBeGreaterThan(0); // positive compression in lower half
    close(r.spanM / r.cos, expected.fixed.slopingEffectiveLengthM);
    close(r.wULS * r.cos, expected.fixed.slopeVerticalUdlKNPerM);
  });

  it('width only never multiplies strip M/V/N, but separately scales whole-flight reactions', () => {
    const r = compare({ ...inputs, widthM: 2.4 }, expected.widthOnly);
    const base = analyzeStair(inputs);
    for (const key of scalarKeys) close(r[key], base[key]);
    close(r.reactionKN * 2.4, 77.94236086340089);
    close(r.reactionKN * 1.2, 38.971180431700446);
  });

  it('turning self-weight off removes BOTH waist and triangular steps, not the finishes', () => {
    const off = compare({ ...inputs, includeSelfWeight: false }, expected.selfWeightOff);
    close(off.wULS, 7.8);
    close(analyzeStair(inputs).wULS - off.wULS, 1.4 * expected.fixed.selfWeightKPa);
  });

  it('clear+d controls on wider bearings; analytical x starts at the inset support', () => {
    const r = compare({ ...inputs, supportLeftMm: 300, supportRightMm: 300 }, expected.clearPlusDepth);
    close(r.spanM, 3.469);
    close(r.offsetM, 0.0655);
    close(r.offsetM + r.spanM + r.offsetM, 3.6);
    // Effective-span load only, not the full physical footprint C.
    close(2 * r.reactionKN, r.wULS * 3.469);
    close(r.fullRunReactionComparisonKN, r.wULS * r.runM / 2 * inputs.widthM);
    expect(2 * r.reactionKN).toBeLessThan(r.wULS * r.runM);
    close(stairStation(r, r.spanM / 4).xM, 0.86725);
    close(r.sin / r.cos, 0.5);
  });

  it('asymmetric 50/1050 mm bearings use independent proportional inset, keeping both supports inside their seats', () => {
    const p = { ...inputs, supportLeftMm: 50, supportRightMm: 1050 };
    const r = compare(p, expected.asymmetricBearings);
    close(r.spanM, 3.219);
    close(r.offsetM, 0.01731818181818183);
    const upper = r.offsetM + r.spanM;
    close(upper, 3.236318181818182);
    // Physical centre-line seats: [-bL/2,+bL/2] and [C-bR/2,C+bR/2].
    expect(r.offsetM).toBeGreaterThanOrEqual(-p.supportLeftMm / 2000);
    expect(r.offsetM).toBeLessThanOrEqual(p.supportLeftMm / 2000);
    expect(upper).toBeGreaterThanOrEqual(r.runM - p.supportRightMm / 2000);
    expect(upper).toBeLessThanOrEqual(r.runM + p.supportRightMm / 2000);
    // Do not impose equal offsets on unequal widths.
    expect(r.offsetM).not.toBeCloseTo((r.runM - r.spanM) / 2, 8);
    close((r.runM - upper) / r.offsetM, 21);
    close(2 * r.reactionKN, r.wULS * r.spanM);
  });

  it('vertical equilibrium, force projection, endpoint/midspan symmetry, and differential equilibrium', () => {
    const r = analyzeStair(inputs);
    const left = stairStation(r, 0), mid = stairStation(r, r.spanM / 2), right = stairStation(r, r.spanM);
    close(2 * r.reactionKN, r.wULS * r.spanM);
    close(left.mKNm, 0); close(right.mKNm, 0);
    close(mid.mKNm, r.maxMoment); close(mid.vKN, 0); close(mid.nKN, 0); close(mid.verticalKN, 0);
    close(left.vKN, -right.vKN); close(left.nKN, -right.nKN);
    for (const ratio of [0.1, 0.25, 0.4]) {
      const x = ratio * r.spanM, a = stairStation(r, x), b = stairStation(r, r.spanM - x);
      close(a.mKNm, b.mKNm); close(a.vKN, -b.vKN); close(a.nKN, -b.nKN);
      close(a.vKN, a.verticalKN * r.cos); close(a.nKN, a.verticalKN * r.sin);
      close(a.vKN ** 2 + a.nKN ** 2, a.verticalKN ** 2);
      const h = 1e-4;
      const dMdx = (stairStation(r, x + h).mKNm - stairStation(r, x - h).mKNm) / (2 * h);
      close(dMdx, a.verticalKN); // dM/dx = Fvertical under this explicit sign convention
      close(dMdx * r.cos, a.vKN); // dM/ds = Vlocal, ds = dx/cos
    }
  });

  it('rejects impossible clear span and never presents valid arithmetic on an invalid geometry', () => {
    expect(expected.invalidSpan.valid).toBe(false);
    const bad = analyzeStair({ ...inputs, supportLeftMm: 4000, supportRightMm: 4000 });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
    expect(() => stairStation(bad, 0)).toThrow(RangeError);
    for (const p of [{ ...inputs, coverMm: 200 }, { ...inputs, goingMm: 0 }, { ...inputs, steps: 12.5 }, { ...inputs, imposedKPa: NaN }]) {
      expect(analyzeStair(p).valid).toBe(false);
    }
  });

  it('scope remains conditional local flexure only; no SLS or overall PASS from the 15% rule', () => {
    const r = analyzeStair(inputs);
    expect(r.flexureStatus).toBe('CONDITIONAL_PASS');
    expect(r.deflectionStatus).toBe('NOT_ASSESSED');
    expect(r.warnings.some(w => w.includes('4.5 kN'))).toBe(true);
    expect(r.sources.find(s => s.tableOrFigure === 'Table 3.9')).toMatchObject({ printedPage: 13, pdfPage: 17 });
    expect(r.sources.find(s => s.tableOrFigure === 'Table 2.1')).toMatchObject({ printedPage: 11, pdfPage: 25 });
    expect(r.sources.some(s => s.pdfPage === 110 && s.clause.includes('6.6.1.1'))).toBe(true);
    expect(r.sources.some(s => s.pdfPage === 153 && s.clause === '9.3.1.1(a)')).toBe(true);
    expect(r.steps.find(s => s.id === 'actions')?.sourceKind).toBe('MECHANICS');
    for (const x of [-0.01, r.spanM + 0.01, NaN, Infinity]) expect(() => stairStation(r, x)).toThrow(RangeError);
  });
});
