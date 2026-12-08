import { describe, expect, it } from 'vitest';
import { analyzeWall, DEFAULT_WALL, wallStation, type WallInputs } from '../wallSolver';

const input = (patch: Partial<WallInputs> = {}): WallInputs => ({ ...DEFAULT_WALL, ...patch });
// Independently checked with Python arithmetic; no expected value comes from solver calls.
const manual = [
  { zM: 0, nKN: 754.35, vKN: 180, mKNm: 900 },
  { zM: 1.5, nKN: 715.7625, vKN: 165, mKNm: 641.25 },
  { zM: 3, nKN: 677.175, vKN: 150, mKNm: 405 },
  { zM: 4.5, nKN: 638.5875, vKN: 135, mKNm: 191.25 },
  { zM: 6, nKN: 600, vKN: 120, mKNm: 0 },
];

describe('wallSolver — isolated fixed-base free-top full-section demand', () => {
  it('exports exactly the specified default input properties', () => {
    expect(DEFAULT_WALL).toEqual({ heightM: 6, lengthM: 3, thicknessMm: 250, topHkN: 120, udlKNm: 10, topNkN: 600, includeSelfWeight: true, gammaG: 1.4 });
  });
  it('matches the independent base/top benchmark and mm-to-m characteristic line weight', () => {
    const r = analyzeWall(input());
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.areaM2).toBe(0.75);
    expect(r.weightKNm).toBe(18.375);
    expect(r.base?.nKN).toBeCloseTo(754.35, 10);
    expect(r.base?.vKN).toBe(180);
    expect(r.base?.mKNm).toBe(900);
    expect(r.top).toEqual(manual[4]);
    // Interior immediately below top loads; do not incorrectly set top shear to zero.
    expect(r.top?.vKN).toBe(120);
    expect(r.top?.nKN).toBe(600);
  });
  it.each(manual)('matches independently fixed station values at z=$zM m', expected => {
    const s = wallStation(input(), expected.zM);
    expect(s.zM).toBe(expected.zM);
    expect(s.nKN).toBeCloseTo(expected.nKN, 10);
    expect(s.vKN).toBeCloseTo(expected.vKN, 10);
    expect(s.mKNm).toBeCloseTo(expected.mKNm, 10);
  });
  it('samples ordered endpoints and keeps station values consistent', () => {
    const r = analyzeWall(input());
    expect(r.stations).toHaveLength(41);
    expect(r.base).toBe(r.stations[0]);
    expect(r.top).toBe(r.stations.at(-1));
    r.stations.forEach((s, j) => {
      expect(s).toEqual(wallStation(input(), s.zM));
      if (j) expect(s.zM).toBeGreaterThan(r.stations[j - 1].zM);
    });
  });
  it('preserves signed lateral reversal without changing axial demand', () => {
    const r = analyzeWall(input({ topHkN: -120, udlKNm: -10 }));
    expect(r.base?.vKN).toBe(-180);
    expect(r.base?.mKNm).toBe(-900);
    expect(r.top?.vKN).toBe(-120);
    expect(r.base?.nKN).toBeCloseTo(754.35, 10);
  });
  it('retains cancellation and interior negative moment despite zero base moment', () => {
    const i = input({ topHkN: -30, udlKNm: 10 });
    const r = analyzeWall(i);
    expect(r.base?.vKN).toBe(30);
    expect(r.base?.mKNm).toBe(0);
    expect(wallStation(i, 1).mKNm).toBe(-25);
    expect(wallStation(i, 3)).toMatchObject({ vKN: 0, mKNm: -45 });
    expect(wallStation(i, 5)).toMatchObject({ vKN: -20, mKNm: -25 });
    expect(r.top?.vKN).toBe(-30);
  });
  it('adds non-grid interior shear zero and moment zero stations', () => {
    const r = analyzeWall(input({ topHkN: -23, udlKNm: 10 }));
    expect(r.stations.some(s => Math.abs(s.zM - 3.7) < 1e-12 && Math.abs(s.vKN) < 1e-12)).toBe(true);
    expect(r.stations.some(s => Math.abs(s.zM - 1.4) < 1e-12 && Math.abs(s.mKNm) < 1e-12)).toBe(true);
  });
  it('accepts explicit zero loads, including zero axial and gammaG', () => {
    const r = analyzeWall(input({ topHkN: 0, udlKNm: 0, topNkN: 0, gammaG: 0 }));
    expect(r.valid).toBe(true);
    expect(r.base).toEqual({ zM: 0, nKN: 0, vKN: 0, mKNm: 0 });
    expect(r.weightKNm).toBe(18.375);
  });
  it('accepts signed axial tension without silently treating it as missing', () => {
    expect(wallStation(input({ topNkN: -600, includeSelfWeight: false }), 0).nKN).toBe(-600);
  });
  it('self-weight toggle changes only N, leaving characteristic weight intact', () => {
    const r = analyzeWall(input({ includeSelfWeight: false }));
    expect(r.weightKNm).toBe(18.375);
    expect(r.stations.every(s => s.nKN === 600)).toBe(true);
    expect(r.base).toEqual({ zM: 0, nKN: 600, vKN: 180, mKNm: 900 });
  });
  it('applies gammaG once to self-weight, never to already factored actions', () => {
    const r = analyzeWall(input({ gammaG: 2 }));
    expect(r.base?.nKN).toBe(820.5);
    expect(r.base?.vKN).toBe(180);
    expect(r.base?.mKNm).toBe(900);
    expect(r.top?.nKN).toBe(600);
    expect(analyzeWall(input({ gammaG: 2, includeSelfWeight: false })).base?.nKN).toBe(600);
  });
  it('uses full section length for area, not a one-metre wall strip', () => {
    const r = analyzeWall(input({ lengthM: 6 }));
    expect(r.areaM2).toBe(1.5);
    expect(r.weightKNm).toBe(36.75);
    expect(r.base?.nKN).toBeCloseTo(908.7, 10);
    expect(r.base?.mKNm).toBe(900);
  });
  it('satisfies vertical and horizontal equilibrium with independent reaction values', () => {
    const r = analyzeWall(input());
    expect(Math.abs(r.base!.nKN - 754.35)).toBeLessThan(1e-4);
    expect(Math.abs(r.base!.vKN - 180)).toBeLessThan(1e-4);
    expect(Math.abs(r.base!.mKNm - 900)).toBeLessThan(1e-4);
  });
  it.each([0.7, 2.3, 4.1, 5.7])('satisfies V=-dM/dz, dV/dz=-q and dN/dz=-factored gravity at z=%s', z => {
    const i = input({ topHkN: -30 });
    const h = 1e-4;
    const left = wallStation(i, z - h);
    const right = wallStation(i, z + h);
    const at = wallStation(i, z);
    expect(-(right.mKNm - left.mKNm) / (2 * h)).toBeCloseTo(at.vKN, 7);
    expect((right.vKN - left.vKN) / (2 * h)).toBeCloseTo(-10, 7);
    expect((right.nKN - left.nKN) / (2 * h)).toBeCloseTo(-25.725, 7);
  });
});

