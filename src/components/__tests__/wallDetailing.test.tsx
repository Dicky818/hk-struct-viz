import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { WallInputs } from '../../engine/wallSolver';
import { DEFAULT_WALL_BARS } from '../../engine/wallDetailing';
import { WallDetailing } from '../WallDetailing';
const wall: WallInputs = { heightM: 6, lengthM: 3, thicknessMm: 200, topHkN: 120, udlKNm: 10, topNkN: 600, includeSelfWeight: true, gammaG: 1.4 };
const render = (print = false) => renderToStaticMarkup(<WallDetailing wall={wall} bars={DEFAULT_WALL_BARS} onChange={() => {}} print={print} />);
describe('Wall detailing isolated UI', () => {
  it('provides bilingual nominal-size select, direct spacing and labelled sliders', () => {
    const html = render();
    expect(html).toContain('垂直筋直徑');
    expect(html).toContain('Vertical bar diameter (mm)');
    expect(html).toContain('Each-face centre spacing (mm)');
    expect(html).toContain('type="number"');
    expect(html.match(/type="range"/g)).toHaveLength(2);
    expect(html.match(/<option /g)).toHaveLength(10);
    expect(html).toContain('value="12" selected=""');
    expect(html).toContain('value="200"');
  });
  it('places main formula before values and workings; prints warnings and source pages', () => {
    const html = render();
    expect(html.indexOf('Main formula')).toBeLessThan(html.indexOf('Current values'));
    expect(html.indexOf('Current values')).toBeLessThan(html.indexOf('Workings and sources'));
    expect(html).toContain('1130.973');
    expect(html).toContain('565.487');
    expect(html).toContain('Cl. 9.6.1');
    expect(html).toContain('PDF p.157');
    expect(html).toContain('PDF p.158');
    expect(html).toContain('not whole-wall PASS or strength design');
    expect(html).toContain('Horizontal bars, transverse links/ties, ductility');
    expect(html).toContain('not established');
  });
  it('uses same numbers in print, expands workings, and omits interactive controls', () => {
    const html = render(true);
    expect(html).not.toContain('<details');
    expect(html).not.toContain('<input');
    expect(html).not.toContain('<select');
    expect(html).toContain('1130.973');
    expect(html).toContain('565.487');
    expect(html).toContain('400.000');
    expect(html).toContain('not whole-wall PASS or strength design');
  });
  it('displays physically infeasible layout as unavailable, never locally satisfied', () => {
    const html = renderToStaticMarkup(<WallDetailing wall={{ ...wall, thicknessMm: 24 }} bars={DEFAULT_WALL_BARS} onChange={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('Local check unavailable');
    expect(html).not.toContain('Locally satisfied');
    expect(html).not.toContain('wall-bars-minimum');
  });
  it('does not silently replace invalid imported diameter or blank spacing', () => {
    const html = renderToStaticMarkup(<WallDetailing wall={wall} bars={{ verticalDiaMm: 13, verticalSpacingMm: NaN }} onChange={() => {}} />);
    expect(html).toContain('Invalid diameter');
    expect(html).toContain('value=""');
    expect(html).toContain('Local check unavailable');
    expect(html).not.toContain('Locally satisfied');
  });
});
