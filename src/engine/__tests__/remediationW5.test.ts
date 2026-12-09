import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { analyzePadFooting, type PadFootingInputs } from '../padFootingSolver';
import { evaluateTransferSlab } from '../transferSlabDesign';
import type { SlabInputs } from '../../types/slab';
const dir = new URL('../../../docs/audits/remediation-w5/', import.meta.url);
const frozen = JSON.parse(fs.readFileSync(new URL('expected.json',dir),'utf8'));
const fixture = (name:string) => JSON.parse(fs.readFileSync(new URL(name+'.hkstruct.json',dir),'utf8')).inputs;
const near = (a:number,b:number) => expect(Math.abs(a-b)).toBeLessThanOrEqual(Math.max(1e-9,Math.abs(b)*1e-12));

describe('W5 independently sealed capacity boundaries', () => {
  for (const c of frozen.cases) it(c.id, () => {
    const r=analyzePadFooting(c.inputs as PadFootingInputs);
    expect(r.blocked).toBe(false);
    const actual = c.kind==='flexure' ? r.uls.flexureX : c.kind==='onewayX' ? r.uls.oneWayShearX : c.kind==='onewayY' ? r.uls.oneWayShearY : r.uls.punching;
    near(c.kind==='face' ? r.uls.punching.vMaxMPa : actual.utilRatio,c.target);
    if(c.kind==='face') expect(r.uls.punching.faceVerdict).toBe(c.verdict);
    else expect(actual.verdict).toBe(c.verdict);
    if(c.kind==='flexure') expect(r.uls.flexureY.verdict).toBe(c.verdict);
  });
  it('retains 1um geometry and near-zero eccentricity classifications',()=>{
    const pf=fixture('PF1-valid');
    const nearEdge=analyzePadFooting({...pf,lxM:1.902001,lyM:1.902001});
    expect(nearEdge.uls.punching.perimeterInsideFooting).toBe(false);
    expect(nearEdge.verdicts.ulsPunching).toBe('NOT_ASSESSED');
    const inside=analyzePadFooting({...pf,lxM:1.902004,lyM:1.902004});
    expect(inside.uls.punching.perimeterInsideFooting).toBe(true);
    const negligible=analyzePadFooting({...pf,mxUlsKNm:0.0000005,myUlsKNm:0.0000005});
    expect(negligible.uls.punching.eccentricityWarning).toBe(false);
    const nonzero=analyzePadFooting({...pf,mxUlsKNm:0.000002});
    expect(nonzero.uls.punching.eccentricityWarning).toBe(true);
    const oneway=analyzePadFooting({...pf,lxM:1.434001});
    expect(oneway.uls.oneWayShearX.applicable).toBe(false);
  });
});

describe('W5 Fig6.14 conservative exception guards and D3 controls',()=>{
  for(const c of frozen.openings) it(`hole ${c.width} ${c.position}`,()=>{
    const r=evaluateTransferSlab({...fixture('TP08-opening'),openingWidthXmm:c.width,openingWidthYmm:c.width,openingOffsetXmm:c.offset} as SlabInputs);
    expect(r.transferSlab.openingIgnoredSmall).toBe(false);
    near(r.transferSlab.openingDeductMm,c.deduct);
  });
  it('uses h not d for width eligibility but does not credit unknown adjacency',()=>{
    // h=600, top d=477: w=275 is below h/2 but above d/2; c/4=300.
    const r=evaluateTransferSlab({...fixture('TP08-opening'),thicknessMm:600,openingWidthXmm:275,openingWidthYmm:275,openingOffsetXmm:2200} as SlabInputs);
    const step=r.steps.find(s=>s.stepId==='slab.transfer.opening.width_guard')!;
    expect(step).toBeDefined();
    expect(step.substitutionLatex).toContain('600');
    expect(step.substitutionLatex).toContain('300');
    expect(step.noteEn).toContain('eligible');
    expect(r.transferSlab.openingIgnoredSmall).toBe(false);
    expect(r.transferSlab.openingDeductMm).toBeGreaterThan(0);
  });
  for(const delta of [-.001,0,.001]) it(`6d nearest-edge distance ${delta}`,()=>{
    const r=evaluateTransferSlab({...fixture('TP08-opening'),openingOffsetXmm:600+400+6*2077+delta} as SlabInputs);
    expect(r.transferSlab.openingWithin6d).toBe(delta<0);
    expect(r.transferSlab.openingDeductMm>0).toBe(delta<0);
  });
  it('declared multiple holes cannot borrow the single-hole exemption',()=>{
    const inp={...fixture('TP08-opening'),openingCount:2,openingWidthXmm:299.999,openingWidthYmm:299.999};
    const r=evaluateTransferSlab(inp as SlabInputs);
    expect(r.transferSlab.openingIgnoredSmall).toBe(false);
    expect(r.transferSlab.lowerPunching.status).toBe('NOT_ASSESSED');
    expect(r.transferSlab.lowerPunching.notAssessedReasonEn).toContain('multiple');
  });
  it('TP08/off keep sealed deduction and gross/effective perimeter',()=>{
    const on=evaluateTransferSlab(fixture('TP08-opening'));
    const off=evaluateTransferSlab(fixture('TP08-off'));
    near(on.transferSlab.openingDeductMm,frozen.tp08.deduct);
    near(on.transferSlab.lowerPunching.u1GrossMm,frozen.tp08.gross);
    near(on.transferSlab.lowerPunching.u1Mm,frozen.tp08.effective);
    expect(off.transferSlab.openingDeductMm).toBe(0);
    expect(off.transferSlab.lowerPunching.u1GrossMm).toBe(frozen.tp08.gross);
  });
  it('TP04 retains both NOT_ASSESSED and global control',()=>{
    const r=evaluateTransferSlab(fixture('TP04-overlap'));
    expect(r.transferSlab.upperPunching.status).toBe('NOT_ASSESSED');
    expect(r.transferSlab.lowerPunching.status).toBe('NOT_ASSESSED');
    expect(r.transferSlab.status).toBe('NOT_ASSESSED');
  });
});

describe('W5 source split product workings',()=>{
  it('PF exact source per equation/table/interface',()=>{
    const r=analyzePadFooting(fixture('PF1-valid'));
    const byId=(id:string)=>r.steps.find(s=>s.id===id)!;
    expect(byId('pf.sls.settlement').source.pdfPage).toBe(57);
    expect(byId('pf.uls.minimum_steel.x').source.pdfPage).toBe(150);
    expect(byId('pf.uls.punching.face').source.equationNo).toBe('Eq. 6.42');
    expect(byId('pf.uls.punching.face').source.pdfPage).toBe(87);
    expect(byId('pf.uls.punching.outer').source.equationNo).toBe('Eq. 6.43');
    expect(byId('pf.uls.punching.outer').source.pdfPage).toBe(87);
  });
  it('TP separates widths, radial algorithm, face and outer source',()=>{
    const r=evaluateTransferSlab(fixture('TP08-opening'));
    const byId=(id:string)=>r.steps.find(s=>s.stepId===id)!;
    expect(byId('slab.transfer.opening.width_guard').copSource.pdfPage).toBe(89);
    expect(byId('slab.transfer.opening.radial').copSource.pdfPage).toBe(90);
    expect(byId('slab.transfer.opening.radial').formulaKind).toBe('numerical');
    expect(byId('slab.transfer.punching.face').copSource.equationNo).toBe('Eq. 6.42');
    expect(byId('slab.transfer.punching.outer').copSource.equationNo).toBe('Eq. 6.43');
  });
});
