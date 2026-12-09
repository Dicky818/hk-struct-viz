#!/usr/bin/env python3
import json,pathlib,math,subprocess
D=pathlib.Path(__file__).resolve().parent
O=json.loads((D/'oracle-results.json').read_text());M=json.loads((D/'manifest.json').read_text())
checks=[]
def check(name,condition):
    checks.append({'name':name,'passed':bool(condition)})
    if not condition: raise AssertionError(name)
for c in M['cases']:
    p=json.loads((D/c['importFile']).read_text());r=json.loads((D/c['solverFile']).read_text())
    check(c['id']+' genuine import',p['element']=='slab' and p['schemaVersion']=='2.0.0' and r['imported'] and r['activeElement']=='slab')
    check(c['id']+' all provided inputs retained',all(r['inputs'].get(k)==v for k,v in p['inputs'].items()))
check('conditional steel above',abs(O['TP02-min-face-above']['minSteel']['topRatioOfRequired']-1.0001)<1e-12)
check('conditional steel below',abs(O['TP03-min-face-below']['minSteel']['topRatioOfRequired']-.9999)<1e-12)
check('upper cut below boundary',abs(O['TP09-upper-no-links-below']['upper']['ratio']-.9999)<1e-12)
check('upper cut above boundary',abs(O['TP10-upper-no-links-above']['upper']['ratio']-1.0001)<1e-12)
check('bottom and top different d',O['TP06-top-depth40']['bottomDepth']['d']==2077 and O['TP06-top-depth40']['topDepth']['d']==2065)
check('corner short perimeter',O['TP04-corner']['lower']['u1']==8631)
check('corner acceptance blocked for overlap',O['TP04-corner']['lower']['localNoLinks'].startswith('NOT_ASSESSED'))
r=json.loads((D/'TP07-exact-moment.solver.json').read_text())
check('unsupported JSON exact-M imported and ignored',r['inputs']['mtTransferKNm']==50000 and r['result']['punching']['Mt_kNm']==0)
check('unsupported JSON true local face FAIL still overall PASS',O['TP07-exact-moment']['exactMoment']['faceVerdict']=='FAIL' and r['result']['overallStatus']=='PASS')
r8=json.loads((D/'TP08-opening.solver.json').read_text())['result']
check('opening input accepted but deduction zero',r8['punching']['openingWithin6d']==False and all(x['uOpeningDeductMm']==0 for x in r8['punching']['perimeters']))
for id,o in O.items():check(id+' independent four-strut vertical equilibrium',abs(o['fourStrutForceOnly']['equilibriumResidual'])<1e-8)
sha=subprocess.check_output(['git','-C','/home/ubuntu/hk-struct-viz','rev-parse','HEAD'],text=True).strip()
check('frozen commit unchanged',sha==M['frozenCommit'])
check('frozen working tree clean',subprocess.check_output(['git','-C','/home/ubuntu/hk-struct-viz','status','--short'],text=True).strip()=='')
(D/'verification.json').write_text(json.dumps({'checksPassed':len(checks),'checks':checks,'productionMutationsRun':0,'browserTestsRun':0},indent=2)+'\n')
print(len(checks),'checks passed; no browser tests or production mutations')
