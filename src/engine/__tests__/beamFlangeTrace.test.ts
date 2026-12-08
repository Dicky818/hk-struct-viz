import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { analyzeBeam, calcEffectiveFlangeWidthHK2013, HK_BEAM_PRESETS } from '../beamSolver';
import { buildBeamFlangeTrace } from '../beamFlangeTrace';
import type { BeamInputs } from '../../types/structural';

const base = {
  sectionType: 't-beam' as const, bwMm: 300, flangeWidthMode: 'auto' as 'auto' | 'manual',
  manualFlangeWidthMm: 2700, slabClearDistMm: 1500, govSpanM: 9,
  leftSupport: 'pinned' as const, rightSupport: 'roller' as const, spanCount: 1,
};
const demo: BeamInputs = {
  ...HK_BEAM_PRESETS.residential.inputs, supportType: 'simply-supported',
  spanM: 9, leftSupport: 'pinned', rightSupport: 'roller', sectionType: 't-beam',
  widthMm: 300, flangeWidthMode: 'auto', slabClearDistMm: 1500,
  flangeThicknessMm: 160, selfWeightFlangeWidthMm: 3300,
};
const stepFor = (patch: Partial<BeamInputs> = {}) => analyzeBeam({ ...demo, ...patch }).steps.find(s => s.stepId === 'beam.flange.beff')!;

describe('Effective flange trace: official printed p.37 / PDF p.51, Eq.5.1–5.3', () => {
  it('retains direct legacy bi=1500 and gives min(1200,1800,1500)=1200, not bi itself', () => {
    const g = calcEffectiveFlangeWidthHK2013(base);
    expect(g.biMm).toBe(1500);
    expect(g.lpiMm).toBe(9000);
    expect(g.candidatesMm).toEqual([1200, 1800, 1500]);
    expect(g.beffEachSideMm).toBe(1200);
    expect(g.beffMm).toBe(2700);
    expect(g.geometryCapMm).toBe(3300);
  });
  it('bi=2000 at 9000 is a different example: min(1300,1800,2000)=1300', () => {
    const g = calcEffectiveFlangeWidthHK2013({ ...base, slabClearDistMm: 2000 });
    expect(g.candidatesMm).toEqual([1300, 1800, 2000]);
    expect(g.beffEachSideMm).toBe(1300);
    expect(g.beffMm).toBe(2900);
  });
  it('one-sided L counts one effective side and one absent side', () => {
    const g = calcEffectiveFlangeWidthHK2013({ ...base, sectionType: 'l-beam' });
    expect(g.sideCount).toBe(1);
    expect(g.beffMm).toBe(1500);
    expect(g.geometryCapMm).toBe(1800);
    const step = stepFor({ sectionType: 'l-beam' });
    expect(step.substitutionLatex).toContain('b_{eff,2}=0');
  });
  it('exercises each candidate as governor and keeps auto width within modeled b', () => {
    for (const [bi, span, candidates, expected] of [
      [1500, 9, [1200, 1800, 1500], 1200],
      [6000, 1, [1300, 200, 6000], 200],
      [100, 9, [920, 1800, 100], 100],
      [0, 9, [900, 1800, 0], 0],
    ] as const) {
      const g = calcEffectiveFlangeWidthHK2013({ ...base, slabClearDistMm: bi, govSpanM: span });
      expect(g.candidatesMm).toEqual(candidates);
      expect(g.beffEachSideMm).toBe(expected);
      expect(g.beffMm).toBeLessThanOrEqual(g.geometryCapMm);
    }
  });
  it('shows all actual substitutions, sum, geometry cap, and numeric shear trigger', () => {
    const step = stepFor();
    expect(step.sourcePages).toEqual([37]);
    expect(step.copSource.pdfPage).toBe(51); // actual official PDF index; sourcePages keeps printed p.37
    expect(step.copSource.tableOrFigure).toContain('Figure 5.2a');
    expect(step.substitutionLatex).toContain('\\min(1200,1800,1500)=1200');
    expect(step.substitutionLatex).toContain('b_{eff,1}=b_{eff,2}=1200');
    expect(step.substitutionLatex).toContain('300+2\\times1500=3300');
    expect(step.substitutionLatex).toContain('\\min(300+2\\times1200,3300)=2700');
    expect(step.noteEn).toContain('1200 > 0.1 l_pi = 900 mm');
    expect(step.noteEn).toContain('REQUIRED');
    expect(step.noteEn).toContain('NOT CHECKED');
    expect(step.status).toBe('WARN');
  });
  it('manual override remains unchanged above b and code calculation is comparison only', () => {
    const step = stepFor({ flangeWidthMode: 'manual', flangeWidthMm: 4000 });
    expect(step.value).toBe('4000 / 160');
    expect(step.formulaKind).toBe('numerical');
    expect(step.copSource.equationNo).toBeUndefined();
    expect(step.substitutionLatex).toContain('4000\\text{ mm (MANUAL)}');
    expect(step.substitutionLatex).toContain('Automatic comparison only');
    expect(step.noteEn).toContain('not the source or approval of the override');
    expect(step.noteEn).toContain('override exceeds modeled b');
    expect(step.noteEn).toContain('Manual side allocation is unspecified');
  });
  it('retains manual finite / web-width lower guards', () => {
    expect(calcEffectiveFlangeWidthHK2013({ ...base, flangeWidthMode: 'manual', manualFlangeWidthMm: 10 }).beffMm).toBe(300);
    expect(calcEffectiveFlangeWidthHK2013({ ...base, flangeWidthMode: 'manual', manualFlangeWidthMm: NaN }).beffMm).toBe(300);
  });
  it('labels lpi source and floor as legacy approximation, including unsupported cantilever mapping', () => {
    const g = calcEffectiveFlangeWidthHK2013({ ...base, govSpanM: 1, leftSupport: 'fixed', rightSupport: 'free' });
    expect(g.lpiFactor).toBe(0.15);
    expect(g.lpiMm).toBe(500);
    const trace = buildBeamFlangeTrace({ geometry: g, sectionType: 't-beam', bwMm: 300, manual: false, manualInputMm: 2700, maxSpanM: 1 });
    expect(trace.noteEn).toContain('NOT extracted from the moment diagram');
    expect(trace.noteEn).toContain("not the figure's cantilever expression");
    expect(trace.noteEn).toContain('2/3–1.5');
    expect(trace.noteEn).toContain('Note 1(f) (p. 39)');
  });
  it('does not conflate bi / beff / physical self-weight width', () => {
    const result = analyzeBeam(demo);
    expect(result.effectiveFlangeWidthMm).toBe(2700);
    expect(result.selfWeightFlangeWidthMm).toBe(3300);
    expect(stepFor().noteEn).toContain('half the clear gap');
    expect(stepFor().noteEn).toContain('not a verified physical / allocated self-weight width');
  });
  it('all auto / manual flange expressions render through KaTeX', () => {
    for (const step of [stepFor(), stepFor({ sectionType: 'l-beam' }), stepFor({ flangeWidthMode: 'manual', flangeWidthMm: 4000 })]) {
      expect(() => katex.renderToString(step.formulaLatex, { throwOnError: true })).not.toThrow();
      expect(() => katex.renderToString(step.substitutionLatex, { throwOnError: true })).not.toThrow();
    }
  });
});
