"""Supplement original seal: choose representable input by independent stated formulas, not solver outputs."""
import json, pathlib, math, hashlib, datetime
root=pathlib.Path(__file__).parent
out=root/'exact-equality-expected.json'
if out.exists(): raise SystemExit('Refusing overwrite')
frozen=json.loads((root/'expected.json').read_text())
def vc(axis):
 d=492. if axis=='X' else 476.
 as_total=((math.pi*16*16)/4*1000/150)*4
 rho=100*as_total/(4000*d)
 # Same published expression, with explicit binary64 intermediate arithmetic.
 depth=max(.67,math.pow(400/d,.25))
 vc25=.79*math.pow(rho,1/3)*depth/1.25
 return vc25*math.pow(35/25,1/3)
def ratio(c,scalar):
 if c['kind']=='flexure':
  Asmin=(.13/100)*2400*550
  Asprov=(((math.pi*16*16)/4*1000)/scalar)*2.4
  return Asmin/Asprov
 axis=c['kind'][-1];d=492. if axis=='X' else 476.
 q=scalar/(4*4);overhang=(4-.45)/2-d/1000
 V=4*overhang*((q+q)/2)
 v=V*1000/(4000*d)
 return v/vc(axis)
results=[]
for c in frozen['cases']:
 if c['target']!=1 or c['kind'] not in ['flexure','onewayX','onewayY']: continue
 key='barSpacingXMm' if c['kind']=='flexure' else 'nUlsKN'
 original=c['inputs'][key]
 candidates=[original]
 for direction in [-math.inf,math.inf]:
  value=original
  for _ in range(8):
   value=math.nextafter(value,direction);candidates.append(value)
 found=next((v for v in candidates if ratio(c,v)==1.),None)
 if found is None and c['kind']=='flexure':
  # Independent alternative: select spacing equal to one bar area so steel/m=1000.
  # Solve h from minimum steel, preserving minimum-steel rather than flexural branch.
  spacing=(math.pi*16*16)/4
  Asprov=(((math.pi*16*16)/4*1000)/spacing)*2.4
  h=Asprov/((.13/100)*2400)
  if ((.13/100)*2400*h)/Asprov!=1.: raise SystemExit('No exact alternate flexure')
  found=h;key='thicknessMm'
  inputs={**c['inputs'],'thicknessMm':h,'barSpacingXMm':spacing,'barSpacingYMm':spacing}
 else:
  if found is None: raise SystemExit('No exactly representable ratio for '+c['kind'])
  inputs={**c['inputs'],key:found}
  if c['kind']=='flexure':inputs['barSpacingYMm']=found
 results.append(dict(kind=c['kind'],inputs=inputs,expectedRawRatio=1.,expectedVerdict='PASS',scalar=found,originalScalar=original))
data=dict(frozenAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),method='Independent Python binary64 formulas and nextafter inputs, no product import; supplementary seal only',cases=results)
raw=(json.dumps(data,indent=2)+'\n').encode();out.write_bytes(raw)
(root/'exact-equality-seal.json').write_text(json.dumps(dict(sha256=hashlib.sha256(raw).hexdigest(),humanSignoff=False),indent=2)+'\n')
print(json.dumps(data))
