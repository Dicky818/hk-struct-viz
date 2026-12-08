import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeStair, DEFAULT_STAIR, stairStation, type StairInputs } from '../../engine/stairSolver';
import { StairWorkspace, validateStairWorkspaceInputs } from '../StairWorkspace';
import { STAIR_FIELDS } from '../../store/useStairStore';

const context = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('../../store/useStairStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useStairStore')>();
  return { ...actual, useStairStore: () => context.state };
});
vi.mock('../StairVisuals', () => ({
  StairVisuals: ({ xM }: { xM: number }) => <div data-testid="stair-visuals" data-x-m={xM}>Visual model &amp; plots</div>,
}));
const render = () => renderToStaticMarkup(<StairWorkspace version="0.7.0" sha="workspace-test" />);
const setInputs = (patch: Partial<StairInputs>) => { context.state.inputs = { ...DEFAULT_STAIR, ...patch }; };

beforeEach(() => {
  context.state = { inputs: { ...DEFAULT_STAIR }, stationRatio: .25, error: null, update: vi.fn(), setStationRatio: vi.fn(), reset: vi.fn() };
});

describe('stair workspace input validation', () => {
  it('accepts the standard example independently of the solver', () => {
    expect(validateStairWorkspaceInputs(DEFAULT_STAIR)).toEqual([]);
  });
  it('rejects missing, nonfinite, unsupported and out-of-range values', () => {
    expect(validateStairWorkspaceInputs(null)).not.toEqual([]);
    expect(validateStairWorkspaceInputs({})).not.toEqual([]);
    for (const patch of [{ widthM: NaN }, { riseMm: Infinity }, { steps: 12.5 }, { barDiaMm: 14 }, { fcu: 55 }, { imposedKPa: -1 }, { includeSelfWeight: 'yes' }]) {
      expect(validateStairWorkspaceInputs({ ...DEFAULT_STAIR, ...patch })).not.toEqual([]);
    }
  });
  it('preserves a deliberately entered zero live load and decimal geometry', () => {
    expect(validateStairWorkspaceInputs({ ...DEFAULT_STAIR, imposedKPa: 0, goingMm: 300.25 })).toEqual([]);
  });
});

