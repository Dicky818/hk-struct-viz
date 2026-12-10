import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import p1Fixtures from '../../../docs/audits/slab-p1-two-way/p1-two-way-fixtures.json';
import { analyzeSlab } from '../slabSolver';
import { invalidSectionGeometry, InvalidSectionGeometryError } from '../geometryValidation';
import { isSlabShearRelianceHeld } from '../slabShearReliance';
import { SlabWorkspace } from '../../components/SlabWorkspace';
import { SlabAnalysisPanel } from '../../components/SlabAnalysisPanel';
import { useSlabStore } from '../../store/useSlabStore';
import type { SlabInputs } from '../../types/slab';

vi.mock('../../store/useSlabStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useSlabStore')>();
  const hook = Object.assign(
    (selector: (state: ReturnType<typeof actual.useSlabStore.getState>) => unknown) =>
      selector(actual.useSlabStore.getState()),
    actual.useSlabStore
  );
  return { ...actual, useSlabStore: hook };
});

const near = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 10);

describe('Phase 1 (D2-SLAB-01) — Two-Way Solid Slab Per-Edge Linear Shear (Pre-Sealed Python Benchmark)', () => {
  it.each(p1Fixtures.cases)('$id matches pre-sealed independent HKCP-2020 arithmetic and verdict', (tc) => {
    const inputs = tc.inputs as SlabInputs;
    const expected = tc.expected;
    const res = analyzeSlab(inputs);

    expect(isSlabShearRelianceHeld(inputs)).toBe(false);
    expect(res.shearRelianceHold).toBeUndefined();
    expect(res.solidSlabShear).toBeDefined();

    near(res.nUlsKPa, expected.nUlsKPa);
    near(res.dxMm, expected.dxMm);
    near(res.dyMm, expected.dyMm);
    near(res.slabVmaxMPa, expected.vmaxMPa);
    near(res.slabShearStressMPa, expected.governing_vMPa);
    near(res.slabVcMPa, expected.governing_vcMPa);

    expect(res.solidSlabShear!.governingEdgeId).toBe(expected.governingEdgeId);
    expect(res.solidSlabShear!.governingDirection).toBe(expected.governingDirection);
    expect(res.solidSlabShear!.tensionFace).toBe(expected.governingTensionFace);
    expect(res.solidSlabShear!.regime).toBe(expected.governingRegime);
    expect(res.solidSlabShear!.boundaryReview).toBe(expected.governingBoundaryReview);
    expect(res.slabShearStatus).toBe(expected.governingStatus);

    // Every individual active Table 6.7 edge must match independently pre-sealed values
    const actualEdges = res.solidSlabShear!.edges!;
    expect(actualEdges.length).toBe(expected.edges.length);
    for (const expEdge of expected.edges) {
      const actEdge = actualEdges.find((e) => e.edgeId === expEdge.edgeId);
      expect(actEdge).toBeDefined();
      near(actEdge!.betaV, expEdge.betaV);
      near(actEdge!.shearKNPerM, expEdge.shearKNPerM);
      near(actEdge!.dMm, expEdge.dMm);
      near(actEdge!.AsEffectiveMm2PerM, expEdge.AsEffectiveMm2PerM);
      near(actEdge!.vMPa, expEdge.vMPa);
      near(actEdge!.vcMPa, expEdge.vcMPa);
      near(actEdge!.vcWithMinimumLinksMPa, expEdge.vcWithMinimumLinksMPa);
      near(actEdge!.utilRatio, expEdge.utilRatio);
      expect(actEdge!.regime).toBe(expEdge.regime);
      expect(actEdge!.status).toBe(expEdge.status);
      expect(actEdge!.boundaryReview).toBe(expEdge.boundaryReview);
    }
  });

  it('weakening Y bottom steel on a discontinuous short edge drops that edge vc and can flip the governing edge', () => {
    const base = p1Fixtures.cases.find((c) => c.id === 'P1-TW-02a-X-cont-vs-Y-disc')!.inputs as SlabInputs;
    const strong = analyzeSlab(base);
    const weakYDisc = analyzeSlab({
      ...base,
      topBarDia: 25,
      topBarSpacingMm: 100,
      barDiaY: 10,
      barSpacingYmm: 400,
    });
    expect(strong.solidSlabShear!.governingEdgeId).toBe('tw_x_cont');
    expect(weakYDisc.solidSlabShear!.governingEdgeId).toBe('tw_y_disc');
    expect(weakYDisc.solidSlabShear!.governingDirection).toBe('Y');
    expect(weakYDisc.solidSlabShear!.tensionFace).toBe('bottom');
    expect(weakYDisc.slabVcMPa).toBeLessThan(strong.slabVcMPa);
  });

  it('anchorage confirmation gate prevents PASS when false or omitted', () => {
    const passing = p1Fixtures.cases.find((c) => c.id === 'P1-TW-05b-below-equality-PASS')!.inputs as SlabInputs;
    const confirmed = analyzeSlab({ ...passing, slabShearAnchorageConfirmed: true });
    const unconfirmed = analyzeSlab({ ...passing, slabShearAnchorageConfirmed: false });
    const omitted = analyzeSlab({ ...passing, slabShearAnchorageConfirmed: undefined });
    expect(confirmed.slabShearStatus).toBe('PASS');
    expect(unconfirmed.slabShearStatus).toBe('WARN');
    expect(omitted.slabShearStatus).toBe('WARN');
    expect(unconfirmed.overallStatus).not.toBe('PASS');
    expect(omitted.overallStatus).not.toBe('PASS');
  });

  it('fail-closed geometry gate blocks effective depth <= 0 or non-positive spacing instead of silent clamping', () => {
    const base = p1Fixtures.cases[0].inputs as SlabInputs;
    const shallowBad: SlabInputs = { ...base, thicknessMm: 60, coverMm: 50, barDiaX: 16, barDiaY: 16 };
    expect(invalidSectionGeometry('slab', shallowBad)).toContain('BLOCKED');
    expect(() => analyzeSlab(shallowBad)).toThrow(InvalidSectionGeometryError);

    const zeroSpacing: SlabInputs = { ...base, barSpacingYmm: 0 };
    expect(invalidSectionGeometry('slab', zeroSpacing)).toContain('BLOCKED');
    expect(() => analyzeSlab(zeroSpacing)).toThrow(InvalidSectionGeometryError);

    const negTopYSpacing: SlabInputs = { ...base, topBarSpacingYmm: -100 };
    expect(invalidSectionGeometry('slab', negTopYSpacing)).toContain('BLOCKED');
    expect(() => analyzeSlab(negTopYSpacing)).toThrow(InvalidSectionGeometryError);
  });

  it('two-way workspace and A4 print render per-edge shear workings and anchorage control without hold notice, while flat-slab and waffle remain held', () => {
    const tw = p1Fixtures.cases.find((c) => c.id === 'P1-TW-03-four-edges-active-1.25')!.inputs as SlabInputs;
    const r = analyzeSlab(tw);
    useSlabStore.setState({ inputs: tw });
    const wsHtml = renderToStaticMarkup(<SlabWorkspace lang="zh-HK" version="test" sha="p1" />);
    expect(wsHtml).not.toContain('slab-shear-hold-print');
    expect(wsHtml).toContain('slab-shear-anchorage-confirmed');
    expect(wsHtml).toContain('slab-top-bar-dia-y');
    expect(wsHtml).toContain('data-print-step="slab.linear.shear"');
    expect(wsHtml).toContain('data-print-working="two-way-per-edge"');

    const panelHtml = renderToStaticMarkup(<SlabAnalysisPanel lang="zh-HK" inputs={tw} result={r} />);
    expect(panelHtml).toContain('two-way-edge-shear-summary');
    expect(panelHtml).toContain('tw_x_cont');
    expect(panelHtml).toContain('tw_x_disc');
    expect(panelHtml).toContain('tw_y_cont');
    expect(panelHtml).toContain('tw_y_disc');

    // After Phase 2 (waffle rib shear) and Phase 3 (flat-slab & two-way waffle punching), product-wide hold is lifted for all slab types.
    expect(isSlabShearRelianceHeld({ slabType: 'flat-slab' })).toBe(false);
    expect(isSlabShearRelianceHeld({ slabType: 'waffle' })).toBe(false);
  });
});
