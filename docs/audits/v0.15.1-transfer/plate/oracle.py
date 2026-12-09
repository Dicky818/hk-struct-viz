#!/usr/bin/env python3
"""Independent mechanics/code oracle. Does not import or call TypeScript solver.
Inputs come from a frozen complete preset; expectations use BD original and
explicit case assumptions, NOT undocumented solver moment/STM band choices.
"""
import json, math, pathlib, copy
D=pathlib.Path(__file__).resolve().parent
P=json.loads((D/'preset-inputs.json').read_text())
def steel(phi,spacing,layers): return layers*math.pi*phi**2/4*1000/spacing
def depth(h,c,phi,layers):
    pitch=phi+max(phi,50)
    dx=h-c-phi/2-(layers-1)*pitch/2
    return {'pitch':pitch,'centroidX':h-dx,'dx':dx,'dy':dx-phi,'d':dx-phi/2}
def vc(As,d,fcu,links=False):
    rho=100*As/(1000*d)
    return (0.79/1.25)*min(rho,3)**(1/3)*max((400/d)**.25,1 if links else .67)*(min(fcu,80)/25)**(1/3)
def perimeter(cx,cy,d,location):
    # Column OUTER face is flush with free edge(s); rectangular perimeter terminates there.
    a=1.5*d
    if location=='internal': return {'u0':2*(cx+cy),'u1':2*(cx+cy)+8*a,'A1':(cx+2*a)*(cy+2*a)/1e6}
    if location=='edge': return {'u0':2*cx+cy,'u1':2*cx+cy+4*a,'A1':(cx+a)*(cy+2*a)/1e6}
    return {'u0':cx+cy,'u1':cx+cy+2*a,'A1':(cx+a)*(cy+a)/1e6}
