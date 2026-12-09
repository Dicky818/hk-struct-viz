const fs=require('fs'),path=require('path');
const {analyzeBeam}=require('./compiled/engine/beamSolver.js');
const {migrateAndValidateBeamInputs}=require('./compiled/utils/elementTransfer.js');
const results={};
for(const name of ['BEAM-centre','BEAM-offset','BEAM-below','BEAM-above']){
 const payload=JSON.parse(fs.readFileSync(path.join(__dirname,name+'.hkstruct.json'),'utf8'));
 const inputs=migrateAndValidateBeamInputs(payload.inputs);
 if(!inputs)throw Error('Import validation rejected '+name);
 const result=analyzeBeam(inputs);
 results[name]={importValidation:true,inputs,result};
 const tb=result.transferBeam;
 console.log(name,JSON.stringify({overallStatus:result.overallStatus,transferStatus:tb.status,reactions:result.reactions_kN,Mmax:result.maxSagging_kNm,d:result.d_mm,tie:tb.T_tie_kN,tieDCR:tb.tieUtilRatio,strutDCR:tb.strutUtilRatio,theta:[tb.thetaLeftDeg,tb.thetaRightDeg],labels:[result.saggingFlexure.mainBarLabel,result.saggingFlexure.compBarLabel,result.shear.linkLabel]}));
}
fs.writeFileSync(path.join(__dirname,'actual-solver-output.json'),JSON.stringify({release:'v0.15.1',sha:'7377333ac3e3ece53b9acd77e1cb4e498b469531',cases:results},null,2)+'\n');
