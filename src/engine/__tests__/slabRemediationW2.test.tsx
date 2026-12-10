import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import frozen from '../../../docs/audits/remediation-w2/fixtures.json';
import directionControls from '../../../docs/audits/remediation-w2/controls.json';
import { SlabViewport3D } from '../../components/SlabViewport3D';
import { analyzeSlab } from '../slabSolver';
import { calcTable63Vc } from '../hkcpMaterials';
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
    const c=frozen.drop, r=analyzeSlab(c.inputs as SlabInputs), edge=r.punching.dropEdgeCheck!;
    near(edge.dSlabMm,c.expected.d); near(edge.uDropMm,c.expected.u);
    near(edge.vDropMPa,c.expected.v); near(edge.vcSlabMPa,c.expected.vc);
    expect(edge.dSlabMm).not.toBe(r.punching.dEffMm);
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
describe('W2 persistent product reliance hold — local/global/3D/A4 cannot signal safety', () => {
  const affected = [cases[0].inputs,cases[1].inputs,frozen.drop.inputs,
    {...cases[2].inputs,waffleDirection:'two-way'}] as SlabInputs[];
  it.each(affected.map((input,index)=>({input,index})))('mode/unequal-direction hold $index', ({input}) => {
    const r=analyzeSlab(input);
    expect(['NOT_ASSESSED','FAIL']).toContain(r.overallStatus);
    expect(r.shearRelianceHold).toEqual({incidentId:'D2-SLAB-01',status:'NOT_ASSESSED',diagnosticOnly:true,engineeringReliancePermitted:false});
    expect(r.warningsEn.some(w=>w.includes('ENGINEERING RELIANCE PROHIBITED'))).toBe(true);
    useSlabStore.setState({inputs:input});
    const html=renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="candidate"/>);
    expect(html).toContain('D2-SLAB-01'); expect(html).toContain('禁止工程依賴');
    expect(html).toContain('slab-shear-hold-print');
    expect(html).not.toContain('data-print-step=');
    expect(html).not.toContain('slab-mobile-summary');
    expect(html).not.toContain('<canvas'); expect(html).not.toContain('Gov. Flexure');
    expect(html).not.toContain('No links needed');
    const panel=renderToStaticMarkup(<SlabAnalysisPanel lang="en" inputs={input} result={r}/>);
    expect(panel).toContain('禁止工程依賴'); expect(panel).not.toContain('ΣAsv');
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
  it('missing strips and optimistic stale local/global statuses cannot bypass product or 3D hold', () => {
    const input=cases[0].inputs as SlabInputs;
    const r=analyzeSlab(input);
    const stale={...r,strips:[],overallStatus:'PASS' as const,slabShearStatus:'PASS' as const,punching:{...r.punching,status:'PASS' as const,perimeters:[],linksRequired:false,totalAsvReqMm2:0}};
    const html=renderToStaticMarkup(<SlabAnalysisPanel lang="en" inputs={input} result={stale}/>);
    expect(html).toContain('禁止工程依賴'); expect(html).not.toContain('ΣAsv');
    const view=renderToStaticMarkup(<SlabViewport3D lang="en" inputs={input} result={stale} viewMode="rebar" showPunchingCones showLoadArrows hoverPosX={null}/>);
    expect(view).toContain('禁止工程依賴'); expect(view).not.toContain('<canvas'); expect(view).not.toContain('Punching v₁/vc');
  });
  it('punching exact-equality interpretation remains under hold regardless of diagnostic regime', () => {
    const c=directionControls.find(c=>c.id==='punching-equality-review-held')!, r=analyzeSlab(c.inputs as SlabInputs);
    near(r.punching.perimeters[1].vMPa,c.expected.v!); near(r.punching.vcMPa,c.expected.vc!);
    expect(r.overallStatus).not.toBe('PASS');
    expect(r.warningsEn.some(w=>w.includes('ENGINEERING RELIANCE PROHIBITED'))).toBe(true);
  });
});