def oracle(p,scenario):
    h=p['thicknessMm']; L=p['transferBarLayers']; f=p['fcu']
    bot=depth(h,p['coverMm'],p['barDiaX'],L)
    top=depth(h,p['coverMm'],p['topBarDia'],L)
    ax=steel(p['barDiaX'],p['barSpacingXmm'],L); ay=steel(p['barDiaY'],p['barSpacingYmm'],L); at=steel(p['topBarDia'],p['topBarSpacingMm'],L)
    sw=24.5*h/1000 if p['includeSelfWeight'] else 0
    w=1.4*(sw+p['gkFinishesKPa'])+1.6*p['qkImposedKPa']
    N=1.4*p['transferUpperLoadGkKN']+1.6*p['transferUpperLoadQkKN']
    A=p['lxM']*p['lyM']; total=N+w*A
    # Reference is repeated INTERNAL cells, one upper action per lower tributary cell.
    # Free-edge variants are isolated symmetric FOUR-support square plates, each reaction total/4.
    iso=scenario.get('isolated',False)
    R=total/4 if iso else total
    up=perimeter(p['transferUpperColXmm'],p['transferUpperColYmm'],bot['d'],'internal')
    low=perimeter(p['colWidthXmm'],p['colWidthYmm'],top['d'],p['columnLocation'])
    beta={'internal':1.15,'edge':1.4,'corner':1.25}[p['columnLocation']]
    Vupper=N # Pure downward concentrated action: Cl.6.1.3.6 -> 6.1.5.7; beta=1, not automatic 1.15.
    # No favourable reaction falls inside this upper perimeter for the reference schematic.
    # Downward UDL INSIDE adds to the cut demand; it is not a support deduction.
    upVcut=N+w*up['A1']
    lowVcut=R-w*low['A1']
    for z,V0,V1,d,As,b in [(up,Vupper,upVcut,bot['d'],(ax+ay)/2,1),(low,R,lowVcut,top['d'],at,beta)]:
        z.update({'d':d,'As':As,'Vface':V0,'Vcut':V1,'beta':b,'v0':b*V0*1000/(z['u0']*d),'v1':b*V1*1000/(z['u1']*d),'vc':vc(As,d,f),'vcQualifyingLinks':vc(As,d,f,True)})
        z['ratio']=z['v1']/z['vc']; z['faceLimit']=min(.8*math.sqrt(f),7)
        z['localNoLinks']='PASS' if z['ratio']<=1 and z['v0']<=z['faceLimit'] else 'FAIL_NO_LINKS'
    req=.0025*1000*h
    mincheck={'requiredEachFaceEachDirection':req,'bottomX':ax,'bottomY':ay,'topX':at,'topY':at,'topRatioOfRequired':at/req,'status':'PASS' if min(ax,ay,at)>=req else 'FAIL'}
    mincheck['basis']='Conditional conservative EACH FACE gross bh denominator; BD wording does not explicitly state denominator/split; Engineering Lead interpretation required'
    mincheck['status']='PASS_CONDITIONAL_ASSUMPTION' if min(ax,ay,at)>=req else 'FAIL_CONDITIONAL_ASSUMPTION'
    exact=None
    if p['useExactMomentTransfer']:
        M=p['mtTransferKNm']
        x0=p['colWidthXmm']/1000; x1=(p['colWidthXmm']+3*top['d'])/1000
        exact={'M':M,'xFaceM':x0,'xRingM':x1,'VeffFace':R+1.5*M/x0,'VeffRing':lowVcut+1.5*M/x1}
        exact['vFace']=exact['VeffFace']*1000/(low['u0']*top['d'])
        exact['vRing']=exact['VeffRing']*1000/(low['u1']*top['d'])
        exact['faceVerdict']='FAIL' if exact['vFace']>low['faceLimit'] else 'PASS'
    opening=None
    if p['hasOpening']:
        half=p['openingWidthYmm']/2; near=p['openingOffsetXmm']-p['openingWidthXmm']/2
        angle=math.atan2(half,near); radius=p['colWidthXmm']/2+1.5*top['d']
        deduct=2*radius*math.tan(angle)
        opening={'halfShadowAngleDeg':math.degrees(angle),'radius':radius,'uDeduct':deduct,'uEffective':low['u1']-deduct,'vRing':beta*lowVcut*1000/((low['u1']-deduct)*top['d']),'note':'Rectangular radial projection, lower column only; full load-area correction around hole separately required'}
    if iso:
        # At 8.4m with 1.2m flush corner footprints, the critical lower square
        # reaches 4.3155m and intersects the upper loaded footprint 3.75..4.65m.
        low['localNoLinks']='NOT_ASSESSED_OVERLAPPING_LOADED_FOOTPRINT'
        low['applicability']='Upper column action partly enclosed; cannot omit it or assume independent punching cones'
    # Force-only demonstrator: four supports in +/-X,+/-Y at radial a; symmetric pinned truss.
    # These are a declared idealisation; no strength assessment using invented nodal widths.
    z=.85*bot['d']; a=p['transferStrutOffsetMm']; theta=math.atan2(z,a)
    C=N/(4*math.sin(theta)); H=C*math.cos(theta)
    stm={'zAssumed':z,'aAssumed':a,'thetaDeg':math.degrees(theta),'angleAdmissible':25<=math.degrees(theta)<=60,'CperLeg':C,'verticalPerLeg':C*math.sin(theta),'sumVertical':4*C*math.sin(theta),'horizontalPerLeg':H,'tieBetweenOpposingNodes':H,'equilibriumResidual':4*C*math.sin(theta)-N,'strengthVerdict':'NOT_ASSESSED: support coordinates, nodes, ties and anchorage not supplied'}
    if iso:
        radial=math.hypot((p['lxM']-p['colWidthXmm']/1000)/2,(p['lyM']-p['colWidthYmm']/1000)/2)*1000
        stm['actualCornerRadialOffset']=radial; stm['actualCornerThetaDeg']=math.degrees(math.atan2(z,radial))
    return {'scenario':scenario,'loads':{'selfWeight':sw,'wULS':w,'Nupper':N,'surfaceArea':A,'surfaceTotal':w*A,'total':total,'reactionLower':R,'reactionTributaryArea':A/4 if iso else A},'bottomDepth':bot,'topDepth':top,'upper':up,'lower':low,'exactMoment':exact,'opening':opening,'minSteel':mincheck,'fourStrutForceOnly':stm,'engineeringOverall':'PROTECTIVE_HOLD_UNSUPPORTED_JSON_ACCEPTED' if (exact and exact['faceVerdict']=='FAIL') else 'NOT_ASSESSED_GLOBAL'}
