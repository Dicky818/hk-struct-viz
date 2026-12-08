import { describe, expect, it } from 'vitest';
import fixture from '../../data/audit061/wall.json';
import { analyzeWall, wallStation, type WallInputs } from '../wallSolver';
import { analyzeWallBars } from '../wallDetailing';
import { parseWallProject } from '../../store/useWallStore';
const input = (patch: Partial<WallInputs> = {}): WallInputs => ({ ...fixture.inputs, ...patch });

// Expected numbers independently produced by wallAudit061.reference.py; no solver-derived oracle.
describe('Wall audit 0.6.1 — counteracting actions and honest dependency order', () => {
  it('imports the ONE full audit fixture including bars and critical station', () => {
    expect(parseWallProject(fixture)).toEqual({ inputs: fixture.inputs, bars: fixture.bars, stationM: 3 });
    expect(fixture.element).toBe('wall');
  });
  it('compares BASE/TOP/interior and reports the actual signed governing coexistent cut', () => {
    const r = analyzeWall(input());
    expect(r.base).toEqual({ zM: 0, nKN: 754.35, vKN: 30, mKNm: 0 });
    expect(r.top).toEqual({ zM: 6, nKN: 600, vKN: -30, mKNm: 0 });
    expect(r.momentEnvelope?.candidates.map(c => c.kind)).toEqual(['BASE', 'TOP', 'INTERIOR_V_ZERO']);
    expect(r.momentEnvelope?.governing).toEqual([{ kind: 'INTERIOR_V_ZERO', caseId: 'LC-1', station: { zM: 3, nKN: 677.175, vKN: 0, mKNm: -45 } }]);
    expect(r.momentEnvelope?.maxAbsMomentKNm).toBe(45);
    expect(r.momentEnvelope?.allHeights).toBe(false);
    expect(r.momentEnvelope?.governing[0].station).toBe(r.stations.find(s => s.zM === 3));
    expect(r.steps.map(s => s.stepId)).toEqual(['wall-applicability', 'wall-global-allocation', 'wall-area', 'wall-weight', 'wall-base-n', 'wall-base-v', 'wall-base-m', 'wall-moment-candidates', 'wall-governing-moment']);
    expect(r.steps.at(-1)?.note).toContain('N=677.175 kN; V=0 kN; M=-45 kN·m');
  });
  it('matches independently fixed per-metre reinforcement and detailing dependency chain', () => {
    const r = analyzeWallBars(input(), fixture.bars);
    expect(r.lengthThicknessRatio).toBe(12);
    expect(r.concreteAreaMm2PerM).toBe(250000);
    expect(r.providedMm2PerM).toBeCloseTo(1130.9733552923256, 9);
    expect(r.providedEachFaceMm2PerM).toBeCloseTo(565.4866776461628, 9);
    expect(r.minimumMm2PerM).toBe(1000);
    expect(r.minimumEachFaceMm2PerM).toBe(500);
    expect(r.maximumMm2PerM).toBe(10000);
    expect(r.rhoPct).toBeCloseTo(0.4523893421169302, 10);
    expect(r.spacingLimitMm).toBe(400);
    expect(r.localStatus).toBe('SATISFIED');
    expect(r.steps.map(s => s.stepId)).toEqual(['wall-bars-applicability','wall-bars-area','wall-bars-provided','wall-bars-minimum','wall-bars-faces','wall-bars-maximum','wall-bars-spacing','wall-bars-ratio']);
    expect(r).not.toHaveProperty('capacity');
  });
  it('does not mix maximum base N/V with the moment-controlling interior N/V', () => {
    const r = analyzeWall(input());
    const cut = r.momentEnvelope!.governing[0].station;
    expect(cut.nKN).not.toBe(r.base!.nKN);
    expect(cut.vKN).not.toBe(r.base!.vKN);
    expect(cut).toEqual(wallStation(input(), 3));
    const off = analyzeWall(input({ includeSelfWeight: false }));
    expect(off.momentEnvelope!.governing[0].station).toEqual({ zM: 3, nKN: 600, vKN: 0, mKNm: -45 });
    expect(off.momentEnvelope!.maxAbsMomentKNm).toBe(45);
  });
  it('uses the analytic non-grid V=0 cut, not a nearby plot sample', () => {
    // Independent Python: z=2.9, M=-48.05 versus Mbase=-6, N=679.7475.
    const r = analyzeWall(input({ topHkN: -31 }));
    expect(r.momentEnvelope!.governing[0].station.zM).toBeCloseTo(2.9, 12);
    expect(r.momentEnvelope!.governing[0].station.mKNm).toBeCloseTo(-48.05, 12);
    expect(r.momentEnvelope!.governing[0].station.nKN).toBeCloseTo(679.7475, 10);
    expect(r.momentEnvelope!.governing[0].station.vKN).toBeCloseTo(0, 12);
  });
  it('does not assume an admissible V=0 candidate always governs absolute moment', () => {
    // Independent Python: interior M=-26.45 but BASE M=+42 controls |M|.
    const r = analyzeWall(input({ topHkN: -23 }));
    const interior = r.momentEnvelope!.candidates.find(c => c.kind === 'INTERIOR_V_ZERO')!;
    expect(interior.station.zM).toBeCloseTo(3.7, 12);
    expect(interior.station.mKNm).toBeCloseTo(-26.45, 12);
    expect(r.momentEnvelope!.maxAbsMomentKNm).toBe(42);
    expect(r.momentEnvelope!.governing.map(c => c.kind)).toEqual(['BASE']);
  });
  it('reports monotonic/linear moments at BASE with no fabricated interior candidate', () => {
    for (const patch of [{ topHkN: 30 }, { topHkN: -30, udlKNm: 0 }, { topHkN: 0, udlKNm: 10 }, { topHkN: -60, udlKNm: 10 }]) {
      const r = analyzeWall(input(patch));
      expect(r.momentEnvelope!.candidates.map(c => c.kind)).toEqual(['BASE', 'TOP']);
      expect(r.momentEnvelope!.governing.map(c => c.kind)).toEqual(['BASE']);
      expect(r.momentEnvelope!.allHeights).toBe(false);
    }
  });
  it('reports the constant-zero moment at ALL heights, not a unique BASE winner', () => {
    const r = analyzeWall(input({ topHkN: 0, udlKNm: 0 }));
    expect(r.momentEnvelope!.maxAbsMomentKNm).toBe(0);
    expect(r.momentEnvelope!.allHeights).toBe(true);
    expect(r.momentEnvelope!.governing.map(c => c.kind)).toEqual(['BASE', 'TOP']);
    expect(r.steps.at(-1)?.note).toContain('ALL heights');
    // N is not constant when gravity is ON, even though M is constant zero.
    expect(r.base!.nKN).not.toBe(r.top!.nKN);
  });
  it('keeps equal-|M| endpoint/interior ties and does not merge merely close values', () => {
    const P = -60 * (Math.SQRT2 - 1);
    const r = analyzeWall(input({ topHkN: P }));
    expect(r.momentEnvelope!.governing.map(c => c.kind)).toEqual(['BASE', 'INTERIOR_V_ZERO']);
    const perturbed = analyzeWall(input({ topHkN: P + 1e-7 }));
    expect(perturbed.momentEnvelope!.governing.map(c => c.kind)).toEqual(['BASE']);
    expect(perturbed.momentEnvelope!.maxAbsMomentKNm).toBeGreaterThan(0);
  });
  it('blocks invalid actions without stale candidates, independently of valid local detailing', () => {
    const i = input({ topHkN: NaN });
    const r = analyzeWall(i);
    expect(r.valid).toBe(false);
    expect(r.momentEnvelope).toBeNull();
    expect(r.stations).toEqual([]);
    expect(r.steps.map(s => s.stepId)).toEqual(['wall-applicability']);
    expect(analyzeWallBars(i, fixture.bars).providedMm2PerM).toBeCloseTo(1130.9733552923256, 9);
  });
  it('preserves distinct L/t >4 analysis and ≥4 detailing gates, and invalid bars emit no local verdict', () => {
    const boundary = input({ lengthM: 1 });
    expect(analyzeWall(boundary).valid).toBe(false);
    expect(analyzeWall(boundary).momentEnvelope).toBeNull();
    expect(analyzeWallBars(boundary, fixture.bars).available).toBe(true);
    const below = input({ lengthM: .999999 });
    expect(analyzeWallBars(below, fixture.bars).available).toBe(false);
    const bad = analyzeWallBars(input(), { ...fixture.bars, verticalSpacingMm: NaN });
    expect(bad.localStatus).toBe('UNAVAILABLE');
    expect(bad.providedMm2PerM).toBeNull();
    expect(bad.steps).toEqual([]);
  });
});
