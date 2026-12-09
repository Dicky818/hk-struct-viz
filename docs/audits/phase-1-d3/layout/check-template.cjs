// Run from any directory after installing the repository's locked node_modules.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path');
const Module = require('node:module');
const { createElement: h } = require('react');
const { renderToStaticMarkup: render } = require('react-dom/server');
const root = path.resolve(__dirname, '../../../..');
const file = path.join(root, 'skills/hkstructviz-element-layout/templates/ElementWorkspace.tsx.tmpl');
const script = require('esbuild').transformSync(fs.readFileSync(file,'utf8'), { loader:'tsx', jsx:'automatic', format:'cjs' });
const tmpl = new Module(file, module); tmpl.filename=file; tmpl.paths=Module._nodeModulePaths(root); tmpl._compile(script.code,file);
const {ElementWorkspaceTemplate: Workspace, pickCut} = tmpl.exports;
const sample = {caseId:'LC-B',stationId:'S1/right',xM:1.25,mKNm:47.3512,vKN:-8.125,nKN:12.625};
const other = {...sample,caseId:'LC-A',mKNm:-105};
const left = {...sample,stationId:'S1/left',vKN:17.875};
const select = () => {}, seen = [];
const rr = key => (row,cb) => { seen.push(key); assert.strictEqual(row,sample); if(key!=='print') assert.strictEqual(cb,select); return h('span',null,key); };
const p = {version:'0.16.0',sha:'fixture',revision:'rev2',caseId:'LC-B',stationId:'S1/right',result:{revision:'rev2',cuts:[other,left,sample]},onStation:select,activate3D:()=>{},onReset:()=>{},threeActive:true,render3D:rr('3d'),renderDiagram:rr('svg'),renderPrintSVG:rr('print')};
let passed=0; function check(name,f){ f(); passed++; console.log('PASS',name); }
check('same revision, case and right side of discontinuity',()=>assert.strictEqual(pickCut(p),sample));
check('3D, diagram and print get identical unrounded sample; both selectors share callback',()=>{const html=render(h(Workspace,p));assert.deepEqual(seen,['3d','svg','print']);assert.ok(html.includes('data-value="47.3512"'));assert.ok(html.includes('data-x-m="1.25"'));});
check('deferred mode does not call 3D renderer',()=>{seen.length=0; const html=render(h(Workspace,{...p,threeActive:false}));assert.deepEqual(seen,['svg','print']);assert.ok(html.includes('Activate 3D'));});
for(const [name,patch] of Object.entries({stale:{revision:'rev3'},invalid:{result:null},absent:{caseId:'LC-C'},ambiguous:{result:{revision:'rev2',cuts:[sample,sample]}},nonfinite:{result:{revision:'rev2',cuts:[{...sample,vKN:NaN}]}}})){
  check('block '+name+' without any old renderers or action values',()=>{seen.length=0; const html=render(h(Workspace,{...p,...patch})); assert.ok(html.includes('element-blocked')); assert.ok(!html.includes('element-action-M')); assert.deepEqual(seen,[]);});
}
console.log(`${passed}/8 template contract checks (synthetic SSR, not production WebGL or engineering sign-off).`);
