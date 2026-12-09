import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import katex from 'katex';
import { importElementJsonPayload } from '../../utils/elementTransfer';
import { usePadFootingStore } from '../../store/usePadFootingStore';
import { useSlabStore } from '../../store/useSlabStore';
import { analyzePadFooting } from '../padFootingSolver';
import { analyzeSlab } from '../slabSolver';
import { PadFootingWorkspace } from '../../components/PadFootingWorkspace';
import { SlabWorkspace } from '../../components/SlabWorkspace';
import { CopDrawer } from '../../components/CopDrawer';
// SSR getInitialState intentionally differs from current store: these hook adapters
// read actual store.getState, not a synthetic solver result. 3D and native event are not tested.
vi.mock('../../store/usePadFootingStore', async importOriginal => {
  const m=await importOriginal<typeof import('../../store/usePadFootingStore')>();
  return {...m,usePadFootingStore:Object.assign(()=>m.usePadFootingStore.getState(),m.usePadFootingStore)};
});
vi.mock('../../store/useSlabStore', async importOriginal => {
  const m=await importOriginal<typeof import('../../store/useSlabStore')>();
  return {...m,useSlabStore:Object.assign((selector?: (s:any)=>any)=>selector ? selector(m.useSlabStore.getState()) : m.useSlabStore.getState(),m.useSlabStore)};
});
vi.mock('../../components/PadFootingVisuals',()=>({PadFootingViewport3D:()=>null,PadFootingPlanHeatmapSVG:()=>null}));
vi.mock('../../components/usePrintSheet',()=>({usePrintSheet:()=>true}));
const dir=new URL('../../../docs/audits/remediation-w5/',import.meta.url);
const load=(name:string)=>JSON.parse(fs.readFileSync(new URL(name+'.hkstruct.json',dir),'utf8'));
const frozen=JSON.parse(fs.readFileSync(new URL('expected.json',dir),'utf8'));

describe('W5 non-browser product presentation/integration (not native E2E)',()=>{
  it('real PF router/store above remains FAIL in workings and shared print DOM',async()=>{
    const c=frozen.cases.find((c:any)=>c.id==='flexure-1.0000005');
    expect(await importElementJsonPayload({...load('PF1-valid'),inputs:c.inputs},()=>{})).toBe(true);
    const result=analyzePadFooting(usePadFootingStore.getState().inputs);
    expect(result.uls.flexureX.verdict).toBe('FAIL');
    const html=renderToStaticMarkup(<PadFootingWorkspace version="test" sha="w5"/>);
    for(const text of ['X Minimum Tension Steel','Eq.6.42','Eq.6.43','PDF p. 150','PDF p. 57','print:overflow-visible']) expect(html).toContain(text);
    expect(html).toContain('>FAIL<');
    expect(html).toContain('ratio=');
  });
  it('real TP import renders distinct screen provenance and A4 source rows',async()=>{
    expect(await importElementJsonPayload(load('TP08-opening'),()=>{})).toBe(true);
    const result=analyzeSlab(useSlabStore.getState().inputs);
    const drawer=renderToStaticMarkup(<CopDrawer lang="en" result={result} selectedStepId="slab.transfer.opening.radial" onSelectStep={()=>{}}/>);
    expect(drawer).toContain('Numerical model, not a code equation');
    expect(drawer).toContain('PDF p.90');
    expect(drawer).toContain('CoP_SUC2013e.pdf#page=90');
    const print=renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="w5"/>);
    for(const id of ['slab.transfer.opening.width_guard','slab.transfer.opening.radial','slab.transfer.punching.face','slab.transfer.punching.outer']) expect(print).toContain(`data-print-step="${id}"`);
    expect(print).toContain('PDF p.89');
    expect(print).toContain('Eq. 6.43');
    expect(print).toContain('1651.3');
    expect(print).toContain('exception NOT CREDITED');
  });
  it('declared multi-hole import/reopen cannot regain local single-column PASS',async()=>{
    const payload=load('TP08-opening');
    payload.inputs={...payload.inputs,openingCount:2,openingWidthXmm:299.999,openingWidthYmm:299.999};
    expect(await importElementJsonPayload(payload,()=>{})).toBe(true);
    const saved=JSON.parse(JSON.stringify({element:'slab',inputs:useSlabStore.getState().inputs}));
    expect(saved.inputs.openingCount).toBe(2);
    expect(await importElementJsonPayload(saved,()=>{})).toBe(true);
    const result=analyzeSlab(useSlabStore.getState().inputs);
    expect(result.transferSlab!.lowerPunching.status).toBe('NOT_ASSESSED');
    const print=renderToStaticMarkup(<SlabWorkspace lang="en" version="test" sha="w5"/>);
    expect(print).toContain('Declared multiple openings');
    expect(print).toContain('NOT_ASSESSED');
  });
  it('all new PF/TP formulas and substitutions are valid KaTeX',()=>{
    const pf=analyzePadFooting(load('PF1-valid').inputs);
    for(const step of pf.steps) expect(()=>katex.renderToString(step.formula,{throwOnError:true})).not.toThrow();
    const tp=analyzeSlab(load('TP08-opening').inputs);
    for(const step of tp.steps.filter(s=>s.stepId.startsWith('slab.transfer.opening.')||s.stepId.startsWith('slab.transfer.punching.'))) {
      for(const text of [step.formulaLatex,step.substitutionLatex,...(step.workingGroups??[]).flatMap(g=>g.lines)]) expect(()=>katex.renderToString(text,{throwOnError:true})).not.toThrow();
    }
  });
});