describe('stair workspace public UI and A4 report', () => {
  it('shows all numeric input hooks with selects for standard grades and bars', () => {
    const html = render();
    for (const key of Object.keys(STAIR_FIELDS)) expect(html).toContain(`data-testid="stair-input-${key}"`);
    expect(html).toContain('value="100">C100');
    expect(html).toContain('value="50">T50');
    expect(html).toContain('value="150.00"');
    expect(html).toContain('data-testid="stair-input-steps"');
    expect(html).toContain('Q = 4 is an input');
    expect(html).toContain('No global PASS');
  });
  it('uses one analyzed-result station for M/V/N and the visuals', () => {
    const result = analyzeStair(DEFAULT_STAIR);
    const station = stairStation(result, result.spanM * .25);
    const html = render();
    expect(html).toContain(`data-testid="stair-same-station" data-x-m="${station.xM}"`);
    for (const [symbol, value] of [['M', station.mKNm], ['V', station.vKN], ['N', station.nKN]] as const) {
      expect(html).toContain(`data-testid="stair-action-${symbol}" data-value="${value}"`);
    }
    expect(html).toContain(`data-testid="stair-visuals" data-x-m="${station.xM}"`);
    expect(html).toContain('kN·m/m');
    expect(html).toContain('Horizontal x from lower effective support');
    expect(html).toContain('+N = compression');
  });
  it('independently reproduces signed lower/upper quarter-point actions and the same-face formula', () => {
    // Independently recomputed in Python from 24.5[t/cos(theta)+r/2], 1.4G+1.6Q and equilibrium.
    const expected = { x: .9, m: 21.921288992831, v: 14.523701434782, n: 7.261850717391 };
    const result = analyzeStair(DEFAULT_STAIR);
    const lower = stairStation(result, expected.x);
    expect(lower.mKNm).toBeCloseTo(expected.m, 8);
    expect(lower.vKN).toBeCloseTo(expected.v, 8);
    expect(lower.nKN).toBeCloseTo(expected.n, 8);
    let html = render();
    expect(html).toContain('N = +Fᵥ sin θ');
    expect(html).not.toContain('N = −Fᵥ sin θ');
    expect(html).toContain('>+7.262</dd>');
    context.state.stationRatio = .75;
    html = render();
    expect(html).toContain('>−7.262</dd>');
    expect(html.indexOf('stair-station-formula')).toBeLessThan(html.indexOf('data-testid="stair-actions"'));
    expect(html).toContain('data-testid="stair-station-input"');
  });
  it('prints every engine warning and meaningful local assessment/step statuses', () => {
    for (const patch of [{ imposedKPa: 2 }, { includeSelfWeight: false }, { supportLeftMm: 300 }, { widthM: .5 }, { barSpacingMm: 500 }]) {
      setInputs(patch);
      const result = analyzeStair({ ...DEFAULT_STAIR, ...patch });
      const html = render();
      expect(html).toContain('data-testid="stair-warnings"');
      expect(html).toContain(`data-testid="stair-flexure-status" data-status="${result.flexureStatus}"`);
      for (const step of result.steps) expect(html).toContain(`data-testid="stair-step-${step.id}" data-status="${step.status}"`);
      for (const warning of result.warnings) {
        const escaped = warning.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
        expect(html).toContain(escaped);
      }
    }
    setInputs({ widthM: .5 });
    expect(render()).toContain('FLEXURE NOT ASSESSED');
    setInputs({ barSpacingMm: 500 });
    expect(render()).toContain('LOCAL FAIL');
  });
  it('keeps every engine step and source in formula → values → derivation order', () => {
    const result = analyzeStair(DEFAULT_STAIR);
    const html = render();
    expect(html).toContain('stair-print-inputs');
    expect(html).toContain('HKStructViz v0.7.0');
    for (const step of result.steps) {
      const formula = html.indexOf(`data-testid="stair-formula-${step.id}"`);
      const value = html.indexOf(`data-testid="stair-value-${step.id}"`);
      const source = html.indexOf(`data-testid="stair-source-${step.id}"`);
      expect(formula).toBeGreaterThan(-1);
      expect(value).toBeGreaterThan(formula);
      expect(source).toBeGreaterThan(value);
      if (step.url) expect(html).toContain(`href="${step.url.replaceAll('&', '&amp;')}"`);
    }
  });
  it('removes all stale results and geometry after a rejected payload', () => {
    context.state.error = 'Rejected stair project';
    const html = render();
    expect(html).toContain('stair-blocked');
    expect(html).toContain('Rejected stair project');
    expect(html).toContain('stair-error-reset');
    for (const hook of ['stair-actions', 'stair-workings', 'stair-visuals', 'stair-print-inputs']) expect(html).not.toContain(`data-testid="${hook}"`);
    expect(html).toContain('This report contains no valid analysis results');
  });
  it('blocks independently invalid inputs, invalid geometry and invalid stations', () => {
    setInputs({ widthM: NaN });
    expect(render()).toContain('stair-blocked');
    expect(render()).not.toContain('data-testid="stair-actions"');
    setInputs({ waistMm: 80, coverMm: 100 });
    expect(render()).toContain('stair-blocked');
    expect(render()).not.toContain('data-testid="stair-workings"');
    setInputs({});
    context.state.stationRatio = Infinity;
    expect(render()).toContain('Invalid station ratio');
    expect(render()).not.toContain('data-testid="stair-visuals"');
  });
  it('keeps self-weight OFF explicit in the printed snapshot', () => {
    setInputs({ includeSelfWeight: false });
    const html = render();
    expect(html).toContain('Self-weight</dt><dd>OFF');
    expect(html).toContain('data-testid="stair-actions"');
  });
});
