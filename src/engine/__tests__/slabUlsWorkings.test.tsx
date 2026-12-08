import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeSlab, calculateSlabLoadWorkings } from '../slabSolver';
import { makeSlabUlsExample, SLAB_ULS_EXAMPLE_ID } from '../../data/slabUlsExample';
import { SlabUlsWorkings } from '../../components/SlabUlsWorkings';
import type { SlabInputs } from '../../types/slab';

// Independent arithmetic checked with Python. Absolute tolerance 1e-9 in each stated unit.
const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(1e-9);

describe('Slab ULS refinement: live area loads and analytical 1.0 m strip', () => {
  it('reproduces the 160 mm / 4 m simple fixture without asserting overall design PASS', () => {
    const input = makeSlabUlsExample();
    expect(SLAB_ULS_EXAMPLE_ID).toBe('slab-uls-self-weight-160mm');
    const before = structuredClone(input);
    const on = analyzeSlab(input);
    const off = analyzeSlab({ ...input, includeSelfWeight: false });
    near(on.selfWeightKPa, 3.920); near(off.selfWeightKPa, 0);
    near(on.gkTotalKPa, 5.920); near(off.gkTotalKPa, 2);
    near(on.nUlsKPa, 13.088); near(off.nUlsKPa, 7.6);
    near(on.loadWorkings.current.stripLineLoadKNPerM, 13.088);
    near(off.loadWorkings.current.stripLineLoadKNPerM, 7.6);
    near(on.maxMomentKNmPerM, 26.176); near(off.maxMomentKNmPerM, 15.2);
    near(on.loadWorkings.current.simpleStripMomentKNm!, 26.176);
    near(off.loadWorkings.current.simpleStripMomentKNm!, 15.2);
    near(on.maxShearKNPerM, 26.176); near(off.maxShearKNPerM, 15.2);
    near(on.nSlsKPa, 8.92); near(off.nSlsKPa, 5);
    near(on.dxMm, 129); near(off.dxMm, 129);
    near(on.dyMm, 118); near(off.dyMm, 118);
    expect(input).toEqual(before);
    expect(off.qkKPa).toBe(on.qkKPa);
    expect(off.strips.map(s => s.AsProvMm2PerM)).toEqual(on.strips.map(s => s.AsProvMm2PerM));
    expect(off.loadWorkings.geometry).toEqual(on.loadWorkings.geometry);
  });

  it.each(['one-way', 'two-way', 'flat-slab'] as const)('%s solid area loads retain the same self-weight calculation', slabType => {
    const input = { ...makeSlabUlsExample(), slabType };
    const result = analyzeSlab(input);
    near(result.loadWorkings.equivalentThicknessM, 0.160);
    near(result.selfWeightKPa, 3.920);
    near(result.loadWorkings.selfWeightOff.nUlsKPa, 7.6);
    const off = analyzeSlab({ ...input, includeSelfWeight: false });
    expect(result.loadWorkings.selfWeightOff).toEqual(off.loadWorkings.current);
    expect(result.dxMm).toBe(off.dxMm);
    expect(result.dyMm).toBe(off.dyMm);
    if (slabType !== 'one-way') expect(result.loadWorkings.current.simpleStripMomentKNm).toBeUndefined();
  });

  it.each([
    ['one-way', 0.16666666666666666, 0.1333333333333333, 3.2666666666666657, 12.173333333333332],
    ['two-way', 0.3055555555555555, 0.17777777777777778, 4.355555555555556, 13.697777777777778],
  ] as const)('waffle %s includes rib/topping geometry and counts overlap once', (waffleDirection, phi, teq, sw, n) => {
    const input: SlabInputs = { ...makeSlabUlsExample(), slabType: 'waffle', waffleDirection,
      thicknessMm: 400, toppingMm: 80, ribWidthMm: 150, ribSpacingMm: 900 };
    const on = analyzeSlab(input), off = analyzeSlab({ ...input, includeSelfWeight: false });
    near(on.loadWorkings.geometry.ribVolumeFraction, phi);
    near(on.loadWorkings.equivalentThicknessM, teq);
    near(on.selfWeightKPa, sw); near(on.nUlsKPa, n);
    near(off.selfWeightKPa, 0); near(off.nUlsKPa, 7.6);
    expect(on.loadWorkings.current.simpleStripMomentKNm).toBeUndefined();
    expect(on.loadWorkings.geometry).toEqual(off.loadWorkings.geometry);
    expect(on.loadWorkings.selfWeightOff).toEqual(off.loadWorkings.current);
    expect(on.dxMm).toBe(off.dxMm);
  });

  it('traces the exact existing waffle geometry clamps instead of raw impossible rib dimensions', () => {
    const input: SlabInputs = { ...makeSlabUlsExample(), slabType: 'waffle', thicknessMm: 160,
      toppingMm: 200, ribWidthMm: 150, ribSpacingMm: 100 };
    const load = calculateSlabLoadWorkings(input);
    expect(load.geometry.toppingMm).toBe(140);
    expect(load.geometry.ribDepthMm).toBe(20);
    expect(load.geometry.ribSpacingMm).toBe(200);
    expect(load.geometry.ribWidthMm).toBe(150);
  });

  it('retains signed extras under fixed factors, not an invented beneficial-load envelope', () => {
    const load = calculateSlabLoadWorkings({ ...makeSlabUlsExample(), gkFinishesKPa: -2, qkImposedKPa: -3 });
    near(load.selfWeightOn.gkTotalKPa, 1.92);
    near(load.selfWeightOn.nUlsKPa, -2.112);
    near(load.selfWeightOff.gkTotalKPa, -2);
    near(load.selfWeightOff.nUlsKPa, -7.6);
    near(load.selfWeightOff.stripLineLoadKNPerM, -7.6);
    expect(load.gammaG).toBe(1.4); expect(load.gammaQ).toBe(1.6);
  });

  it('correctly cites the concrete factors separately from dimensional conversion', () => {
    const result = analyzeSlab(makeSlabUlsExample());
    const step = result.steps.find(s => s.stepId === 'slab.load')!;
    expect(step.value).toBe(result.nUlsKPa);
    expect(step.unit).toBe('kN/m² (kPa)');
    expect(step.copSource.clause).toBe('Cl. 2.3.2.1');
    expect(step.copSource.pdfPage).toBe(25); // Official PDF page; sourcePages separately retains printed p.11.
    expect(step.sourcePages).toEqual([11]);
    expect(step.copSource.tableOrFigure).toContain('Table 2.1');
    expect(step.note).toContain('DIL 2011');
    expect(step.noteEn).not.toContain('exact voided');
  });

  it.each(['simply-supported', 'cantilever'] as const)('one-way %s step traces actual statics M/V without a Table 6.4 lookup', oneWaySupport => {
    const result = analyzeSlab({ ...makeSlabUlsExample(), oneWaySupport });
    const step = result.steps.find(s => s.stepId === 'slab.moment.dist')!;
    expect(step.titleEn).toContain('Classical Statics');
    expect(step.titleEn).not.toContain('Table 6.4');
    expect(step.copSource.tableOrFigure).toBeUndefined();
    expect(step.copSource.clause).toContain('6.1.3.2(a)');
    expect(step.copSource.pdfPage).toBe(66); // Printed p.52, verified official PDF p.66.
    expect(step.status).toBe('INFO');
    expect(step.substitutionLatex).toContain(oneWaySupport === 'cantilever' ? '-104.704' : '26.176');
    expect(step.substitutionLatex).toContain(oneWaySupport === 'cantilever' ? '52.352' : '26.176');
  });

  it('renders live bilingual values, distinct units, unchanged depth, and limitations for drawer/print', () => {
    const input = makeSlabUlsExample();
    const html = renderToStaticMarkup(<SlabUlsWorkings inputs={input} result={analyzeSlab(input)} />);
    expect(html).toContain('data-testid="slab-uls-workings"');
    for (const value of ['13.088', '7.600', '26.176', '15.200', '129.000', '118.000']) expect(html).toContain(value);
    expect(html).toContain('kN/m² (kPa)'); expect(html).toContain('kN/m');
    expect(html).toContain('Appendix A'); expect(html).toContain('PDF p.24'); expect(html).toContain('PDF p.25');
    expect(html).toContain('unchanged'); expect(html).toContain('not an overall design PASS');
    const changed = { ...input, includeSelfWeight: false, gkFinishesKPa: 4 };
    const changedHtml = renderToStaticMarkup(<SlabUlsWorkings inputs={changed} result={analyzeSlab(changed)} />);
    expect(changedHtml).toContain('10.400'); expect(changedHtml).toContain('20.800');
    expect(changedHtml).toContain('OFF → 0.000');
  });

  it('does not apply simple span moment logic to waffle or other support models', () => {
    for (const patch of [{ slabType: 'waffle' }, { slabType: 'two-way' }, { oneWaySupport: 'continuous' }, { oneWaySupport: 'cantilever' }] as const) {
      const input = { ...makeSlabUlsExample(), ...patch };
      const html = renderToStaticMarkup(<SlabUlsWorkings inputs={input} result={analyzeSlab(input)} />);
      expect(html).toContain('wL²/8 is not applicable');
      expect(html).not.toContain('簡支跨中 Mstrip');
    }
  });
});
