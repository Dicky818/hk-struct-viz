from pathlib import Path
import json, math
D=Path(__file__).resolve().parent
i=json.loads((D/'TP-M800.hkstruct.json').read_text())['inputs']; f=i['fcu'];h=i['thicknessMm'];bar=i['topBarDia'];L=i['transferBarLayers'];pitch=bar+max(50,bar)
d=h-(i['coverMm']+bar/2+(L-1)*pitch/2+bar/2)
w=1.4*(24.5*h/1000+i['gkFinishesKPa'])+1.6*i['qkImposedKPa'];R=1.4*i['transferUpperLoadGkKN']+1.6*i['transferUpperLoadQkKN']+w*i['lxM']*i['lyM'];u=2*(i['colWidthXmm']+i['colWidthYmm']);V=R+1.5*i['mtTransferKNm']/(i['colWidthXmm']/1000);v=V*1000/(u*d);lim=min(.8*math.sqrt(f),7.0)
o=dict(d=d,w=w,R=R,u=u,Veff=V,v=v,limit=lim,betaOnly=1.15*R*1000/(u*d));assert v>lim and o['betaOnly']<lim
for k,n in json.loads((D/'expected.json').read_text()).items():assert math.isclose(n,o[k],rel_tol=1e-10)
print(json.dumps(o,indent=2))
