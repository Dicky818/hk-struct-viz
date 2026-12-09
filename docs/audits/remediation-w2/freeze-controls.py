"""Append-only supplemental expectations; original fixture/seal untouched."""
import pathlib,json,hashlib,math,datetime
root=pathlib.Path(__file__).resolve().parent
base=json.loads((root/'fixtures.json').read_text())['cases'][3]['inputs']
controls=[]
for id,case,bx,by in [('Y-control-unequal-steel','case6_two_long_disc',.26,.40),('X-control-unequal-steel','case5_two_short_disc',.40,.26)]:
    i=dict(base,slabType='two-way',twoWayCase=case,lxM=6,lyM=6,thicknessMm=600,coverMm=30,barDiaX=25,barSpacingXmm=100,barDiaY=12,barSpacingYmm=300,topBarDia=20,topBarSpacingMm=150,fcu=40,gkFinishesKPa=12,qkImposedKPa=2)
    n=1.4*(.6*24.5+12)+1.6*2
    dx=600-30-25/2; dy=600-30-25-12/2
    controls.append(dict(id=id,inputs=i,expected=dict(n=n,Vx=bx*n*6,Vy=by*n*6,governingDirection='Y' if by>bx else 'X',dx=dx,dy=dy),source='Table6.7 printed59/PDF73, square panel; loads geometry arithmetic. Directional effective tension-steel/support pairing remains unresolved: HOLD.'))
# Exact v=vc is a model-dependent diagnostic, not an approved boundary rule.
# CoP 6.1.5.7(d) says less than; (f) says does not exceed. Hold remains mandatory.
x=dict(json.loads((root/'fixtures.json').read_text())['cases'][0]['inputs'])
vc=.4809948847354622; u=11740; d=745
V=vc*u*d/1000
n=V/100
x['gkFinishesKPa']=(n-1.6*2)/1.4-.8*24.5
controls.append(dict(id='punching-equality-review-held',inputs=x,expected=dict(V=V,n=n,v=vc,vc=vc),source='Conditional equality load derived from presealed vc and Eq6.43, not engineering interpretation of equality.'))
p=root/'controls.json';p.write_text(json.dumps(controls,indent=2)+'\n')
seal=dict(createdUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),stage='Supplemental independent controls, sealed before executing these new tests',hashes={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest(), 'sources/table67-pdf73.txt':hashlib.sha256((root/'sources/table67-pdf73.txt').read_bytes()).hexdigest()},humanSignoff=False)
(root/'controls-seal.json').write_text(json.dumps(seal,indent=2)+'\n')
print('Frozen 2 direction controls and 1 equality HOLD control; no directional steel or boundary approval.')
