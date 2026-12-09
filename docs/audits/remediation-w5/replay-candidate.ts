import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { analyzePadFooting } from '../../../src/engine/padFootingSolver';
import { analyzeSlab } from '../../../src/engine/slabSolver';
import { importElementJsonPayload } from '../../../src/utils/elementTransfer';
import { usePadFootingStore } from '../../../src/store/usePadFootingStore';
import { useSlabStore } from '../../../src/store/useSlabStore';
const root=path.resolve('docs/audits/remediation-w5');
const load=(name:string)=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
const expected=load('expected.json');
const seal=load('expectation-seal.json');
const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'expected.json'))).digest('hex');
if(hash!==seal.expectedSha256) throw new Error('Sealed expected changed');
const cases=expected.cases.map((c:any)=>{
 const r=analyzePadFooting(c.inputs);
 return {id:c.id,inputs:c.inputs,target:c.target,expectedVerdict:c.verdict,blocked:r.blocked,raw:{flexureX:r.uls.flexureX,flexureY:r.uls.flexureY,onewayX:r.uls.oneWayShearX,onewayY:r.uls.oneWayShearY,punching:r.uls.punching},verdicts:r.verdicts,workings:r.steps};
});
const controls=[];
for(const id of ['PF1-valid','TP08-opening','TP08-off','TP04-overlap']) {
 const payload=load(id+'.hkstruct.json');
 let routed='';
 const imported=await importElementJsonPayload(payload,el=>{routed=el;});
 if(!imported) throw new Error('Import failed '+id);
 const inputs=id.startsWith('PF') ? usePadFootingStore.getState().inputs : useSlabStore.getState().inputs;
 const r=id.startsWith('PF') ? analyzePadFooting(inputs as any) : analyzeSlab(inputs as any);
 controls.push({id,imported,routed,inputs,...('transferSlab' in r ? {raw:r.transferSlab,workings:r.steps} : {raw:r.uls,workings:r.steps})});
}
const openings=expected.openings.map((c:any)=>{
 const inputs={...load('TP08-opening.hkstruct.json').inputs,openingWidthXmm:c.width,openingWidthYmm:c.width,openingOffsetXmm:c.offset};
 const r=analyzeSlab(inputs);
 return {expected:c,inputs,raw:r.transferSlab,workings:r.steps.filter(s=>s.stepId.startsWith('slab.transfer.opening.'))};
});
const data={at:new Date().toISOString(),expectedHash:hash,caseCount:cases.length,controlCount:controls.length,openingCount:openings.length,cases,controls,openings,humanSignoff:false,scope:'Candidate raw engineering payload; not native/browser E2E'};
fs.writeFileSync(path.join(root,'candidate-raw.json'),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({caseCount:cases.length,controlCount:controls.length,openingCount:openings.length,expectedHash:hash}));
