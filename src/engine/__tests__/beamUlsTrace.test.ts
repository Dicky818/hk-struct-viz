import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { analyzeBeam, HK_BEAM_PRESETS } from '../beamSolver';
import { evaluateBeamUlsSpan } from '../beamLoadTrace';
import type { BeamInputs, BeamLoadCase } from '../../types/structural';

const lc: BeamLoadCase = { id: 'ULS', name: 'Custom actual case 自訂工況', enabled: true, gammaG: 1.4, gammaGMin: 1, gammaQ: 1.6, patternMode: 'all-spans', extraUdl_kNm: 0, extraPoint_kN: 0, axialScale: 1.4 };
const input = (patch: Partial<BeamInputs> = {}): BeamInputs => ({ ...HK_BEAM_PRESETS.residential.inputs,
  supportType: 'simply-supported', spanM: 9, leftSupport: 'pinned', rightSupport: 'roller',
  includeSelfWeight: false, gkExtra: 5, qk: 3, tdlGkPeak: 0, tdlQkPeak: 0,
  pointLoadGk: 0, pointLoadQk: 0, redistributionPct: 0, loadCases: [lc], activeLoadCaseId: 'envelope', ...patch });
const trace = (p: Partial<BeamInputs> = {}) => analyzeBeam(input(p));

