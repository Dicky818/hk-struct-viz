import { describe, expect, it } from 'vitest';
import { analyzeStair, DEFAULT_STAIR, stairStation, STAIR_FIELD_RANGES, type StairInputs } from '../stairSolver';

const input = (patch: Partial<StairInputs> = {}): StairInputs => ({ ...DEFAULT_STAIR, ...patch });
// Expected reference numbers independently evaluated with Python math arithmetic,
// NOT obtained from the solver. Independent QA agent maintains the hand benchmark.
describe('stairSolver — effective horizontal 1m-strip straight waist flight', () => {
  it('exports exactly the specified mutable-number default input shape', () => {
    expect(DEFAULT_STAIR).toEqual({ steps: 12, riseMm: 150, goingMm: 300, widthM: 1.2,
      waistMm: 200, supportLeftMm: 150, supportRightMm: 150, coverMm: 25,
      barDiaMm: 12, barSpacingMm: 150, fcu: 35, finishesKPa: 1, imposedKPa: 4, includeSelfWeight: true });
  });
  it('matches independent default geometry, self-weight and ULS arithmetic', () => {
    const r = analyzeStair(input());
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.runM).toBeCloseTo(3.6, 12);
    expect(r.riseM).toBeCloseTo(1.8, 12);
    expect(r.clearSpanM).toBeCloseTo(3.45, 12);
    expect(r.spanM).toBeCloseTo(3.6, 12);
    expect(r.offsetM).toBe(0);
    expect(r.cos).toBeCloseTo(0.8944271909999159, 12);
    expect(r.sin).toBeCloseTo(0.4472135954999579, 12);
    expect(r.dMm).toBe(169);
    expect(r.selfWeightKPa).toBeCloseTo(7.315866544874486, 12);
    expect(r.stepWeightKPa).toBeCloseTo(1.8375, 12);
    expect(r.gKPa).toBeCloseTo(8.315866544874485, 12);
    expect(r.wULS).toBeCloseTo(18.04221316282428, 12);
    expect(r.reactionKN).toBeCloseTo(32.4759836930837, 12);
    expect(r.maxMoment).toBeCloseTo(29.228385323775324, 12);
  });
  it('matches independent midspan singly-reinforced steel arithmetic and lever-arm cap', () => {
    const r = analyzeStair(input());
    expect(r.K).toBeCloseTo(0.02923905757979195, 12);
    expect(r.Klimit).toBe(0.156);
    expect(r.zMm).toBeCloseTo(160.55, 12);
    expect(r.asReqMm2).toBeCloseTo(418.5094388008939, 9);
    expect(r.asMinMm2).toBe(260);
    expect(r.asProvMm2).toBeCloseTo(753.9822368615504, 9);
    expect(r.asDesignMm2).toBe(r.asReqMm2);
    expect(r.flexureStatus).toBe('CONDITIONAL_PASS');
    expect(r.flexureNote).toContain('NOT a global stair pass');
    expect(r).not.toHaveProperty('overallPass');
  });
  it('uses clear+d when controlling and separates effective/full-run reactions', () => {
    const r = analyzeStair(input({ supportLeftMm: 400, supportRightMm: 400 }));
    expect(r.spanM).toBeCloseTo(3.369, 12);
    expect(r.offsetM).toBeCloseTo(0.1155, 12);
    expect(r.reactionKN).toBeCloseTo(30.3921080727775, 10);
    expect(r.maxMoment).toBeCloseTo(25.59775302429685, 10);
    expect(r.wholeReactionKN).toBeCloseTo(36.470529687333, 10);
    expect(r.fullRunReactionComparisonKN).toBeCloseTo(38.971180431700446, 10);
    expect(r.wholeReactionKN).toBeLessThan(r.fullRunReactionComparisonKN);
    expect(r.warnings.join(' ')).toContain('not physical full-flight support design');
  });
  it('uses proportional unequal-bearing insets that stay within BOTH bearing halves', () => {
    const r = analyzeStair(input({ supportLeftMm: 50, supportRightMm: 600, waistMm: 80 }));
    expect(r.valid).toBe(true);
    expect(r.spanM).toBeCloseTo(3.324, 12);
    expect(r.offsetM).toBeCloseTo(0.02123076923076925, 12);
    expect(r.offsetM).toBeLessThanOrEqual(0.025);
    expect(r.runM - r.spanM - r.offsetM).toBeLessThanOrEqual(0.3);
    // Symmetric shortening (.138m) would lie OUTSIDE the narrow .025m bearing half.
    expect((r.runM - r.spanM) / 2).toBeGreaterThan(0.025);
    expect(r.warnings.join(' ')).toContain('in proportion to bearing widths');
  });
  it('transforms signed vertical actions correctly and midspan N=0', () => {
    const r = analyzeStair(input());
    const a = stairStation(r, 0), mid = stairStation(r, r.spanM / 2), b = stairStation(r, r.spanM);
    expect(a.vKN).toBeCloseTo(29.047402869563925, 10);
    expect(a.nKN).toBeCloseTo(14.523701434781962, 10);
    expect(a.mKNm).toBe(0);
    expect(b.mKNm).toBe(0);
    expect(b.vKN).toBeCloseTo(-a.vKN, 12);
    expect(b.nKN).toBeCloseTo(-a.nKN, 12);
    expect(mid.nKN).toBeCloseTo(0, 12);
    expect(mid.vKN).toBeCloseTo(0, 12);
    expect(mid.mKNm).toBeCloseTo(r.maxMoment, 12);
  });
  it('verifies equilibrium and derivative identities in horizontal and slope coordinates', () => {
    const r = analyzeStair(input({ supportLeftMm: 400, supportRightMm: 400 }));
    expect(Math.abs(2 * r.reactionKN - r.wULS * r.spanM)).toBeLessThan(1e-4);
    const x = 0.8, h = 1e-5;
    const slope = (stairStation(r, x + h).mKNm - stairStation(r, x - h).mKNm) / (2 * h);
    expect(slope).toBeCloseTo(stairStation(r, x).verticalKN, 8);
    expect(slope * r.cos).toBeCloseTo(stairStation(r, x).vKN, 8);
  });
  it('does not multiply 1m-strip actions by total width', () => {
    const a = analyzeStair(input()), b = analyzeStair(input({ widthM: 2.4 }));
    for (const key of ['wULS', 'reactionKN', 'maxMoment', 'asReqMm2', 'asProvMm2'] as const) expect(b[key]).toBe(a[key]);
    expect(b.wholeReactionKN).toBeCloseTo(2 * a.wholeReactionKN, 12);
  });
  it('self-weight OFF removes applied components but retains finishes and imposed', () => {
    const r = analyzeStair(input({ includeSelfWeight: false }));
    expect(r.selfWeightKPa).toBe(0);
    expect(r.stepWeightKPa).toBe(0);
    expect(r.waistWeightKPa).toBe(0);
    expect(r.gKPa).toBe(1);
    expect(r.qKPa).toBe(4);
    expect(r.wULS).toBeCloseTo(7.8, 12);
    expect(r.maxMoment).toBeCloseTo(12.636, 12);
    expect(r.warnings.join(' ')).toContain('Self-weight disabled');
  });
  it('shows explicit what-if warning below 3kPa rather than certifying occupancy', () => {
    const r = analyzeStair(input({ imposedKPa: 2 }));
    expect(r.valid).toBe(true);
    expect(r.warnings.join(' ')).toContain('BELOW CODE MINIMUM');
    expect(r.steps.find(s => s.id === 'imposed-scope')?.derivation).toContain('not a certificate');
    expect(r.steps.find(s => s.id === 'imposed-scope')?.url).toContain('#page=17');
  });
  it('retains higher-than-5 user UDL without capping it down', () => {
    const r = analyzeStair(input({ imposedKPa: 12 }));
    expect(r.qKPa).toBe(12);
    expect(r.wULS - analyzeStair(input()).wULS).toBeCloseTo(12.8, 12);
  });
  it.each([[45, 0.156], [50, 0.120], [70, 0.120], [80, 0.094], [100, 0.094]])('enforces concrete grade tier fcu=%s Klimit=%s', (fcu, limit) => {
    expect(analyzeStair(input({ fcu })).Klimit).toBe(limit);
  });
  it('reports insufficient midspan steel explicitly', () => {
    const r = analyzeStair(input({ barDiaMm: 6, barSpacingMm: 500 }));
    expect(r.valid).toBe(true);
    expect(r.flexureStatus).toBe('FAIL');
    expect(r.asProvMm2!).toBeLessThan(r.asDesignMm2!);
  });
  it('does not fabricate singly reinforced steel where K exceeds Klimit', () => {
    const r = analyzeStair(input({ waistMm: 80 }));
    expect(r.valid).toBe(true);
    expect(r.K!).toBeGreaterThan(r.Klimit!);
    expect(r.flexureStatus).toBe('NOT_ASSESSED');
    expect(r.asReqMm2).toBeNull();
    expect(r.zMm).toBeNull();
  });
  it('distinguishes slab geometry applicability from valid action calculation', () => {
    const r = analyzeStair(input({ widthM: 0.5 }));
    expect(r.valid).toBe(true);
    expect(r.flexureStatus).toBe('NOT_ASSESSED');
    expect(r.flexureNote).toContain('minimum panel dimension <5t');
    expect(Number.isFinite(r.maxMoment)).toBe(true);
  });
  it('minimum reinforcement governs an explicitly zero-load what-if', () => {
    const r = analyzeStair(input({ includeSelfWeight: false, finishesKPa: 0, imposedKPa: 0 }));
    expect(r.maxMoment).toBe(0);
    expect(r.asReqMm2).toBe(0);
    expect(r.asDesignMm2).toBe(r.asMinMm2);
    expect(r.warnings.join(' ')).toContain('BELOW CODE MINIMUM');
  });
  it('displays deflection bonus eligibility without a deflection capacity check', () => {
    const r = analyzeStair(input());
    expect(r.deflectionBonusEligible).toBe(true);
    expect(r.deflectionStatus).toBe('NOT_ASSESSED');
    expect(r.steps.find(s => s.id === 'deflection-scope')?.derivation).toContain('no SLS pass');
  });
  it('provides ordered bilingual traces with printed/PDF provenance', () => {
    const r = analyzeStair(input());
    expect(r.steps.map(s => s.id)).toEqual(['geometry', 'depth', 'effective-span', 'self-weight', 'plan-loads', 'imposed-scope', 'uls', 'reactions', 'actions', 'flexure-K', 'flexure-steel', 'minimum-steel', 'conditional-status', 'deflection-scope']);
    r.steps.forEach(s => {
      expect(s.title).toMatch(/[\u3400-\u9fff]/);
      expect(s.title).toMatch(/[a-zA-Z]/);
      for (const key of ['formula', 'value', 'derivation', 'source'] as const) expect(s[key].length).toBeGreaterThan(0);
    });
    expect(r.sources.find(s => s.clause === '6.6.1.1–6.6.2.1')?.pdfPage).toBe(110);
    expect(r.sources.find(s => s.clause === '9.3.1.1(a)')?.pdfPage).toBe(153);
  });
  it.each([NaN, Infinity, -Infinity])('rejects nonfinite inputs %s without valid-looking outputs', v => {
    for (const key of Object.keys(STAIR_FIELD_RANGES) as (keyof typeof STAIR_FIELD_RANGES)[]) {
      const r = analyzeStair(input({ [key]: v }));
      expect(r.valid).toBe(false);
      expect(r.errors.length).toBeGreaterThan(0);
      expect(Number.isNaN(r.maxMoment)).toBe(true);
      expect(r.flexureStatus).toBe('NOT_ASSESSED');
      expect(r.steps).toEqual([]);
    }
  });
  it.each([{ steps: 2.5 }, { steps: 0 }, { fcu: 46 }, { barDiaMm: 14 },
    { waistMm: 80, coverMm: 65, barDiaMm: 20 }, { supportLeftMm: 1500, supportRightMm: 1500, steps: 2 },
    { imposedKPa: -1 }, { includeSelfWeight: 'true' }, { widthM: undefined }])('rejects invalid or omitted input %j', patch => {
    expect(analyzeStair(input(patch as Partial<StairInputs>)).valid).toBe(false);
  });
  it('rejects invalid models and out-of-domain stations, never silently clamps', () => {
    const r = analyzeStair(input());
    for (const x of [-1e-10, r.spanM + 1e-10, NaN, Infinity]) expect(() => stairStation(r, x)).toThrow(RangeError);
    expect(() => stairStation(analyzeStair(input({ steps: 0 })), 0)).toThrow(RangeError);
  });
});