cases=[]
def add(id,p,description,**extra): cases.append((id,copy.deepcopy(p),{'description':description,**extra}))
add('TP01-reference',P,'Repeated interior square tributary cells; global forces require approved analysis')
# EACH FACE steel threshold pair; fixed loads and bottom steel. Frozen before actual solver.
limit=2*math.pi*32**2/4*1000/(.0025*1000*2200)
for sign,name in [(1.0001,'TP02-min-face-above'),(.9999,'TP03-min-face-below')]:
 p=copy.deepcopy(P); p['topBarSpacingMm']=limit/sign
 add(name,p,'Only top steel spacing changes; As_top / (0.25% bh) = '+str(sign))
p=copy.deepcopy(P); p['columnLocation']='corner'
add('TP04-corner',p,'Isolated square plate, four flush corner supporting footprints; central upper action; equal reactions by symmetry',isolated=True)
p=copy.deepcopy(P); p['columnLocation']='edge'
add('TP05-edge',p,'Local flush-edge perimeter demonstration; independently prescribed symmetric support reaction total/4',isolated=True)
p=copy.deepcopy(P); p['topBarDia']=40
add('TP06-top-depth40',p,'Top T40 versus bottom T32: lower punching must use top centroid depth')
p=copy.deepcopy(P); p['useExactMomentTransfer']=True; p['mtTransferKNm']=50000
add('TP07-exact-moment',p,'Imposed slab-column transfer moment 50000 kNm; evaluate per-face and per-ring Eq.6.40')
p=copy.deepcopy(P); p['hasOpening']=True;p['openingOffsetXmm']=2200;p['openingOffsetYmm']=0;p['openingWidthXmm']=800;p['openingWidthYmm']=800
add('TP08-opening',p,'800mm opening within 6d of lower column; radial ineffective perimeter must be considered')
# Local no-links upper boundary with explicit downward surface action inside perimeter.
p=copy.deepcopy(P);p['lxM']=12;p['lyM']=12;p['transferUpperColXmm']=2000;p['transferUpperColYmm']=2000
b=depth(p['thicknessMm'],p['coverMm'],32,2); per=perimeter(2000,2000,b['d'],'internal');As=steel(32,150,2)
w=1.4*(24.5*2.2+5)+1.6*5
Vcapacity=vc(As,b['d'],50)*per['u1']*b['d']/1000
for ratio,id in [(.9999,'TP09-upper-no-links-below'),(1.0001,'TP10-upper-no-links-above')]:
 q=copy.deepcopy(p);N=ratio*Vcapacity-w*per['A1'];q['transferUpperLoadGkKN']=N/1.4;q['transferUpperLoadQkKN']=0
 add(id,q,'Concentrated action plus same-sign enclosed surface load at upper 1.5d; v/vc = '+str(ratio))
results={};manifest=[]
for id,p,s in cases:
 payload={'app':'HKStructViz','schemaVersion':'2.0.0','version':'0.15.1','exportedAt':'2026-12-09T05:30:00.000Z','element':'slab','inputs':p,'auditMeta':{'id':id,'frozenCommit':'7377333ac3e3ece53b9acd77e1cb4e498b469531',**s}}
 (D/(id+'.hkstruct.json')).write_text(json.dumps(payload,indent=2,ensure_ascii=False)+'\n')
 results[id]=oracle(p,s);manifest.append({'id':id,'importFile':id+'.hkstruct.json','solverFile':id+'.solver.json',**s})
(D/'oracle-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
(D/'manifest.json').write_text(json.dumps({'frozenVersion':'0.15.1','frozenCommit':'7377333ac3e3ece53b9acd77e1cb4e498b469531','importContract':'element=slab, schemaVersion=2.0.0; Project workspace does NOT support transfer plates','caseCount':len(cases),'cases':manifest},indent=2,ensure_ascii=False)+'\n')
print('Independent expectations frozen for',len(cases),'cases; top spacing threshold =',limit)