describe('wallSolver — validation, actual CoP wall applicability and scope', () => {
  it.each([
    ['heightM', 0], ['heightM', -6], ['heightM', NaN], ['lengthM', 0],
    ['lengthM', Infinity], ['thicknessMm', 0], ['thicknessMm', -250],
    ['topHkN', NaN], ['udlKNm', Infinity], ['topNkN', -Infinity],
    ['gammaG', -1], ['gammaG', NaN], ['includeSelfWeight', 1],
    ['heightM', '6'], ['topHkN', '120'],
  ])('rejects invalid %s=%s instead of calculating', (key, value) => {
    const i = { ...input(), [key]: value } as WallInputs;
    const r = analyzeWall(i);
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.stations).toEqual([]);
    expect(r.base).toBeNull();
    expect(r.top).toBeNull();
    expect(() => wallStation(i, 0)).toThrow(RangeError);
  });
  it.each(Object.keys(DEFAULT_WALL))('rejects missing %s without defaults or zero substitution', key => {
    const i = { ...input() };
    delete (i as unknown as Record<string, unknown>)[key];
    expect(analyzeWall(i).valid).toBe(false);
    expect(() => wallStation(i, 0)).toThrow(RangeError);
  });
  it('rejects null runtime input safely', () => {
    expect(analyzeWall(null as unknown as WallInputs).valid).toBe(false);
    expect(() => wallStation(null as unknown as WallInputs, 0)).toThrow(RangeError);
  });
  it.each([-0.001, 6.001, NaN, Infinity])('rejects out-of-domain z=%s without clamping', z => {
    expect(() => wallStation(input(), z)).toThrow(RangeError);
  });
  it.each([0.999999, 1])('rejects nonwall/boundary length %s for thickness 250 mm', lengthM => {
    const r = analyzeWall(input({ lengthM }));
    expect(r.valid).toBe(false);
    expect(r.geometryCheck.status).toBe('NOT_WALL');
    expect(r.geometryCheck.minimumExclusive).toBe(4);
    expect(r.errors.join(' ')).toContain('strictly greater than 4');
  });
  it('allows strictly above four without rounding the classification', () => {
    const r = analyzeWall(input({ lengthM: 1.000001 }));
    expect(r.valid).toBe(true);
    expect(r.geometryCheck.status).toBe('APPLICABLE');
    expect(r.geometryCheck.lengthThicknessRatio).toBe(4.000004);
  });
  it('invalid geometry is not misreported as a column classification', () => {
    const r = analyzeWall(input({ thicknessMm: 0 }));
    expect(r.geometryCheck.status).toBe('INVALID_GEOMETRY');
    expect(r.geometryCheck.lengthThicknessRatio).toBeNull();
    expect(r.areaM2).toBe(0);
    expect(r.weightKNm).toBe(0);
  });
  it('rejects finite inputs whose action arithmetic overflows', () => {
    const r = analyzeWall(input({ topHkN: Number.MAX_VALUE }));
    expect(r.valid).toBe(false);
    expect(r.base).toBeNull();
    expect(r.errors.join(' ')).toContain('finite numerical range');
    expect(() => wallStation(input({ topHkN: Number.MAX_VALUE }), 0)).toThrow(RangeError);
  });
  it('rejects geometry overflow and underflow instead of leaking NaN/Infinity', () => {
    for (const i of [input({ lengthM: Number.MAX_VALUE, thicknessMm: Number.MAX_VALUE }), input({ thicknessMm: Number.MIN_VALUE })]) {
      const r = analyzeWall(i);
      expect(r.valid).toBe(false);
      expect(r.geometryCheck.status).toBe('INVALID_GEOMETRY');
      expect(r.base).toBeNull();
    }
  });
  it('records exact definition, statics and global-allocation authority without false capacity PASS', () => {
    const r = analyzeWall(input());
    expect(r.geometryCheck.copSource).toMatchObject({ clause: '1.4.4', printedPage: 3, pdfPage: 17 });
    const m = r.steps.find(s => s.stepId === 'wall-base-m')!;
    expect(m.copSource).toMatchObject({ clause: '6.2.2.2(d)', printedPage: 86, pdfPage: 100 });
    expect(m.sourceKind).toBe('MECHANICS');
    expect(m.value).toBe(900);
    expect(m.formulaLatex).toBe('M(z)=P(H-z)+q(H-z)^2/2');
    expect(r.steps.find(s => s.stepId === 'wall-global-allocation')?.copSource).toMatchObject({ clause: '5.4', printedPage: 43, pdfPage: 57 });
    expect(r.steps.every(s => ['INFO', 'WARN'].includes(s.status))).toBe(true);
    expect(r.scope.join(' ')).toContain('No global capacity PASS');
    expect(r.scope.join(' ')).toContain('concrete grade and plain-wall applicability are missing');
    expect(r.steps.some(s => s.copSource?.clause === '6.2.2.4')).toBe(false);
  });
  it('does not mutate the supplied input snapshot', () => {
    const i = Object.freeze(input());
    const snapshot = { ...i };
    analyzeWall(i);
    wallStation(i, 2);
    expect(i).toEqual(snapshot);
  });
});
