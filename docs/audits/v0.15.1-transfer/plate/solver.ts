import fs from 'node:fs';
import path from 'node:path';
import { analyzeSlab } from '/home/ubuntu/hk-struct-viz/src/engine/slabSolver.ts';
import { HK_SLAB_PRESETS, useSlabStore } from '/home/ubuntu/hk-struct-viz/src/store/useSlabStore.ts';
import { importElementJsonPayload } from '/home/ubuntu/hk-struct-viz/src/utils/elementTransfer.ts';
const dir='/home/ubuntu/transfer-audit151/plate';
if(process.argv.includes('--seed')) {
 fs.writeFileSync(path.join(dir,'preset-inputs.json'),JSON.stringify(HK_SLAB_PRESETS.transfer_plate.inputs,null,2)+'\n');
} else {
 const summary=[];
 for(const file of fs.readdirSync(dir).filter(x=>x.endsWith('.hkstruct.json')).sort()) {
  const payload=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  let active='';
  const imported=await importElementJsonPayload(payload,(el)=>{active=el;});
  const inputs=useSlabStore.getState().inputs;
  if(!imported||active!=='slab'||JSON.stringify(inputs)!==JSON.stringify(payload.inputs)) {
   // Property ordering differs after default merge: compare values instead.
   if(!imported||active!=='slab'||Object.keys(payload.inputs).some(k=>inputs[k]!==payload.inputs[k])) throw Error('Import mismatch '+file);
  }
  const result=analyzeSlab(inputs);
  fs.writeFileSync(path.join(dir,file.replace('.hkstruct.json','.solver.json')),JSON.stringify({source:'Actual v0.15.1 analyzeSlab after actual importElementJsonPayload; not browser download',imported,activeElement:active,inputs,result},null,2)+'\n');
  summary.push({file,imported,active,overall:result.overallStatus,transfer:result.transferSlab?.status,punching:result.punching.status,upper:result.transferSlab?.upperPunching.status,lower:result.transferSlab?.lowerPunching.status,minSteel:result.transferSlab?.stmMinSteelOk,upperRatio:result.transferSlab?.upperPunching.v1OverVc,lowerRatio:result.transferSlab?.lowerPunching.v1OverVc,deflection:result.deflection.status,cracking:result.cracking.status});
 }
 fs.writeFileSync(path.join(dir,'solver-summary.json'),JSON.stringify(summary,null,2)+'\n');
 console.log(JSON.stringify(summary,null,2));
}
