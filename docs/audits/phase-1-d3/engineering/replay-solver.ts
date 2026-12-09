import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { analyzeBeam } from '../../../../src/engine/beamSolver';
import { analyzeSlab } from '../../../../src/engine/slabSolver';
import { analyzePadFooting } from '../../../../src/engine/padFootingSolver';
import { importElementJsonPayload } from '../../../../src/utils/elementTransfer';
import { useBeamStore } from '../../../../src/store/useBeamStore';
import { useSlabStore } from '../../../../src/store/useSlabStore';
import { parsePadFootingProject, usePadFootingStore } from '../../../../src/store/usePadFootingStore';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../..');
const sha=(p:string)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const seal=JSON.parse(fs.readFileSync(path.join(here,'expectation-seal.json'),'utf8'));
const expected=JSON.parse(fs.readFileSync(path.join(here,'expected.json'),'utf8'));
function invariant(ok:boolean,msg:string){if(!ok)throw new Error(msg);}
function verify(){
  invariant(sha(path.join(here,'expected.json'))===seal.expectedSHA256,'Frozen expected changed');
  invariant(sha(path.join(here,'freeze-independent.py'))===seal.independentScriptSHA256,'Independent script changed');
  for(const [p,h] of Object.entries(seal.sourceSHA256)) invariant(sha(path.join(root,p))===h,'Solver source changed: '+p);
  for(const [p,h] of Object.entries(seal.fixtureSHA256)) invariant(sha(path.join(here,'fixtures',p))===h,'Fixture changed: '+p);
}
verify();
const startedUtc=new Date().toISOString();
const checks:any[]=[]; const outputs:Record<string,any>={}; const imports:any[]=[];
function cmp(id:string,field:string,want:any,got:any,tolerance=0,unit='—'){
  const numeric=typeof want==='number';
  const delta=numeric && typeof got==='number'?got-want:null;
  const ok=numeric?typeof got==='number' && Number.isFinite(got) && Math.abs(delta as number)<=tolerance:JSON.stringify(want)===JSON.stringify(got);
  checks.push({id,field,expected:want,actual:got,delta,tolerance,unit,match:ok});
}
const T=expected.tolerances;
let priorPF:any;
for(const [id,e0] of Object.entries(expected.cases)){
  const e:any=e0;
  const fixture=JSON.parse(fs.readFileSync(path.join(here,'fixtures',id+'.hkstruct.json'),'utf8'));
  let active='';
  const success=await importElementJsonPayload(fixture,el=>{active=el;});
  const inp=active==='beam'?useBeamStore.getState().inputs:active==='slab'?useSlabStore.getState().inputs:usePadFootingStore.getState().inputs;
  imports.push({id,success,active,inputDeepEqual:JSON.stringify(inp)===JSON.stringify(fixture.inputs)});
  cmp(id,'import.success',true,success);cmp(id,'import.element',fixture.element,active);
  // Object-key ordering may differ after parser default merge; compare each original field.
  for(const [k,v] of Object.entries(fixture.inputs))cmp(id,'import.inputs.'+k,v,(inp as any)[k]);
  if(active==='beam'){
    const r=analyzeBeam(inp as any),tb=r.transferBeam!;
    outputs[id]={overallStatus:r.overallStatus,transferBeam:tb,
      steps:r.steps.filter(s=>['beam.transfer.stm_strut_nodes','beam.transfer.scope_gate'].includes(s.stepId))};
    cmp(id,'Pd_kN',e.Pd_kN,tb.Pd_col_kN,T.force_kN,'kN');
    cmp(id,'sigmaTopMPa',e.sigmaTopMPa,tb.sigmaNodeTopCCC_MPa,T.stress_MPa,'MPa');
    cmp(id,'topBearingLimitMPa',e.topBearingLimitMPa,tb.fcbBedded_MPa,T.stress_MPa,'MPa');
    cmp(id,'topBearingUtilRatio',e.topBearingUtilRatio,tb.topBearingUtilRatio,T.dimensionless);
    cmp(id,'governingTopBearing',e.governingTopBearing,tb.governingCaseIds.topBearing);
    cmp(id,'local',e.local,tb.localCheckStatus);cmp(id,'overall',e.overall,r.overallStatus);
    cmp(id,'enabledCaseIds',Object.keys(e.byCase).sort(),tb.caseResults.map(c=>c.caseId).sort());
    for(const c of tb.caseResults){
      const ex=e.byCase[c.caseId];
      for(const f of ['Pd_kN','wd_kNm','R_left_kN','R_right_kN','sigmaTopMPa'])
        cmp(id,c.caseId+'.'+f,ex[f],(c as any)[f],f==='sigmaTopMPa'?T.stress_MPa:T.force_kN,f==='sigmaTopMPa'?'MPa':f==='wd_kNm'?'kN/m':'kN');
    }
  }else if(active==='slab'){
    const r=analyzeSlab(inp as any),tp=r.transferSlab!;
    outputs[id]={overallStatus:r.overallStatus,transferSlab:tp,
      steps:r.steps.filter(s=>s.stepId.startsWith('slab.transfer.') && /punch|scope/.test(s.stepId))};
    for(const f of ['dTopAvgMm','openingDeductMm'])cmp(id,f,e[f],(tp as any)[f],T.length_mm,'mm');
    for(const f of ['u1GrossMm','u1Mm'])cmp(id,f,e[f],(tp.lowerPunching as any)[f],T.length_mm,'mm');
    if(id==='TP04-overlap'){
      cmp(id,'u0Mm',e.u0Mm,tp.lowerPunching.u0Mm,T.length_mm,'mm');
      cmp(id,'overlappingFootprints',true,tp.overlappingFootprints);
      cmp(id,'upperPunching',e.upperPunching,tp.upperPunching.status);
      cmp(id,'lowerPunching',e.lowerPunching,tp.lowerPunching.status);
    }else{
      cmp(id,'dxTopMm',e.dxTopMm,tp.dxTopMultiMm,T.length_mm,'mm');
      cmp(id,'dyTopMm',e.dyTopMm,tp.dyTopMultiMm,T.length_mm,'mm');
      cmp(id,'openingWithin6d',e.openingWithin6d,tp.openingWithin6d);
      cmp(id,'openingIgnoredSmall',e.openingIgnoredSmall,tp.openingIgnoredSmall);
      cmp(id,'local',e.local,tp.localCheckStatus);
    }
    cmp(id,'overall',e.overall,r.overallStatus);
  }else{
    const r=analyzePadFooting(inp as any); outputs[id]=r;
    cmp(id,'blocked',e.blocked,r.blocked);cmp(id,'verdicts',e.verdicts,r.verdicts);
    cmp(id,'allowableKPa',e.allowableKPa,r.sls.allowableKPa,T.pressure_kPa,'kPa');
    cmp(id,'utilization',e.utilization,r.sls.utilization,T.dimensionless);
    const n=e.numeric;
    for(const f of ['areaM2','footingSelfWeightKPa','backfillKPa','nTotalBaseKN'])cmp(id,f,n[f],(r.sls as any)[f],f==='nTotalBaseKN'?T.force_kN:T.pressure_kPa,f==='areaM2'?'m²':f==='nTotalBaseKN'?'kN':'kPa');
    cmp(id,'qMaxKPa',n.qMaxKPa,r.sls.grossCorners.qMax,T.pressure_kPa,'kPa');
    cmp(id,'qMinKPa',n.qMinKPa,r.sls.grossCorners.qMin,T.pressure_kPa,'kPa');
    cmp(id,'qNetSlsKPa',n.qNetSlsKPa,r.sls.netCorners.qMax,T.pressure_kPa,'kPa');
    cmp(id,'pUlsKPa',n.pUlsKPa,r.uls.netCorners.qMax,T.pressure_kPa,'kPa');
    // Invalid-state demand/geometry may remain diagnostic; no capacity PASS may remain.
    if(!e.blocked){
      for(const axis of ['X','Y']){
        const ex=n.directions[axis],flex=(r.uls as any)['flexure'+axis],shear=(r.uls as any)['oneWayShear'+axis];
        for(const f of ['dMm','cantileverM','momentKNm','kValue','zMm','asReqTotalMm2','asMinTotalMm2','asProvTotalMm2','utilRatio','rhoPct'])
          cmp(id,axis+'.'+f,ex[f],flex[f],f.includes('Mm2')?T.area_mm2:f==='momentKNm'?T.moment_kNm:f==='dMm'||f==='zMm'?T.length_mm:T.dimensionless,f.includes('Mm2')?'mm²':f==='momentKNm'?'kN·m':f==='dMm'||f==='zMm'?'mm':f==='cantileverM'?'m':'—');
        for(const f of ['shearKN','vMPa','vcMPa'])cmp(id,axis+'.'+f,ex[f],shear[f],f==='shearKN'?T.force_kN:T.stress_MPa,f==='shearKN'?'kN':'MPa');
        cmp(id,axis+'.shearUtilRatio',ex.shearUtilRatio,shear.utilRatio,T.dimensionless);
      }
    }
    for(const [f,v] of Object.entries(n.punching))cmp(id,'punching.'+f,v,(r.uls.punching as any)[f],f.includes('MPa')?T.stress_MPa:f==='vPunchKN'?T.force_kN:f.includes('Mm')?T.length_mm:T.dimensionless,f.includes('MPa')?'MPa':f==='vPunchKN'?'kN':f.includes('Mm')?'mm':f==='areaInsideM2'?'m²':'—');
    if(id==='PF1-valid')priorPF=r;
    if(id==='PF1-restored')cmp(id,'restoredResultExact',priorPF,r);
  }
}
const nullResult=outputs['PF1-null'];
cmp('PF1-null','allAssessedLocalChecksBlocked',true,Object.entries(nullResult.verdicts).filter(([k])=>!['settlement','slidingOverturning'].includes(k)).every(([,v])=>v==='BLOCKED'));
cmp('TB-ENV-BA','orderInvariantTopBearing',outputs['TB-ENV-AB'].transferBeam.sigmaNodeTopCCC_MPa,outputs['TB-ENV-BA'].transferBeam.sigmaNodeTopCCC_MPa);
cmp('TP08-off','grossPerimeterInvariant',outputs['TP08-opening'].transferSlab.lowerPunching.u1GrossMm,outputs['TP08-off'].transferSlab.lowerPunching.u1GrossMm);
// Mandatory-field migration diagnostic: not conflated with explicit-null acceptance.
const omitted=JSON.parse(fs.readFileSync(path.join(here,'fixtures/PF1-valid.hkstruct.json'),'utf8'));
delete omitted.inputs.soilBearingKPa;
const parsedOmitted=parsePadFootingProject(omitted)!;
const omittedResult=analyzePadFooting(parsedOmitted);
const diagnostic={id:'PF1-omitted-qa',originalFieldPresent:false,parserSoilBearingKPa:parsedOmitted.soilBearingKPa,
  blocked:omittedResult.blocked,slsBearing:omittedResult.verdicts.slsBearing,
  expected:expected.diagnostics['PF1-omitted-qa'],
  discrepancy:!omittedResult.blocked || omittedResult.verdicts.slsBearing!=='BLOCKED'};
verify();
const report={startedUtc,finishedUtc:new Date().toISOString(),
  solverGitHead:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  solverSourceTreeSHA256:seal.solverSourceTreeSHA256,expectedSHA256:seal.expectedSHA256,
  summarySHA256:seal.summarySHA256,inputsVerifiedBeforeAndAfter:true,signoff:'draft only',humanSignoffs:'0/3',
  counts:{fixtures:9,assertions:checks.length,matched:checks.filter(c=>c.match).length,
          discrepancies:checks.filter(c=>!c.match).length,diagnosticDiscrepancies:diagnostic.discrepancy?1:0},
  imports,checks,diagnostic,outputs};
fs.writeFileSync(path.join(here,'solver-comparison.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,discrepancies:checks.filter(c=>!c.match),diagnostic},null,2));
// Diagnostic known defect is reported, not silently converted into a suite pass.
process.exitCode=checks.some(c=>!c.match)||diagnostic.discrepancy?1:0;
