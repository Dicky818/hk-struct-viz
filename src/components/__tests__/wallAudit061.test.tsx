import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fixture from '../../data/audit061/wall.json';
import { WallCheckStations, WallWorkspace, WallWorkings } from '../WallWorkspace';
import { analyzeWall, wallStation, type WallInputs } from '../../engine/wallSolver';
import { useWallStore } from '../../store/useWallStore';
const input = (patch: Partial<WallInputs> = {}): WallInputs => ({ ...fixture.inputs, ...patch });
const workspace = (patch: Partial<WallInputs> = {}) => renderToStaticMarkup(<WallWorkspace store={{ ...useWallStore.getState(), ...fixture, inputs: input(patch), error: null }} version="0.6.1" sha="audit" />);

describe('Wall audit 0.6.1 public UI/report', () => {
  it('shows the zero endpoints AND the actual interior control in the public report', () => {
    const html = workspace();
    expect(html).toContain('wall-candidate-BASE');
    expect(html).toContain('wall-candidate-TOP');
    expect(html).toContain('wall-candidate-INTERIOR_V_ZERO');
    expect(html).toContain('data-z-m="3" data-governing="true"');
    expect(html).toContain('|M|max = 45 kN·m');
    expect(html).toContain('signed M=−45 kN·m');
    expect(html).toContain('LC-1');
    expect(html).toContain('677.175');
    expect(html).toContain('754.35');
    expect(html).toContain('1130.973');
    expect(html).toContain('no whole-wall PASS');
    // Replaced stale default-only 900 kN·m example with current-input candidates.
    expect(html).not.toContain('Fixed benchmark');
    expect(html).not.toContain('Boundary sections of the current case');
  });
  it('reports the same coexistent N,V,M at the selected critical cut', () => {
    const i = input(), r = analyzeWall(i), s = wallStation(i, 3);
    const html = renderToStaticMarkup(<WallWorkings i={i} r={r} s={s} />);
    expect(html).toContain('wall-action-N">+677.175');
    expect(html).toContain('wall-action-V">0');
    expect(html).toContain('wall-action-M">−45');
    expect(html.indexOf('Equilibrium method')).toBeLessThan(html.indexOf('wall-actions'));
    expect(html.indexOf('wall-actions')).toBeLessThan(html.indexOf('Substitution'));
  });
  it('candidate report has no print:hidden container and offers exact-cut action buttons', () => {
    const r=analyzeWall(input()), onStation=vi.fn();
    const component=WallCheckStations({r,onStation});
    const html=renderToStaticMarkup(component);
    expect(html).toContain('data-testid="wall-moment-candidates"');
    expect(html).not.toContain('class="wall-card wall-example print:hidden"');
    expect(html.match(/Select cut/g)).toHaveLength(3);
    expect(r.momentEnvelope!.candidates.map(c=>c.station.zM)).toEqual([0,6,3]);
    expect(html.indexOf('dM/dz')).toBeLessThan(html.indexOf('<table>'));
    expect(html.indexOf('<table>')).toBeLessThan(html.indexOf('wall-governing-summary'));
  });
  it('retains the independent detailing card at L/t=4 while blocking action analysis', () => {
    const html=workspace({lengthM:1});
    expect(html).toContain('wall-blocked');
    expect(html).toContain('wall-independent-detailing');
    expect(html).toContain('wall-detailing');
    expect(html).toContain('1130.973');
    expect(html).not.toContain('wall-moment-candidates');
    expect(html).not.toContain('wall-actions');
    expect(html).toContain('not whole-wall PASS or strength design');
  });
  it('suppresses stale demand for invalid actions without inventing a capacity result', () => {
    const html=workspace({topHkN:NaN});
    expect(html).toContain('wall-blocked');
    expect(html).not.toContain('wall-moment-candidates');
    expect(html).not.toContain('wall-actions');
    expect(html).toContain('wall-detailing');
    expect(html).toContain('1130.973');
    expect(html).not.toContain('Utilization');
  });
  it('displays ALL heights for a constant zero moment and all tied controls otherwise', () => {
    expect(workspace({topHkN:0,udlKNm:0})).toContain('All heights have M=0; no unique governing cut');
    expect(workspace({topHkN:-60*(Math.SQRT2-1)})).toContain('Tied governing cuts');
  });
});
