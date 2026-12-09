const fs=require('fs'),path=require('path');
const {analyzeBeam}=require('./compiled/engine/beamSolver.js');
const payload=JSON.parse(fs.readFileSync(path.join(__dirname,'BEAM-centre.hkstruct.json'),'utf8'));
const b=payload.inputs;
// Independent resistance and direct-truss statics for a prescribed diagnostic geometry.
// z=.85d is deliberately the production's declared geometry ONLY for isolating the tolerance decision.
// gammaG=1.4 makes the frame and STM actions coexistent, unlike the primary gammaG=1 oracle.
const As=8*Math.PI*40*40/4,d=2600-50-16-40/2,z=.85*d;
const Pkcrit=.87*500*As*z/(1.4*1500*1000);
const cases=[];
for(const ratio of [.9999995,1.0000005]){
 const inputs={...b,pointLoadGk:Pkcrit*ratio,loadCases:b.loadCases.map(c=>({...c,gammaG:1.4}))};
 const id=ratio<1?'BEAM-threshold-below':'BEAM-threshold-above';
 fs.writeFileSync(path.join(__dirname,id+'.hkstruct.json'),JSON.stringify({...payload,inputs},null,2)+'\n');
 const a=analyzeBeam(inputs);
 cases.push({id,file:id+'.hkstruct.json',targetRatio:ratio,inputs,actual:a});
}
fs.writeFileSync(path.join(__dirname,'threshold-probe.json'),JSON.stringify({diagnosticOnly:true,Pkcrit_kN:Pkcrit,geometry:'prescribed production z=.85d, NOT a CoP mandated formula; direct statics independently calculated',cases},null,2)+'\n');
console.log(cases.map(c=>({rawDCR:c.actual.transferBeam.tieUtilRatio,overall:c.actual.overallStatus,transfer:c.actual.transferBeam.status,tieTrace:c.actual.steps.find(s=>s.stepId==='beam.transfer.stm_tie_web').status})));
