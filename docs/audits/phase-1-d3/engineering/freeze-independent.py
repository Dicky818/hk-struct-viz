#!/usr/bin/env python3
"""D3 synthetic inputs + first-principles expectations. No product imports.
Run once in a new evidence directory; refuses to replace a frozen expectation.
"""
import copy
import hashlib
import json
import math
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def put(p, x):
    p.write_text(json.dumps(x, ensure_ascii=False, indent=2, allow_nan=False) + '\n')
def envelope(id, element, inputs):
    return {'app': 'HKStructViz', 'schemaVersion': '2.0.0', 'version': '0.16.0',
            'element': element, 'inputs': inputs,
            'auditMeta': {'id': id, 'synthetic': True, 'signoff': 'draft only',
                          'humanSignoffs': '0/3', 'purpose': 'D3 固定驗收輸入；非真實工程／GI 證據'}}

def main():
    if (HERE / 'expected.json').exists() or (HERE / 'expectation-seal.json').exists():
        raise SystemExit('Frozen expected already exists. Do not overwrite; use a separately reviewed revision.')
    fixtures = HERE / 'fixtures'
    fixtures.mkdir(exist_ok=True)
    tb = json.loads((ROOT / 'docs/audits/phase-1-d1/browser/fixtures/TB-ENV-AB.hkstruct.json').read_text())['inputs']
    # D3 acceptance uses the original transferBeam test/preset, NOT the D1 browser same-name case.
    tb.update(includeSelfWeight=True, gkExtra=25, qk=15, pointLoadGk=3200,
              pointLoadQk=1000, transferColWidthMm=900, transferColDepthMm=900)
    a = dict(id='LC-A', name='LC-A Base', enabled=True, gammaG=1.4, gammaGMin=1.0,
             gammaQ=1.6, patternMode='all-spans', extraUdl_kNm=0, extraPoint_kN=0, axialScale=1.4)
    b = dict(id='LC-B', name='LC-B Heavy Column +16000 kN', enabled=True, gammaG=1.0,
             gammaGMin=1.0, gammaQ=1.0, patternMode='all-spans', extraUdl_kNm=0,
             extraPoint_kN=16000, axialScale=1.0)
    cases = {}
    for id, lcs in [('TB-ENV-AB', [a,b]), ('TB-ENV-BA', [b,a]),
                    ('TB-ENV-B-disabled', [a,dict(b,enabled=False)])]:
        v=copy.deepcopy(tb); v['loadCases']=copy.deepcopy(lcs); cases[id]=envelope(id,'beam',v)
    tp=json.loads((ROOT/'docs/audits/phase-1-d1/browser/fixtures/TP08-opening.hkstruct.json').read_text())['inputs']
    cases['TP08-opening']=envelope('TP08-opening','slab',copy.deepcopy(tp))
    off=copy.deepcopy(tp); off['hasOpening']=False
    cases['TP08-off']=envelope('TP08-off','slab',off)
    corner=json.loads((ROOT/'docs/audits/phase-1-d1/browser/fixtures/TP04-corner.hkstruct.json').read_text())['inputs']
    cases['TP04-overlap']=envelope('TP04-overlap','slab',corner)
    pf=dict(lxM=2.4, lyM=2.4, thicknessMm=550, colCxMm=450, colCyMm=450, coverMm=50,
            backfillDepthM=0.4, soilUnitWeightKNm3=18.0, includeOverburdenInSls=True,
            fcu=35, steelGrade='500B', barDiaX=16, barSpacingXMm=150, barDiaY=16,
            barSpacingYMm=150, layerOrder='x-bottom', soilBearingKPa=250,
            soilBearingBasis='gross', soilProvenanceNote='Synthetic PF1 only: qa=250 kPa assumed; no GI verification or real project evidence.',
            nSlsKN=900, mxSlsKNm=0, mySlsKNm=0, nUlsKN=1320, mxUlsKNm=0, myUlsKNm=0,
            allowCrackedUpliftRedistribution=False, enableStabilityChecks=False,
            hxSlsKN=0, hySlsKN=0, baseFrictionCoeff=0.45,
            overturningFosRequired=2.0, slidingFosRequired=1.5)
    for id, qa in [('PF1-valid',250),('PF1-null',None),('PF1-restored',250)]:
        v=copy.deepcopy(pf); v['soilBearingKPa']=qa; cases[id]=envelope(id,'pad-footing',v)
    for id,v in cases.items(): put(fixtures/(id+'.hkstruct.json'),v)
    expected={'signoff':'draft only','humanSignoffs':'0/3',
              'tolerances':{'force_kN':1e-4,'moment_kNm':1e-4,'length_mm':1e-6,
                            'pressure_kPa':1e-6,'stress_MPa':1e-8,'area_mm2':1e-5,
                            'dimensionless':1e-9,'discrete':'exact; no threshold padding'},'cases':{}}
    # Simply supported physical 6 m loaded span; characteristic SW is 24.5*1*2.6 kN/m.
    sw=24.5*(tb['widthMm']/1000)*(tb['depthMm']/1000)
    tbcase={}
    for lc in [a,b]:
        p=lc['gammaG']*3200+lc['gammaQ']*1000+lc['extraPoint_kN']
        w=lc['gammaG']*(sw+25)+lc['gammaQ']*15
        r=p/2+w*6/2
        tbcase[lc['id']]={'Pd_kN':p,'wd_kNm':w,'R_left_kN':r,'R_right_kN':r,
                          'sigmaTopMPa':p*1000/(900*900),'M_mid_kNm':p*6/4+w*6**2/8}
    for id in ['TB-ENV-AB','TB-ENV-BA','TB-ENV-B-disabled']:
        gov='LC-A' if id.endswith('disabled') else 'LC-B'
        enabled={k:v for k,v in tbcase.items() if k==gov or not id.endswith('disabled')}
        expected['cases'][id]={'byCase':enabled,'governingTopBearing':gov,
            'Pd_kN':tbcase[gov]['Pd_kN'],'sigmaTopMPa':tbcase[gov]['sigmaTopMPa'],
            'topBearingLimitMPa':min(0.45*50,0.40*50),
            'topBearingUtilRatio':tbcase[gov]['sigmaTopMPa']/20,
            'local':'PASS' if gov=='LC-A' else 'FAIL',
            'overall':'NOT_ASSESSED' if gov=='LC-A' else 'FAIL'}
    # Independent closed-form radial projection, not the software segment-clipping algorithm.
    # Two same-direction layers, X centres 66/148 mm, Y centres 98/180 mm from face.
    dx=2200-(66+148)/2; dy=2200-(98+180)/2; d=(dx+dy)/2
    hside=1200/2+1.5*d
    near=2200-800/2; half=800/2
    deduction=2*hside*half/near
    gross=4*(1200+3*d)
    for id,active in [('TP08-opening',True),('TP08-off',False)]:
        deduct=deduction if active else 0
        expected['cases'][id]={'dxTopMm':dx,'dyTopMm':dy,'dTopAvgMm':d,
            'edgeClearMm':near-1200/2,'openingWithin6d':active,'openingIgnoredSmall':False,
            'openingDeductMm':deduct,'u1GrossMm':gross,'u1Mm':gross-deduct,
            'overall':'NOT_ASSESSED','local':'PASS'}
    # Corner free-edge candidate length is independent of footprint-overlap assessment.
    # Global panel coordinates: lower footprint [0,1200]^2, upper [3750,4650]^2.
    expected['cases']['TP04-overlap']={'dTopAvgMm':d,'openingDeductMm':0,
        'u0Mm':2400,'u1GrossMm':2400+3*d,'u1Mm':2400+3*d,
        'overlappingFootprints':True,'upperPunching':'NOT_ASSESSED',
        'lowerPunching':'NOT_ASSESSED','overall':'NOT_ASSESSED'}
    # PF1: exact uniform reactions; ULS is NET column action, self-weight/backfill cancel locally.
    A=pf['lxM']*pf['lyM']; qsw=24.5*0.55; qsoil=18*0.4
    qgross=900/A+qsw+qsoil; qnet_sls=qgross-18*(0.55+0.4); pu=1320/A
    ds=[550-50-16/2,550-50-16-16/2]; davg=sum(ds)/2
    bar=math.pi*16**2/4; As=bar*1000/150*2.4
    amin=0.0013*max(40*35**(2/3)/500,1)*2400*550
    def vc(rho,d): return 0.79/1.25*rho**(1/3)*max((400/d)**0.25,0.67)*(35/25)**(1/3)
    dirs={}
    for axis,d in zip(['X','Y'],ds):
        a=(2.4-0.45)/2; M=2.4*pu*a*a/2; K=M*1e6/(35*2400*d*d)
        z=min(0.95*d,d*(0.5+math.sqrt(0.25-K/0.9)))
        req=M*1e6/(0.87*500*z); rho=100*As/(2400*d)
        V=2.4*pu*(a-d/1000); stress=V*1000/(2400*d); resistance=vc(rho,d)
        dirs[axis]={'dMm':d,'cantileverM':a,'momentKNm':M,'kValue':K,'zMm':z,
                    'asReqTotalMm2':req,'asMinTotalMm2':amin,'asProvTotalMm2':As,
                    'utilRatio':max(req,amin)/As,'rhoPct':rho,'shearKN':V,
                    'vMPa':stress,'vcMPa':resistance,'shearUtilRatio':stress/resistance}
    u0=4*450; u1=u0+12*davg; inside=(0.45+3*davg/1000)**2
    vp=1320-pu*inside; vpstress=vp*1000/(u1*davg)
    rhop=math.sqrt(dirs['X']['rhoPct']*dirs['Y']['rhoPct'])
    vcp=vc(rhop,davg)
    numeric={'areaM2':A,'footingSelfWeightKPa':qsw,'backfillKPa':qsoil,
        'nTotalBaseKN':900+(qsw+qsoil)*A,'qMaxKPa':qgross,'qMinKPa':qgross,
        'qNetSlsKPa':qnet_sls,'slsUtil':qgross/250,'pUlsKPa':pu,'directions':dirs,
        'punching':{'dAvgMm':davg,'u0Mm':u0,'u1Mm':u1,'areaInsideM2':inside,
                    'vPunchKN':vp,'v1MPa':vpstress,'vcMPa':vcp,
                    'vMaxMPa':1320*1000/(u0*davg),'vMaxLimitMPa':min(0.8*math.sqrt(35),7),
                    'utilRatio':vpstress/vcp,'perimeterInsideFooting':True}}
    verdicts={k:'PASS' for k in ['slsBearing','ulsFlexureX','ulsFlexureY','ulsOneWayShearX','ulsOneWayShearY','ulsPunching']}
    verdicts.update(settlement='NOT_ASSESSED',slidingOverturning='NOT_ASSESSED')
    for id in ['PF1-valid','PF1-null','PF1-restored']:
        null=id.endswith('null'); vv=copy.deepcopy(verdicts)
        if null:
            for k in list(vv)[:6]: vv[k]='BLOCKED'
        expected['cases'][id]={'numeric':numeric,'blocked':null,'verdicts':vv,
            'allowableKPa':None if null else 250,'utilization':None if null else qgross/250,
            'overallEngineeringScope':'NOT_ASSESSED; no solver global field'}
    expected['diagnostics']={'PF1-omitted-qa':{'parseMustNotInventGeotechnicalEvidence':True,
        'desiredBlocked':True,'desiredSlsBearing':'BLOCKED',
        'scope':'Omitted-field migration diagnostic, distinct from explicit-null D3 acceptance'}}
    put(HERE/'expected.json',expected)
    sourcepaths=sorted(p for sub in ['src/engine','src/types','src/store','src/utils']
                       for p in (ROOT/sub).rglob('*') if p.is_file() and p.suffix in ['.ts','.tsx'] and '__tests__' not in p.parts)
    sourcehashes={str(p.relative_to(ROOT)):sha(p) for p in sourcepaths}
    treehash=hashlib.sha256(''.join(f'{h}  {p}\n' for p,h in sourcehashes.items()).encode()).hexdigest()
    seal={'freezeUtc':subprocess.check_output(['date','-u','+%Y-%m-%dT%H:%M:%SZ'],text=True).strip(),
        'gitHead':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
        'd2Commit':'976d9cc43f987ce139d0b2a602d8bd026c7c6341',
        'productBaseline':'5efa71b9a3e90575374740369bba9a6964091b3f',
        'solverSourceTreeSHA256':treehash,'sourceSHA256':sourcehashes,
        'fixtureSHA256':{p.name:sha(p) for p in sorted(fixtures.glob('*.json'))},
        'expectedSHA256':sha(HERE/'expected.json'),'independentScriptSHA256':sha(Path(__file__)),
        'd2EntryReplaySHA256':sha(HERE/'d2-entry-replay.json'),
        'summarySHA256':hashlib.sha256(json.dumps(expected,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest(),
        'signoff':'draft only','humanSignoffs':'0/3','beforeSolver':True}
    put(HERE/'expectation-seal.json',seal)
    print(json.dumps({'frozen':True,'fixtureCount':len(cases),'expectedSHA256':seal['expectedSHA256'],
                      'summarySHA256':seal['summarySHA256'],'solverSourceTreeSHA256':treehash},indent=2))

if __name__=='__main__': main()
