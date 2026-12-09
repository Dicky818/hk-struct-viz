"""Independent arithmetic; no product imports and no solver-derived expected values."""
import json, math, hashlib, pathlib, datetime
root = pathlib.Path(__file__).parent
out = root / 'expected.json'
if out.exists():
    raise SystemExit('Refusing to overwrite sealed expected.json')
phase = pathlib.Path('/home/ubuntu/hksv-phase1/docs/audits/phase-1-d3/engineering/fixtures')
fixtures = {}
for name in ['PF1-valid', 'TP08-opening', 'TP08-off', 'TP04-overlap']:
    raw = (phase / (name + '.hkstruct.json')).read_bytes()
    (root / (name + '.hkstruct.json')).write_bytes(raw)
    fixtures[name] = hashlib.sha256(raw).hexdigest()
pf = json.loads((root / 'PF1-valid.hkstruct.json').read_text())['inputs']
base = {**pf, 'lxM': 4, 'lyM': 4}
dx, dy, d = 492., 476., 484.
As = math.pi * 16**2 / 4 * 1000 / 150 * 4
rho_x, rho_y = 100 * As / (4000 * dx), 100 * As / (4000 * dy)
def vc(rho, depth):
    return .79 / 1.25 * rho**(1/3) * max(.67, (400/depth)**.25) * (35/25)**(1/3)
vcx, vcy, vcp = vc(rho_x, dx), vc(rho_y, dy), vc(math.sqrt(rho_x*rho_y), d)
u0, u1, Ainside = 1800, 7608, (.45 + 3*.484)**2
cases = []
for target in [.9999995, 1., 1.0000005]:
    # Flexure is minimum-steel controlled: vary spacing independently, not load from solver.
    Asmin = .0013 * 2400 * 550
    spacing = target * math.pi * 16**2 / 4 * 1000 * 2.4 / Asmin
    cases.append(dict(id=f'flexure-{target}', kind='flexure', inputs={**pf,'barSpacingXMm':spacing,'barSpacingYMm':spacing}, target=target, verdict='FAIL' if target>1 else 'PASS'))
    # Uniform q: V/b/d = (N/A)*(a-d)/d/1000. Invert algebraically.
    for axis, dep, strength in [('X',dx,vcx), ('Y',dy,vcy)]:
        n = target * strength * 16 * dep / (1.775-dep/1000)
        cases.append(dict(id=f'oneway{axis}-{target}',kind='oneway'+axis,inputs={**base,'nUlsKN':n},target=target,verdict='FAIL' if target>1 else 'PASS'))
    n = target * vcp * u1*d / 1000 / (1-Ainside/16)
    cases.append(dict(id=f'punching-{target}',kind='punching',inputs={**base,'nUlsKN':n},target=target,verdict='FAIL' if target>1 else 'PASS'))
# Face stress uses MPa offsets, not a dimensionless tolerance.
limit = min(.8*math.sqrt(35),7)
for delta in [-.0000005,0,.0000005]:
    stress = limit+delta
    cases.append(dict(id=f'face-{delta}',kind='face',inputs={**base,'nUlsKN':stress*u0*d/1000},target=stress,verdict='FAIL' if delta>0 else 'PASS'))
# Closed form: on positive X, rays hit right perimeter at ±(c/2+1.5d)*w/(2*(offset-w/2)).
openings=[]
for w in [299.999,300,300.001]:
    for distance in ['adjacent-touching','independent']:
        offset = 600+w/2 if distance=='adjacent-touching' else 2200
        openings.append(dict(width=w,position=distance,offset=offset,h=2200,d=2077,smallLimit=300,smallWidthEligible=w<300,ignoredSmall=False,deduct=2*(600+1.5*2077)*(w/2)/(offset-w/2)))
data=dict(frozenAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),baseSha='cc21fbbe7b3aec2baf1988dd3b724b864e8d033f',fixtures=fixtures,policy=dict(capacity='raw <=; no padding',punchingEquality='Existing <= from Cl.6.1.5.7(f), pending named reconciliation with Cl.6.7.2.4(b) strict wording',openingException='Never credited: adjacency has no verified definition/evidence',multiHole='NOT_ASSESSED: no multi-hole projection union model'),cases=cases,openings=openings,tp08=dict(d=2077,gross=29724,deduct=2*(600+1.5*2077)*400/1800,effective=29724-2*(600+1.5*2077)*400/1800),c60MinimumRatio=.4*(60/40)**(2/3)*300/(.87*500),c80MaxKN=7*300*535/1000)
raw=(json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
out.write_bytes(raw)
(root/'expectation-seal.json').write_text(json.dumps(dict(expectedSha256=hashlib.sha256(raw).hexdigest(),method='Python independent formulas; sealed before red solver execution',humanSignoff=False),indent=2)+'\n')
print('SEALED', hashlib.sha256(raw).hexdigest(), 'capacity cases',len(cases),'opening cases',len(openings))
