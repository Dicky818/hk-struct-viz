import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { StairVisuals } from '../StairVisuals';
import { analyzeStair, DEFAULT_STAIR } from '../../engine/stairSolver';
import type { StairInputs, StairResult } from '../../engine/stairSolver';

// Presentation-only fixture: deliberately isolates plot geometry from design formulae.
vi.mock('../../engine/stairSolver', async importOriginal => ({
  ...await importOriginal<typeof import('../../engine/stairSolver')>(),
  stairStation: (r: { spanM: number; wULS: number }, xM: number) => {
    if (xM < 0 || xM > r.spanM) throw new RangeError('Station outside strict effective span');
    const verticalKN = r.wULS * (r.spanM / 2 - xM);
    return { xM, mKNm: r.wULS * xM * (r.spanM - xM) / 2, vKN: verticalKN * .8, nKN: verticalKN * .6, verticalKN };
  },
}));
const inputs: StairInputs = {
  steps: 12, riseMm: 175, goingMm: 300, widthM: 1.2, waistMm: 150,
  supportLeftMm: 250, supportRightMm: 400, coverMm: 25, barDiaMm: 12,
  barSpacingMm: 150, fcu: 30, finishesKPa: 1, imposedKPa: 3, includeSelfWeight: true,
};
const result = {
  runM: 3.6, spanM: 3.4, cos: .8, sin: .6, riseM: 2.1, offsetM: .07,
  wULS: 10, reactionKN: 17, maxMoment: 14.45, valid: true,
} as StairResult;
const render = (r = result, xM = 1.7, modelInputs = inputs) => renderToStaticMarkup(<StairVisuals inputs={modelInputs} result={r} xM={xM} onStation={() => {}} />);
const curve = (html: string, key: string) => html.match(new RegExp(`data-testid="stair-curve-${key}" d="([^"]*)"`))?.[1];

describe('StairVisuals presentation', () => {
  it('server renders stepped SVG with pin/roller, accessible selection and physical dimensions', () => {
    const html = render();
    expect(html).toContain('data-renderer="svg"');
    expect(html).toContain('data-testid="stair-stepped-outline"');
    expect(html).toContain('data-testid="stair-support-pin"');
    expect(html).toContain('data-testid="stair-support-roller"');
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuenow="1.7"');
    expect(html).toContain('Physical run C = 3.60 m');
    expect(html).toContain('floor rise = 2.10 m');
    expect(html).toContain('150 mm normal to slope');
    expect(html).not.toContain('<canvas');
  });
  it('synchronizes all diagram cuts and adds the unequal support offset exactly once', () => {
    const html = render(result, 1);
    expect(html).toContain('data-world-x-m="1.07"');
    expect(html).toContain('upper support X = 3.47 m');
    expect(html).toContain('Unequal bearing widths can give unequal end offsets');
    const cuts = [...html.matchAll(/data-testid="stair-cut-[^"]+"[^>]*x1="([^"]+)"[^>]*x2="([^"]+)"/g)];
    expect(cuts).toHaveLength(3);
    expect(new Set(cuts.map(m => m[1])).size).toBe(1);
    expect(cuts.every(m => m[1] === m[2])).toBe(true);
  });
  it('plots sagging downward, local shear upward and labels compression sign', () => {
    const html = render();
    expect(html).toContain('data-positive-direction="down"');
    expect(html).toContain('+ compression ↑ / − tension');
    expect(html).toContain('V_local is local to the inclined flight, not vertical shear');
    const points = [...(curve(html, 'mKNm') ?? '').matchAll(/[ML]([\d.]+),([\d.]+)/g)];
    expect(Number(points[50][2])).toBeGreaterThan(102);
    expect(curve(html, 'vKN')?.startsWith('M42,46')).toBe(true);
    expect(curve(html, 'nKN')?.startsWith('M42,46')).toBe(true);
    expect(html).toContain('All actions are per 1 m strip, not full stair width');
    expect(html).toContain('no capacity, deflection or heatmap');
  });
  it('does not invent actions for a zero-load model', () => {
    const html = render({ ...result, wULS: 0, reactionKN: 0, maxMoment: 0 });
    for (const key of ['mKNm', 'vKN', 'nKN']) expect(curve(html, key)?.startsWith('M42,102')).toBe(true);
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('Infinity');
  });
  it('centres physical beds at 0 and C and fits complete large unequal bearing extents', () => {
    const model = { ...inputs, supportLeftMm: 3000, supportRightMm: 1200 };
    const html = render(result, 1, model);
    const beds = [...html.matchAll(/data-testid="stair-physical-bearing-(\d)" data-centre-x-m="([^"]+)" data-start-x-m="([^"]+)" data-end-x-m="([^"]+)" x="([^"]+)" y="([^"]+)" width="([^"]+)"/g)];
    expect(beds).toHaveLength(2);
    expect(beds.map(b => Number(b[2]))).toEqual([0, 3.5999999999999996]);
    expect(Number(beds[0][3])).toBe(-1.5);
    expect(Number(beds[0][4])).toBe(1.5);
    expect(Number(beds[1][3])).toBeCloseTo(3);
    expect(Number(beds[1][4])).toBeCloseTo(4.2);
    for (const b of beds) {
      expect(Number(b[5])).toBeGreaterThanOrEqual(0);
      expect(Number(b[5]) + Number(b[7])).toBeLessThan(620);
    }
    expect(html).toContain('data-world-x-m="1.07"');
  });
  it('never overshoots the strict solver endpoint for typed decimal geometry', () => {
    const exactModel = { ...DEFAULT_STAIR, steps: 12, goingMm: 150.01 };
    const exactResult = analyzeStair(exactModel);
    expect(exactResult.valid).toBe(true);
    expect(() => render(exactResult, exactResult.spanM, exactModel)).not.toThrow();
    const cases = Array.from({ length: 1000 }, (_, i) => ({ ...inputs, goingMm: 150.03 + i / 100 }));
    const model = cases.find(i => {
      const r = analyzeStair(i);
      return r.valid && r.spanM * 100 / 100 > r.spanM;
    });
    expect(model).toBeDefined();
    const r = analyzeStair(model!);
    expect(() => render(r, r.spanM, model!)).not.toThrow();
    expect(render(r, r.spanM, model!)).toContain(`data-x-m="${r.spanM}"`);
  });
  it('uses a Three.js object name, never a dashed DOM test prop, for the WebGL cut plane', () => {
    const source = readFileSync(new URL('../StairVisuals.tsx', import.meta.url), 'utf8');
    expect(source).toContain('<mesh name="stair-cut-plane"');
    expect(source).not.toMatch(/<mesh\b[^>]*data-testid=/);
    expect(render()).toContain('data-testid="stair-schematic-cut"');
  });
  it('suppresses invalid models, clamps x and leaves supplied objects untouched', () => {
    const before = JSON.stringify({ inputs, result });
    expect(render(result, 9)).toContain('data-x-m="3.4"');
    expect(JSON.stringify({ inputs, result })).toBe(before);
    const html = render({ ...result, valid: false });
    expect(html).toContain('data-testid="stair-visuals-invalid"');
    expect(html).not.toContain('stair-diagram-mKNm');
  });
});
