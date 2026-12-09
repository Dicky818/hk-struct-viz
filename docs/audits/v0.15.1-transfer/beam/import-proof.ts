import fs from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {importElementJsonPayload} from '/home/ubuntu/hk-struct-viz/src/utils/elementTransfer';
import {useBeamStore} from '/home/ubuntu/hk-struct-viz/src/store/useBeamStore';
const proof=[];
for(const name of ['BEAM-centre','BEAM-offset','BEAM-below','BEAM-above']){
 const payload=JSON.parse(fs.readFileSync('/home/ubuntu/transfer-audit151/beam/'+name+'.hkstruct.json','utf8'));
 let active='';
 const accepted=await importElementJsonPayload(payload,(el)=>{active=el});
 const stored=useBeamStore.getState().inputs;
 const equal=isDeepStrictEqual(stored,payload.inputs);
 if(!accepted||active!=='beam'||!equal)throw Error('Import mismatch '+name);
 proof.push({name,accepted,active,storedInputsExactlyEqual:equal});
}
fs.writeFileSync('/home/ubuntu/transfer-audit151/beam/import-proof.json',JSON.stringify({method:'exact v0.15.1 importElementJsonPayload -> useBeamStore.setInputs; Node headless, no browser/print',proof},null,2)+'\n');
console.log(proof);
