#!/usr/bin/env node
/** Compare all pre-existing numerical/design outputs; additions of sample metadata are allowed.
 * node scripts/qa_beam_station_design_parity.cjs ORIGINAL_WORKTREE CANDIDATE_WORKTREE OUTPUT.json
 * Requires the candidate's normal locked npm installation, not an installation in the baseline.
 */
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), crypto=require('node:crypto'), cp=require('node:child_process');
const [oldRoot,newRoot,dest]=process.argv.slice(2).map(x=>path.resolve(x));
if (!dest) throw Error('expected baseline, candidate and output paths');
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'hkstruct-station-parity-'));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const revision=r=>cp.execFileSync('git',['-C',r,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const read=(root,name)=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8')).inputs;
try {
 const bundler=require(require.resolve('esbuild',{paths:[newRoot]}));
 const solver=(root,n)=>{const out=path.join(scratch,n+'.cjs');bundler.buildSync({entryPoints:[path.join(root,'src/engine/beamSolver.ts')],outfile:out,bundle:true,platform:'node',format:'cjs'});return require(out).analyzeBeam;};
 const old=solver(oldRoot,'old'), now=solver(newRoot,'new');
 const a=read(oldRoot,'docs/audits/remediation-w4/station.hkstruct.json'), t=read(oldRoot,'docs/audits/remediation-w3/fixtures/TB-ENV-AB.hkstruct.json');
 const cases={'single-UDL':a,'point-60':{...a,pointLoadGk:60,pointLoadPosM:3},'point-60-half-case':{...a,pointLoadGk:60,pointLoadPosM:3,activeLoadCaseId:'QA-HALF'},'point-60-envelope':{...a,pointLoadGk:60,pointLoadPosM:3,activeLoadCaseId:'envelope'},'two-equal':{...a,supportType:'continuous',spanCount:2,spanMode:'equal',spanLengthsM:[6,6]},'two-unequal':{...a,supportType:'continuous',spanCount:2,spanMode:'unequal',spanLengthsM:[6,4],pointLoadGk:60,pointLoadPosM:2.3},'transfer-envelope':t};
 const rows=[];
 for(const [id,input] of Object.entries(cases)){
  const l=JSON.parse(JSON.stringify(old(input))), r=JSON.parse(JSON.stringify(now(input)));let count=0, additions=new Set(),diff=[];
  function walk(x,y,k){if(Array.isArray(x)){if(!Array.isArray(y)||x.length!==y.length){diff.push({k,reason:'length',from:x.length,to:y?.length});return;}x.forEach((e,i)=>walk(e,y[i],`${k}[${i}]`));}
    else if(x!==null && typeof x==='object'){if(!y||typeof y!=='object'){diff.push({k,reason:'missing-object'});return;}for(const p of Object.keys(x))walk(x[p],y[p],k+'.'+p);for(const p of Object.keys(y))if(!Object.hasOwn(x,p))additions.add((k+'.'+p).replace(/\[\d+\]/g,'[*]'));}
    else {count++;if(x!==y)diff.push({k,from:x,to:y});}}
  walk(l,r,'result');rows.push({id,inputSHA256:sha(JSON.stringify(input)),existingScalarFields:count,stationRows:l.stations.length,addedMetadataPaths:[...additions].sort(),differences:diff});
 }
 const result={originalRevision:revision(oldRoot),candidateRevision:revision(newRoot),purpose:'Exact before/after comparison of existing fields, not independent structural certification.',passed:rows.filter(r=>!r.differences.length).length,executed:rows.length,cases:rows};
 fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n');console.log(`${result.passed}/${result.executed} fixtures identical on every existing field; ${rows.reduce((a,r)=>a+r.existingScalarFields,0)} field comparisons.`);if(result.passed!==result.executed)process.exitCode=1;
} finally {fs.rmSync(scratch,{recursive:true,force:true});}
