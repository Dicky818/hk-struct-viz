// Run: node --require /path/to/tsx/dist/cjs/index.cjs replay.cjs /path/to/read-only-v0.15.1
const {readFileSync, writeFileSync}=require('node:fs'), path=require('node:path');
const repo=path.resolve(process.argv[2]||process.cwd());
const {HK_BEAM_PRESETS,analyzeBeam}=require(path.join(repo,'src/engine/beamSolver.ts'));
const {execFileSync}=require('node:child_process');
if(execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!=='7377333ac3e3ece53b9acd77e1cb4e498b469531')throw Error('Replay requires v0.15.1');
const A={id:'LC-A',name:'LC-A: factored base column load',enabled:true,gammaG:1.4,gammaGMin:1,gammaQ:1.6,patternMode:'all-spans',extraPoint_kN:0,extraUdl_kNm:0,axialScale:1.4};const B={...A,id:'LC-B',name:'LC-B: same column + 1700 kN design action',extraPoint_kN:1700};
const out={};const put=(name,data)=>writeFileSync(path.join(__dirname,name),JSON.stringify(data,null,2)+'\n');
for(const [id,cases] of Object.entries({'AB':[A,B],'BA':[B,A]})){
 const i={...HK_BEAM_PRESETS.transferBeam.inputs,includeSelfWeight:false,gkExtra:0,qk:0,tdlGkPeak:0,tdlQkPeak:0,pointLoadGk:500,pointLoadQk:0,pointLoadPosM:3,axialNk:0,transferColWidthMm:300,transferColDepthMm:300,activeLoadCaseId:'envelope',loadCases:cases};
 put(`TB-ENV-${id}.hkstruct.json`,{app:'HKStructViz',schemaVersion:'2.0.0',version:'0.15.1',element:'beam',inputs:i});
 const r=analyzeBeam(i);const t=r.transferBeam;
 out[id]={point_kN:t.Pd_col_kN,R_left_kN:t.R_left_kN,R_right_kN:t.R_right_kN,topBearingMPa:t.sigmaNodeTopCCC_MPa,strutStressMPa:t.sigmaStrutMPa,tie_kN:t.T_tie_kN,env_M_kNm:r.maxSagging_kNm,overall:r.overallStatus,transfer:t.status,stepVerdicts:r.steps.filter(x=>x.stepId.startsWith('beam.transfer')).map(x=>[x.stepId,x.status]),governingCaseSagging:r.governingCaseSagging,governingCaseShear:r.governingCaseShear};
}
put('actual.json',out);console.log(JSON.stringify(out));
