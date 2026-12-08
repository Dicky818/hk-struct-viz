import json, math
from pathlib import Path
p=json.loads((Path(__file__).resolve().parents[4] / 'src/data/audit061/slab.json').read_text())['inputs']
h=p['thicknessMm']; d=h-p['coverMm']-p['barDiaX']/2
sw=h/1000*24.5; g=sw+p['gkFinishesKPa']; n=1.4*g+1.6*p['qkImposedKPa']; w=n*1
M=w*p['lxM']**2/8; V=w*p['lxM']/2
K=M*1e6/(1000*d*d*p['fcu']); z=min(.95*d,d*(.5+math.sqrt(.25-K/.9))); x=(d-z)/.4
As=M*1e6/(.87*500*z); amin=max(40*p['fcu']**(2/3)/500,1); Asmin=.0013*amin*1000*h
Asp=math.pi*p['barDiaX']**2/4*1000/p['barSpacingXmm']; rho=min(3,max(.15,100*Asp/(1000*d)))
size_raw=(400/d)**.25; size_no=max(.67,size_raw); size_links=max(1,size_raw)
f=min(80,p['fcu']); strength=max(1,(f/25)**(1/3)); base=.79/1.25*rho**(1/3)*strength
vc=base*size_no; vc_links=base*size_links; v=V*1000/(1000*d); vr=.4*(min(p['fcu'],80)/40)**(2/3)
r=dict(sw=sw,g=g,n=n,w=w,M=M,V=V,d=d,K=K,Kprime=.12,z=z,x=x,As=As,alphaMin=amin,Asmin=Asmin,Asp=Asp,rho=rho,size_raw=size_raw,size_no=size_no,size_links=size_links,fcu_shear=f,strength=strength,v=v,vc=vc,vc_links=vc_links,vr=vr,vmax=min(.8*math.sqrt(p['fcu']),7),Vcapacity=vc*d,qThreshold=(vc*d*2/p['lxM']-1.4*g)/1.6)
print(json.dumps(r,indent=2))
