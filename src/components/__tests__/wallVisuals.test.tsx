import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WallVisuals } from '../WallVisuals';
import { analyzeWall } from '../../engine/wallSolver';
import type { WallInputs, WallResult, WallStation } from '../../engine/wallSolver';

const inputs: WallInputs = {
  heightM: 4, lengthM: 2, thicknessMm: 200, topHkN: 2, udlKNm: 1,
  topNkN: 0, includeSelfWeight: false, gammaG: 1.4,
};
// Presentation fixtures intentionally independent of solver formulae.
const stations: WallStation[] = [
  { zM: 0, nKN: 7, vKN: 6, mKNm: 12 },
  { zM: 2, nKN: 5, vKN: 4, mKNm: 3 },
  { zM: 4, nKN: 0, vKN: 2, mKNm: 0 },
];
const makeResult = (points = stations): WallResult => ({
  ...analyzeWall(inputs),
  stations: points, base: points[0], top: points[points.length - 1],
});
const render = (result = makeResult(), station = stations[1]) => renderToStaticMarkup(
  <WallVisuals inputs={inputs} result={result} station={station} onStation={() => {}} />,
);
const curve = (html: string, key: string) => html.match(new RegExp(`data-testid="wall-curve-${key}" d="([^"]*)"`))?.[1];

describe('WallVisuals shared station presentation', () => {
  it('server renders an explicit SVG fallback and accessible common section controls', () => {
    const html = render();
    expect(html).toContain('data-renderer="svg"');
    expect(html).toContain('data-testid="wall-schematic"');
    expect(html).toContain('Wall elevation and plan');
    expect(html).toContain('data-testid="wall-station-slider"');
    expect(html).toContain('type="range" min="0" max="4"');
    expect(html).toContain('aria-label="截面高度 Section elevation (m)"');
    expect(html).not.toContain('<canvas');
  });

  it('uses the supplied common station for all readings and horizontal diagram cuts', () => {
    const html = render();
    for (const key of ['mKNm', 'vKN', 'nKN']) {
      expect(html).toContain(`data-testid="wall-diagram-${key}" data-z-m="2"`);
    }
    const cuts = [...html.matchAll(/data-testid="wall-cut-[^"]+"[^>]*y1="([^"]+)"[^>]*y2="([^"]+)"/g)];
    expect(cuts).toHaveLength(3);
    expect(new Set(cuts.map(match => match[1])).size).toBe(1);
    expect(cuts.every(match => match[1] === match[2])).toBe(true);
    for (const reading of ['+3.00 kN·m', '+4.00 kN', '+5.00 kN', '2.000 m']) expect(html).toContain(reading);
    expect(html).toContain('−dM/dz = V');
    expect(html).toContain('+N 壓力 Compression');
  });

  it('plots positive and negative actions on opposite sides of the zero axis without changing sign', () => {
    const positive = render();
    const neg = stations.map(s => ({ ...s, mKNm: -s.mKNm, vKN: -s.vKN, nKN: -s.nKN }));
    const negative = render(makeResult(neg), neg[1]);
    for (const key of ['mKNm', 'vKN', 'nKN']) {
      expect(curve(positive, key)?.startsWith('M222,270')).toBe(true);
      expect(curve(negative, key)?.startsWith('M38,270')).toBe(true);
    }
    expect(negative).toContain('-3.00 kN·m');
    expect(negative).toContain('-5.00 kN');
  });

  it('handles unloaded actions without NaN, arbitrary minimum action or capacity zones', () => {
    const zero = stations.map(s => ({ ...s, mKNm: 0, vKN: 0, nKN: 0 }));
    const html = render(makeResult(zero), zero[1]);
    for (const key of ['mKNm', 'vKN', 'nKN']) {
      expect(curve(html, key)?.startsWith('M130,270')).toBe(true);
    }
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('Infinity');
    expect(html).not.toContain('Mu');
    expect(html).not.toContain('Utilization');
    expect(html).toContain('no bar layout, deformation or capacity plotted');
  });

  it('suppresses stale actions for an invalid result and preserves input/result objects', () => {
    const result = makeResult();
    const before = JSON.stringify({ inputs, result });
    render(result);
    expect(JSON.stringify({ inputs, result })).toBe(before);
    const html = render({ ...result, valid: false, errors: ['Invalid height'] });
    expect(html).toContain('role="alert"');
    expect(html).toContain('Invalid height');
    expect(html).not.toContain('wall-reading-m');
    expect(html).not.toContain('wall-diagram-mKNm');
  });
});
