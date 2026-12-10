import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import frozen from '../../../docs/audits/remediation-w2/fixtures.json';
import directionControls from '../../../docs/audits/remediation-w2/controls.json';
import { SlabViewport3D } from '../../components/SlabViewport3D';
import { analyzeSlab } from '../slabSolver';
import { calcTable63Vc } from '../hkcpMaterials';
import { InvalidSectionGeometryError } from '../geometryValidation';
import { SlabWorkspace } from '../../components/SlabWorkspace';
import { SlabAnalysisPanel } from '../../components/SlabAnalysisPanel';
import { useSlabStore } from '../../store/useSlabStore';
import type { SlabInputs } from '../../types/slab';
// SSR-only store adapter: React server snapshots are creation-time values.
// Select the explicit fixture without simulating browser edit/reopen behaviour.
vi.mock('../../store/useSlabStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useSlabStore')>();
  const hook = Object.assign((selector: (state: ReturnType<typeof actual.useSlabStore.getState>) => unknown) => selector(actual.useSlabStore.getState()), actual.useSlabStore);
  return { ...actual, useSlabStore: hook };
});
const near = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 10);
const cases = frozen.cases;
// Pre-sealed archive / independent Python arithmetic, never computed by tested TS.
describe('W2 Table6.3 guards — independent pre-sealed expected', () => {
  it.each(frozen.helperCases)('$id', c => near(calcTable63Vc(c.fcu,c.As,c.bd,c.d,c.links), c.expected.vc));
  it('omitting link qualification defaults to no links (not an invented installed minimum)', () => {
    near(calcTable63Vc(40,3000,1000000,1000), .3935311867511898);
  });
});
describe('D2-SLAB-01 original IDs — corrected conditional arithmetic, not approval', () => {
  it.each(cases)('$id same-section resistance and unchanged demand', c => {
    const r = analyzeSlab(c.inputs as SlabInputs);
    near(r.nUlsKPa,c.original.nUlsKPa);
    if (c.inputs.slabType !== 'waffle') {
      near(r.slabVcMPa,c.independentSameSection.line.vc);
      near(r.slabShearStressMPa,c.original.line.v);
      expect(!!r.solidSlabShear).toBe(!c.original.line.usesShared);
    }
    if (c.independentSameSection.punching && c.original.punching) {
      near(r.punching.vcMPa,c.independentSameSection.punching.vc);
      near(r.punching.perimeters[1].vMPa,c.original.punching.rings[1].vMPa);
      expect(r.punching.perimeters[1].regime).toBe(c.independentSameSection.punching.firstRingExistingRegimeWithIndependentVc);
      near(r.punching.perimeters[1].sumAsvReqMm2,c.independentSameSection.punching.firstRingAsvUsingExistingFormula);
    }
    if(c.independentSameSection.rib) {
      // Phase 2 replaced bottom-steel rib shear with solid-head hogging top tension steel & dTopMm.
      expect(r.waffle.ribTensionFace).toBe('top');
      expect(r.waffle.ribShearStatus).toBe('WARN');
    }
    expect(r.strips.map(s=>({id:s.id,status:s.status,AsReq:s.AsReqMm2PerM}))).toEqual(c.original.otherDecisions.flexure);
    expect(r.deflection.status).toBe(c.original.otherDecisions.deflection);
    expect(r.cracking.status).toBe(c.original.otherDecisions.cracking);
  });
  it('conditional drop edge uses slab depth, NOT thickened column depth; no 0.75 assumption approval', () => {
    const c=frozen.drop;
    // Phase 3 fail-closed guard: legacy drop-panel file omitting dropEdgeTopBarDia/SpacingMm is BLOCKED (no silent 0.75 fallback).
    expect(() => analyzeSlab(c.inputs as SlabInputs)).toThrow(InvalidSectionGeometryError);
    // With explicit drop-edge top steel supplied, check uses ordinary slab top depth (NOT thickened column depth and NOT bottom depth).
    const withExplicitDropEdge: SlabInputs = {
      ...(c.inputs as SlabInputs),
      dropEdgeTopBarDia: 16,
      dropEdgeTopBarSpacingMm: 150,
      dropEdgeTopBarDiaY: 16,
      dropEdgeTopBarSpacingYmm: 150,
    };
    const r = analyzeSlab(withExplicitDropEdge);
    const edge = r.punching.dropEdgeCheck!;
    expect(edge.dSlabMm).toBeLessThan(r.punching.dEffMm);
    expect(edge.dSlabMm).not.toBe(r.punching.dEffMm);
    expect(edge.AsDropEdgeAvgPerM).toBeGreaterThan(0);
  });
  it('punching uses specified top steel, not bottom or load-derived required As', () => {
    const input=cases[0].inputs as SlabInputs;
    const r=analyzeSlab({...input,barSpacingXmm:250,barSpacingYmm:300,qkImposedKPa:6});
    near(r.punching.vcMPa,.4809948847354622);
    expect(r.punching.perimeters[1].vMPa).toBeGreaterThan(.5424007866183416);
  });
  it.each(['continuous','cantilever','simply-supported'] as const)('ordinary one-way %s excludes shared helper and retains correct tension layer', support => {
    const input={...cases[3].inputs,oneWaySupport:support} as SlabInputs;
    const r=analyzeSlab(input);
    expect(r.solidSlabShear).toBeDefined(); near(r.slabVcMPa,.7024850699928341);
    expect(r.punching.applicable).toBe(false); expect(r.waffle.applicable).toBe(false);
  });
});
describe('Post-Phase-3 remediated D2-SLAB-01 paths — no false PASS, fail-closed legacy drop migration', () => {
  it('deep flat slab (cases[0]) without anchorage confirmation / needing design links never falsely emits PASS', () => {
    const input = cases[0].inputs as SlabInputs;
    const r = analyzeSlab(input);
    expect(r.shearRelianceHold).toBeUndefined();
    expect(r.overallStatus).not.toBe('PASS');
    expect(r.punching.status).toBe('WARN');
    expect(r.punching.installedLinksVerified).toBe(false);
    useSlabStore.setState({ inputs: input });
    const html = renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="candidate" />);
    expect(html).not.toContain('slab-shear-hold-print');
    expect(html).toContain('data-print-step="slab.punching"');
  });
  it('two-way solid (cases[1]) and two-way waffle (cases[2]) are lifted from product hold while enforcing anchorage / solid-head guards', () => {
    const rTwoWay = analyzeSlab(cases[1].inputs as SlabInputs);
    expect(rTwoWay.shearRelianceHold).toBeUndefined();
    expect(rTwoWay.overallStatus).not.toBe('PASS');

    const twWaffle = { ...(cases[2].inputs as SlabInputs), waffleDirection: 'two-way' as const };
    const rWaffle = analyzeSlab(twWaffle);
    expect(rWaffle.shearRelianceHold).toBeUndefined();
    expect(rWaffle.overallStatus).not.toBe('PASS');
  });
  it('legacy drop-panel file omitting dropEdgeTopBarDia/SpacingMm is fail-closed BLOCKED in workspace and solver', () => {
    const input = frozen.drop.inputs as SlabInputs;
    expect(() => analyzeSlab(input)).toThrow(InvalidSectionGeometryError);
    useSlabStore.setState({ inputs: input });
    const html = renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="candidate" />);
    expect(html).toContain('BLOCKED');
    expect(html).not.toContain('data-print-step="slab.punching"');
  });
  it('ordinary one-way is not inadvertently blocked by the W2 hold', () => {
    const input=cases[3].inputs as SlabInputs;
    useSlabStore.setState({inputs:input});
    const html=renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="candidate"/>);
    expect(html).not.toContain('slab-shear-hold-print');
    expect(analyzeSlab(input).slabShearStatus).toBe('PASS');
  });
});

