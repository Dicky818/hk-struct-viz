import fs from 'node:fs';
import crypto from 'node:crypto';
const dir=new URL('./',import.meta.url);
const name=new URL('exact-runtime-expected.json',dir);
if(fs.existsSync(name)) throw Error('Refusing sealed overwrite');
const old=JSON.parse(fs.readFileSync(new URL('expected.json',dir),'utf8'));
const bits=new DataView(new ArrayBuffer(8));
function next(x,up) {bits.setFloat64(0,x);const b=bits.getBigUint64(0);bits.setBigUint64(0,b+(up?1n:-1n));return bits.getFloat64(0);}
function ratio(axis,N,span=4) {
 const d=axis==='X'?492:476;
 const As=(Math.PI*16*16/4*1000/150)*4;
 const rho=100*As/(4000*d);
 const vc=(.79*Math.pow(rho,1/3)*Math.max(.67,Math.pow(400/d,.25))/1.25)*Math.pow(35/25,1/3);
 const q=N/(span*4), overhang=(span-.45)/2-d/1000;
 const V=4*overhang*((q+q)/2);
 return (V*1000/(4000*d))/vc;
}
const cases=[];
for(const c of old.cases.filter(c=>c.target===1 && ['flexure','onewayX','onewayY'].includes(c.kind))) {
 let inputs={...c.inputs};
 if(c.kind==='flexure') {
  const spacing=Math.PI*16*16/4;
  const As=(Math.PI*16*16/4*1000/spacing)*2.4;
  inputs={...inputs,barSpacingXMm:spacing,barSpacingYMm:spacing,thicknessMm:As/((.13/100)*2400)};
  if((.13/100*2400*inputs.thicknessMm)/As!==1) throw Error('Not exact flexure');
 } else {
  const axis=c.kind.at(-1);let matched=false;
  for(const span of [4,2.4,3,4.5,5,3.5,2.5]) {
   const vc=1/ratio(axis,1,span),N=vc;
   const candidates=[N];
   for(const up of [false,true]) {let x=N;for(let i=0;i<32;i++){x=next(x,up);candidates.push(x);}}
   const found=candidates.find(x=>ratio(axis,x,span)===1);
   if(found!==undefined) {inputs.nUlsKN=found;inputs[axis==='X'?'lxM':'lyM']=span;matched=true;break;}
  }
  if(!matched) throw Error('Not exact '+axis);
 }
 cases.push({kind:c.kind,inputs,expectedRawRatio:1,expectedVerdict:'PASS'});
}
const data={frozenAt:new Date().toISOString(),method:'Independent published formulas, binary64 Math runtime; representable input search only, no solver imports',priorPythonSeal:'exact-equality-seal.json; preserved, runtime math differences may affect one ULP',cases};
const raw=JSON.stringify(data,null,2)+'\n';fs.writeFileSync(name,raw);
fs.writeFileSync(new URL('exact-runtime-seal.json',dir),JSON.stringify({sha256:crypto.createHash('sha256').update(raw).digest('hex'),humanSignoff:false},null,2)+'\n');
console.log('SEALED exact runtime cases',cases.length);
