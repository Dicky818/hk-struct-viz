"""Independent arithmetic only; never imports or executes product TypeScript.
Archived D4 expectations retained unchanged. New cases are conditional section
calculations, NOT evidence of effective steel, anchorage or design approval.
"""
import json, math, hashlib, pathlib, subprocess, datetime
root = pathlib.Path(__file__).resolve().parent
archive = json.loads((root/'sources/D2-SLAB-01-results.json').read_text())
def vc(fcu, As, bd, d, links=False):
    rho = min(3, max(.15, 100*As/bd))
    kd = max(1 if links else .67, (400/d)**.25)
    kf = (min(fcu,80)/25)**(1/3) if fcu>25 else 1
    return dict(rho=rho, kd=kd, kf=kf, vc=.79/1.25*rho**(1/3)*kd*kf)
helpers=[]
for fcu in [20,25,40,60,80,100]:
    for d in [200,400,1000,3000]:
        for links in [False,True]:
            As=.003*1000*d
            helpers.append(dict(id=f'C{fcu}-d{d}-links{links}', fcu=fcu, As=As, bd=1000*d, d=d, links=links, expected=vc(fcu,As,1000*d,d,links)))
drop = dict(archive['results'][0]['inputs'], hasDropPanel=True, dropExtraDepthMm=125, dropSizeXmm=2800, dropSizeYmm=2800)
dx=drop['thicknessMm']-drop['coverMm']-drop['barDiaX']/2
dy=drop['thicknessMm']-drop['coverMm']-drop['barDiaX']-drop['barDiaY']/2
d=(dx+dy)/2
As=math.pi*drop['topBarDia']**2/4*1000/drop['topBarSpacingMm']*.75
u=2*(drop['dropSizeXmm']+3*d+drop['dropSizeYmm']+3*d)
n=1.4*(.8*24.5+12)+1.6*2
V=n*10*10
newdrop=dict(id='flat-C40-drop-edge-conditional', inputs=drop, expected=dict(d=d, As=As, u=u, V=V, v=V*1000/(u*d), **vc(40,As,1000*d,d)), assumption='Legacy 0.75 top-steel and average bottom-depth model retained for conditional numeric check only; engineering reliance HELD.')
fixture=dict(standard='BD Concrete 2013 (2020 Ed.) Table 6.3 printed49/PDF63; Cl6.1.5.7 printed72-74/PDF86-88', cases=archive['results'], helperCases=helpers, drop=newdrop, humanSignoff=False, formalApproval=False)
(root/'fixtures.json').write_text(json.dumps(fixture,indent=2)+'\n')
paths=['fixtures.json','freeze.py','sources/D2-SLAB-01-results.json','sources/table63-pdf63.txt','sources/punching-pdf86-88.txt']
seal=dict(createdUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(), basis='Archive plus independent Python before solver/test execution; no product-generated expected', gitBase=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(), officialPdfSha256='2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664', hashes={p:hashlib.sha256((root/p).read_bytes()).hexdigest() for p in paths}, independentEngineer='PENDING', humanSignoff=False)
(root/'expectation-seal.json').write_text(json.dumps(seal,indent=2)+'\n')
print('Frozen',len(helpers),'helper cases, 4 unchanged archive cases and 1 conditional drop case; no approval.')