// Supplemental controls are separately sealed; the original archive remains immutable.
describe('W2 directional / missing-strip / boundary hold controls', () => {
  it.each(directionControls.filter(c=>c.id.includes('control-unequal')))('$id actions use independent Table6.7 values; Phase 1 evaluates per-edge tension layers without hold', c => {
    const input=c.inputs as SlabInputs, r=analyzeSlab(input), e=c.expected as {n:number;Vx:number;Vy:number;dx:number;dy:number;governingDirection:string};
    near(r.nUlsKPa,e.n); near(r.dxMm,e.dx); near(r.dyMm,e.dy);
    near(r.maxShearKNPerM,e.governingDirection==='Y'?e.Vy:e.Vx);
    expect(r.shearRelianceHold).toBeUndefined();
    expect(r.solidSlabShear?.edges?.length).toBeGreaterThanOrEqual(2);
    expect(r.solidSlabShear?.governingDirection).toBe(e.governingDirection);
    // Weakening the governing edge's actual tension steel (Y top for case6, X top for case5) must reduce its vc.
    const weakerGov = e.governingDirection === 'Y'
      ? analyzeSlab({...input, topBarDiaY: 12, topBarSpacingYmm: 400})
      : analyzeSlab({...input, topBarDia: 12, topBarSpacingMm: 400});
    expect(weakerGov.slabVcMPa).toBeLessThan(r.slabVcMPa);
  });
  it('explicit shearRelianceHold on a result still suppresses unsafe panel and 3D badges (defense-in-depth)', () => {
    const input=cases[0].inputs as SlabInputs;
    const r=analyzeSlab(input);
    const held={...r,shearRelianceHold:{incidentId:'D2-SLAB-01' as const,status:'NOT_ASSESSED' as const,diagnosticOnly:true as const,engineeringReliancePermitted:false as const},strips:[],overallStatus:'PASS' as const,slabShearStatus:'PASS' as const,punching:{...r.punching,status:'PASS' as const,perimeters:[],linksRequired:false,totalAsvReqMm2:0}};
    const html=renderToStaticMarkup(<SlabAnalysisPanel lang="en" inputs={input} result={held}/>);
    expect(html).toContain('禁止工程依賴'); expect(html).not.toContain('ΣAsv');
    const view=renderToStaticMarkup(<SlabViewport3D lang="en" inputs={input} result={held} viewMode="rebar" showPunchingCones showLoadArrows hoverPosX={null}/>);
    expect(view).toContain('禁止工程依賴'); expect(view).not.toContain('<canvas'); expect(view).not.toContain('Punching v₁/vc');
  });
  it('punching near-equality control without anchorage confirmation refuses PASS even after Phase 3 hold lift', () => {
    const c=directionControls.find(c=>c.id==='punching-equality-review-held')!, r=analyzeSlab(c.inputs as SlabInputs);
    near(r.punching.perimeters[1].vMPa,c.expected.v!); near(r.punching.vcMPa,c.expected.vc!);
    expect(r.punching.perimeters[1].status).not.toBe('PASS');
    expect(r.overallStatus).not.toBe('PASS');
  });
});
