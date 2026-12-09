#!/usr/bin/env python3
"""Independent pin-roller one-column oracle. No production imports.
Positive vertical reactions upward; strut C positive compression; T positive tension.
Chosen independent truss upper-node centroid 200 mm below top; bottom tie centroid from explicit single layer.
Production geometry re-evaluation is separate, conditional forensic diagnostic, not oracle.
"""
import json, math
from pathlib import Path
ROOT=Path(__file__).resolve().parent
B=dict(supportType='simply-supported',spanCount=1,spanM=6.0,spanMode='equal',spanLengthsM=[6.0],leftSupport='pinned',rightSupport='roller',sectionType='rectangular',flangeWidthMode='manual',flangeWidthMm=1000,flangeThicknessMm=200,slabClearDistMm=2000,selfWeightFlangeWidthMm=1000,widthMm=1000,depthMm=2600,coverMm=50,fcu=50,mainSteelGrade='500B',linkSteelGrade='500B',mainBarDia=40,compBarDia=32,linkDia=16,asProvMode='manual',mainBarCount=8,compBarCount=4,includeSelfWeight=False,gkExtra=0,qk=0,tdlShape='symmetric',tdlGkPeak=0,tdlQkPeak=0,pointLoadGk=1000,pointLoadQk=0,pointLoadPosM=3.0,axialNk=0,redistributionPct=0,loadCases=[dict(id='ORACLE',name='ORACLE: single design column load only / 單一設計柱荷載',enabled=True,gammaG=1,gammaGMin=1,gammaQ=0,patternMode='all-spans',extraUdl_kNm=0,extraPoint_kN=0,axialScale=1)],activeLoadCaseId='ORACLE',isTransferBeam=True,transferColWidthMm=900,transferColDepthMm=900,supportColWidthMm=1000,transferWebBarDia=20,transferWebSpacingMm=200,transferStoreyHeightBelowM=5.5)
def calc(i,z=None):
 L=i['spanM']*1000;a=i['pointLoadPosM']*1000;P=i['pointLoadGk'];b=i['widthMm'];h=i['depthMm'];ws=i['supportColWidthMm'];at=i['coverMm']+i['linkDia']+i['mainBarDia']/2;d=h-at
 if z is None:z=d-200
 RL=P*(L-a)/L;RR=P*a/L;T=RL*a/z
 sides=[]
 for name,R,run in [('L',RL,a),('R',RR,L-a)]:
  theta=math.atan2(z,run);C=R/math.sin(theta);wt=2*at;w=ws*math.sin(theta)+wt*math.cos(theta);stress=C*1000/(b*w)
  sides.append(dict(side=name,R_signed_kN=R,theta_deg=math.degrees(theta),C_compression_kN=C,T_horizontal_kN=C*math.cos(theta),wt_mm=wt,w_strut_mm=w,strut_stress_MPa=stress,strut_DCR=stress/(.32*i['fcu']),support_bearing_MPa=R*1000/(b*ws),support_CCT_DCR=R*1000/(b*ws*.4*i['fcu'])))
 As=i['mainBarCount']*math.pi*i['mainBarDia']**2/4;req=T*1000/(.87*500);top=P*1000/(i['transferColWidthMm']*min(b,i['transferColDepthMm']))
 return dict(d_mm=d,tie_centroid_above_soffit_mm=at,upper_node_centroid_below_top_mm=d-z,z_mm=z,RL_signed_kN=RL,RR_signed_kN=RR,vertical_equilibrium_residual_kN=RL+RR-P,moment_equilibrium_residual_kNmm=RR*L-P*a,Mmax_kNm=RL*a/1000,T_tie_kN=T,As_req_mm2=req,As_prov_mm2=As,tie_DCR=req/As,tie_status='PASS' if req/As<=1 else 'FAIL',struts=sides,governing_strut_side=max(sides,key=lambda x:x['strut_DCR'])['side'],strut_DCR=max(x['strut_DCR'] for x in sides),top_bearing_MPa=top,top_CCC_DCR=top/(.45*i['fcu']),top_bedded_DCR=top/(.4*i['fcu']),web_rho_pct=2*(math.pi*i['transferWebBarDia']**2/4)/(b*i['transferWebSpacingMm'])*100,anchorage_full_yield_mm=.87*500*i['mainBarDia']/(4*.5*math.sqrt(min(i['fcu'],60))),status='NOT_ASSESSED: full nodal geometry, anchorage and Cl 5.5 not supplied')
if __name__ == '__main__':
 # Independent tie capacity boundary: exact statics and chosen node geometry, not solver.
 one=calc(B);Pcrit=B['pointLoadGk']/one['tie_DCR']
 cases={}
 for name,updates in [('BEAM-centre',{}),('BEAM-offset',{'pointLoadPosM':2.0}),('BEAM-below',{'pointLoadGk':Pcrit*.9999}),('BEAM-above',{'pointLoadGk':Pcrit*1.0001})]:
  i={**B,**updates};payload=dict(app='HKStructViz',schemaVersion='2.0.0',version='0.15.1',exportedAt='2026-12-09T05:29:57Z',element='beam',inputs=i)
  (ROOT/f'{name}.hkstruct.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
  cases[name]=calc(i)
 (ROOT/'independent-output.json').write_text(json.dumps(dict(model='prescribed z=d-200 mm; not 0.85d; all values independently derived',Pcrit_tie_kN=Pcrit,cases=cases),indent=2)+'\n')
 print(json.dumps({'Pcrit_tie_kN':Pcrit,'cases':cases},indent=2))