describe('ULS factored case traces / analytical extrema', () => {
  it('shows SS example with included weight and no fictitious zero hogging location', () => {
    const r = trace({ sectionType: 't-beam', flangeWidthMode: 'manual', flangeWidthMm: 3300, selfWeightFlangeWidthMm: 3300,
      widthMm: 300, depthMm: 750, flangeThicknessMm: 160, includeSelfWeight: true });
    const c = r.loadCaseResults[0], t = c.ulsTrace!;
    expect(r.selfWeight_kNm).toBeCloseTo(17.2725, 8);
    expect(t.spans[0].totalUdl_kNm).toBeCloseTo(35.9815, 8);
    expect(t.spans[0].appliedSelfWeight_kNm + t.spans[0].extraPermanent_kNm + t.spans[0].imposed_kNm).toBeCloseTo(35.9815, 8);
    expect(t.extrema.sagging?.value).toBeCloseTo(364.3126875, 7);
    expect(t.extrema.sagging?.xM).toBeCloseTo(4.5, 8);
    expect(t.extrema.shear?.absoluteValue).toBeCloseTo(161.91675, 7);
    expect(t.extrema.hogging).toBeNull();
    expect(c.maxHogging_kNm).toBe(0);
    const groups = r.steps.find(s => s.stepId === 'beam.load.uls')!.workingGroups!;
    expect(groups.some(g => g.id.endsWith('ss-check'))).toBe(true);
    expect(groups.flatMap(g => g.lines).join(' ')).toContain('35.9815');
  });

  it('keeps patterned UDL, TDL and point loads separate with actual factors and excludes disabled cases', () => {
    const r = trace({ supportType: 'continuous', spanCount: 3, spanMode: 'unequal', spanLengthsM: [4, 5, 6],
      includeSelfWeight: true, tdlGkPeak: 2, tdlQkPeak: 3, pointLoadGk: 7, pointLoadQk: 9, pointLoadPosM: 6.17,
      loadCases: [{ ...lc, patternMode: 'odd-spans', extraUdl_kNm: -2, extraPoint_kN: 4 }, { ...lc, id: 'disabled', enabled: false }] });
    expect(r.loadCaseResults).toHaveLength(1);
    const t = r.loadCaseResults[0].ulsTrace!;
    const sw = r.selfWeight_kNm;
    expect(t.spans.map(s => s.totalUdl_kNm)).toEqual([1.4 * (sw + 5) + 1.6 * 3 - 2, sw + 5 - 2, 1.4 * (sw + 5) + 1.6 * 3 - 2]);
    t.spans.forEach((s, i) => expect(s.tdlPeak_kNm).toBeCloseTo([7.6, 2, 7.6][i], 10));
    expect(t.spans[1].point_kN).toBe(11);
    expect(t.spans[1].pointLocalXM).toBeCloseTo(2.17, 10);
    expect(r.reactions_kN.reduce((a, b) => a + b, 0)).toBeCloseTo(t.spans.reduce((a, s) => a + s.totalVerticalLoad_kN, 0), 8);
  });

  it('captures off-grid point maximum and exact left/right shear jump without diagram mismatch', () => {
    const r = trace({ gkExtra: 0, qk: 0, pointLoadGk: 13, pointLoadPosM: 3.127 });
    const c = r.loadCaseResults[0], t = c.ulsTrace!;
    expect(t.extrema.sagging?.xM).toBeCloseTo(3.127, 10);
    const atP = c.stations.filter(s => Math.abs(s.x - 3.127) < 1e-9);
    expect(Math.max(...atP.map(s => s.V)) - Math.min(...atP.map(s => s.V))).toBeCloseTo(18.2, 8);
    expect(Math.max(...r.stations.map(s => s.M_envMax))).toBeCloseTo(c.maxSagging_kNm, 9);
    expect(Math.max(...r.stations.map(s => Math.abs(s.V)))).toBeCloseTo(c.maxShear_kN, 9);
  });

  it('captures positive and negative interior reaction jumps and shared multi-case grid', () => {
    const r = trace({ supportType: 'continuous', spanCount: 2, spanMode: 'unequal', spanLengthsM: [4, 6], gkExtra: 0, qk: 0,
      pointLoadGk: 0, loadCases: [{ ...lc, extraUdl_kNm: 10 }, { ...lc, id: 'up', extraUdl_kNm: -10 }] });
    for (const c of r.loadCaseResults) {
      const atSupport = c.stations.filter(s => Math.abs(s.x - 4) < 1e-9);
      const left = atSupport[0].V, right = atSupport[atSupport.length - 1].V;
      expect(right - left).toBeCloseTo(c.reactions_kN[1], 8);
      expect(c.maxShear_kN).toBeCloseTo(Math.max(...c.stations.map(s => Math.abs(s.V))), 8);
    }
    expect(r.loadCaseResults[0].stations.map(s => s.x)).toEqual(r.loadCaseResults[1].stations.map(s => s.x));
    expect(r.loadCaseResults[0].reactions_kN[1]).toBeGreaterThan(0);
    expect(r.loadCaseResults[1].reactions_kN[1]).toBeLessThan(0);
  });

  it.each(['ascending', 'descending', 'symmetric'] as const)('uses actual fixed/continuous %s TDL and point equilibrium, not SS coefficients', tdlShape => {
    const r = trace({ supportType: 'continuous', spanCount: 3, spanMode: 'unequal', spanLengthsM: [4, 6, 5], leftSupport: 'fixed', rightSupport: 'fixed',
      tdlShape, tdlGkPeak: 6, tdlQkPeak: 2, pointLoadGk: 10, pointLoadPosM: 7.123, redistributionPct: 20 });
    const c = r.loadCaseResults[0];
    for (const s of c.ulsTrace!.spans) {
      expect(evaluateBeamUlsSpan(s, 0, 'right').M).toBeCloseTo(s.endMomentLeft_kNm, 8);
      expect(evaluateBeamUlsSpan(s, s.lengthM, 'left').M).toBeCloseTo(s.endMomentRight_kNm, 8);
      const x = s.lengthM * 0.37, h = 1e-5;
      const derivative = (evaluateBeamUlsSpan(s, x + h).M - evaluateBeamUlsSpan(s, x - h).M) / (2 * h);
      expect(derivative).toBeCloseTo(evaluateBeamUlsSpan(s, x).V, 5);
    }
    expect(c.reactions_kN.reduce((a, b) => a + b, 0)).toBeCloseTo(c.ulsTrace!.spans.reduce((a, s) => a + s.totalVerticalLoad_kN, 0), 8);
    expect(c.maxSagging_kNm).toBeCloseTo(Math.max(0, ...c.stations.map(s => s.M)), 8);
    expect(c.maxHogging_kNm).toBeCloseTo(Math.min(0, ...c.stations.map(s => s.M)), 8);
    const groups = r.steps.find(s => s.stepId === 'beam.load.uls')!.workingGroups!;
    expect(groups.some(g => g.id.endsWith('dsm'))).toBe(true);
    expect(groups.some(g => g.id.endsWith('ss-check'))).toBe(false);
  });

  it('retains cantilever signed convention and recognizes no SS hand check even when unloaded', () => {
    const r = trace({ supportType: 'cantilever', leftSupport: 'fixed', rightSupport: 'free', spanM: 4,
      gkExtra: 0, qk: 0, pointLoadGk: 10, pointLoadPosM: 3.173 });
    expect(r.maxHogging_kNm).toBeCloseTo(-14 * 3.173, 8);
    expect(r.maxShear_kN).toBeCloseTo(14, 8);
    expect(r.loadCaseResults[0].ulsTrace!.extrema.sagging).toBeNull();
    const unloaded = trace({ leftSupport: 'fixed', rightSupport: 'fixed', gkExtra: 0, qk: 0 });
    expect(unloaded.steps.find(s => s.stepId === 'beam.load.uls')!.workingGroups!.some(g => g.id.endsWith('ss-check'))).toBe(false);
  });

  it('point on interior/end supports is carried in reaction equilibrium but produces no spurious span bending', () => {
    for (const x of [0, 4, 10]) {
      const r = trace({ supportType: 'continuous', spanCount: 2, spanMode: 'unequal', spanLengthsM: [4, 6],
        gkExtra: 0, qk: 0, pointLoadGk: 10, pointLoadPosM: x });
      expect(r.maxSagging_kNm).toBe(0);
      expect(r.maxHogging_kNm).toBe(0);
      expect(r.maxShear_kN).toBe(0);
      expect(r.reactions_kN.reduce((a, b) => a + b, 0)).toBeCloseTo(14, 9);
    }
  });

  it('selected-case display stays distinct from all-enabled design envelope', () => {
    const r = trace({ loadCases: [{ ...lc, id: 'heavy', extraUdl_kNm: 20 }, { ...lc, id: 'light' }], activeLoadCaseId: 'light' });
    expect(r.activeLoadCaseId).toBe('light');
    expect(r.maxSagging_kNm).toBe(r.loadCaseResults[0].maxSagging_kNm);
    expect(Math.max(...r.stations.map(s => s.M))).toBeCloseTo(r.loadCaseResults[1].maxSagging_kNm, 9);
    expect(r.steps.find(s => s.stepId === 'beam.load.uls')!.workingGroups![0].note).toContain('ALL enabled');
  });

  it('renders every compact numerical line as KaTeX and remains consistent for five unequal spans', () => {
    const r = trace({ supportType: 'continuous', spanCount: 5, spanMode: 'unequal', spanLengthsM: [3, 4, 6, 5, 7],
      leftSupport: 'fixed', rightSupport: 'roller', tdlShape: 'symmetric', tdlGkPeak: 8, tdlQkPeak: 3,
      pointLoadGk: 15, pointLoadPosM: 12.371, loadCases: [lc, { ...lc, id: 'pattern', patternMode: 'even-spans' }, { ...lc, id: 'uplift', extraUdl_kNm: -40 }] });
    for (const c of r.loadCaseResults) {
      expect(c.maxSagging_kNm).toBeCloseTo(Math.max(0, ...c.stations.map(s => s.M)), 7);
      expect(c.maxHogging_kNm).toBeCloseTo(Math.min(0, ...c.stations.map(s => s.M)), 7);
      expect(c.maxShear_kN).toBeCloseTo(Math.max(...c.stations.map(s => Math.abs(s.V))), 7);
    }
    for (const g of r.steps.find(s => s.stepId === 'beam.load.uls')!.workingGroups!) {
      for (const line of g.lines) expect(() => katex.renderToString(line, { throwOnError: true, strict: false })).not.toThrow();
    }
  });
});
