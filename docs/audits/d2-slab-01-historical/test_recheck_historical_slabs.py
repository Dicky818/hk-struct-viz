#!/usr/bin/env python3
"""Audit-only tests: temporary copies of tracked fixtures, no true user cases."""
from pathlib import Path
from tempfile import TemporaryDirectory
from copy import deepcopy
import subprocess, json, csv, hashlib

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
SCRIPT = HERE / 'recheck_historical_slabs.mjs'
SOURCE = REPO / 'docs/audits/remediation-w2/sources/D2-SLAB-01-results.json'

def main():
    fixtures = json.loads(SOURCE.read_text())['results']
    baseline = deepcopy(fixtures[0]['inputs'])
    expectations = {}
    with TemporaryDirectory(prefix='d2-slab-historical-', dir='/tmp') as temp:
        root = Path(temp)
        inputs, outputs = root/'inputs', root/'outputs'
        inputs.mkdir()
        def put(name, i=None, version='0.16.0', transform=None, expected='candidate'):
            payload = {'app':'HKStructViz','version':version,'exportedAt':'2026-12-09T12:00:00+08:00','element':'slab','inputs':deepcopy(i if i is not None else baseline)}
            if transform: transform(payload)
            (inputs/name).write_text(json.dumps(payload, ensure_ascii=False))
            expectations[name] = expected
        for fixture in fixtures:
            put(f"fixture-{fixture['id']}.hkstruct.json", fixture['inputs'])
        put('two-way-deep-c80.hkstruct.json', transform=lambda p:p['inputs'].update(slabType='two-way', fcu=80, barSpacingYmm=175))
        put('corrected-flat-held.hkstruct.json', version='0.16.5')
        put('flat-drop.hkstruct.json', transform=lambda p:p['inputs'].update(hasDropPanel=True))
        put('waffle-two-way.hkstruct.json', transform=lambda p:p['inputs'].update(slabType='waffle',waffleDirection='two-way'))
        put('unknown-version.hkstruct.json', version='0.99.0', expected='unresolved')
        put('pre-slab-conflict.hkstruct.json', version='0.3.0', expected='unresolved')
        put('missing-version.hkstruct.json', transform=lambda p:p.pop('version'), expected='unresolved')
        put('null-inputs.hkstruct.json', transform=lambda p:p.update(inputs=None), expected='unresolved')
        put('string-thickness.hkstruct.json', transform=lambda p:p['inputs'].update(thicknessMm='800'), expected='unresolved')
        put('invalid-depth.hkstruct.json', transform=lambda p:p['inputs'].update(thicknessMm=20), expected='unresolved')
        put('invalid-bar.hkstruct.json', transform=lambda p:p['inputs'].update(barDiaX=13), expected='unresolved')
        put('invalid-fcu.hkstruct.json', transform=lambda p:p['inputs'].update(fcu=41), expected='unresolved')
        put('invalid-crack.hkstruct.json', transform=lambda p:p['inputs'].update(crackLimitMm=0.99), expected='unresolved')
        put('empty-root.hkstruct.json', transform=lambda p:p.clear(), expected='unresolved')
        put('project-container.hkstruct.json', transform=lambda p:p.update(element='project',project={'name':'synthetic only'}), expected='unresolved')
        put('beam-exclusion.hkstruct.json', transform=lambda p:p.update(element='beam',inputs={'spanM':6}), expected='excluded_by_evidence')
        low = deepcopy(baseline)
        low.update(slabType='one-way',thicknessMm=400,fcu=40,hasDropPanel=False,hasOpening=False,hasColumnHead=False,barDiaX=20,barDiaY=20,barSpacingXmm=150,barSpacingYmm=150)
        put('boundary-400-c40.hkstruct.json',low, expected='screened_no_trigger')
        put('early-one-way.hkstruct.json',low,version='0.4.0')
        put('span-count-five.hkstruct.json',transform=lambda p:p['inputs'].update(oneWaySpanCount=5))
        put('all-discontinuous-case.hkstruct.json',transform=lambda p:p['inputs'].update(twoWayCase='case9_four_disc_restrained'))
        (inputs/'malformed.hkstruct.json').write_text('{ broken')
        expectations['malformed.hkstruct.json']='unresolved'
        (inputs/'array-root.hkstruct.json').write_text('[]')
        expectations['array-root.hkstruct.json']='unresolved'
        # Every historical required input omission must fail closed.
        optional = {'slabShearAnchorageConfirmed','openingCount'}
        required = [k for k in baseline if k not in optional and not k.startswith('transfer')]
        for key in required:
            put(f'missing-{key}.hkstruct.json',transform=lambda p,k=key:p['inputs'].pop(k),expected='unresolved')
        nested = inputs/'nested'
        nested.mkdir()
        (inputs/'flat-drop.hkstruct.json').rename(nested/'flat-drop.hkstruct.json')
        expectations['nested/flat-drop.hkstruct.json']=expectations.pop('flat-drop.hkstruct.json')
        proc = subprocess.run(['node',str(SCRIPT),str(inputs),str(outputs)],capture_output=True,text=True)
        assert proc.returncode == 0, proc.stderr
        data=json.loads((outputs/'historical-slab-screening.json').read_text())
        indexed={r['file']:r for r in data['rows']}
        assert len(indexed)==len(expectations), (len(indexed),len(expectations))
        for name, expected in expectations.items():
            assert indexed[name]['screeningStatus']==expected, (name, indexed[name])
            if expected=='unresolved': assert indexed[name]['errors'], name
            if expected not in ['excluded_by_evidence','unresolved']: assert indexed[name]['disposition']=='unresolved', name
        assert indexed['corrected-flat-held.hkstruct.json']['requiresEngineerReview']
        assert any('0.75' in x for x in indexed['nested/flat-drop.hkstruct.json']['reasons'])
        assert any('h > 400' in x for x in indexed['two-way-deep-c80.hkstruct.json']['reasons'])
        assert any('fcu > 40' in x for x in indexed['two-way-deep-c80.hkstruct.json']['reasons'])
        assert any('X-first' in x for x in indexed['two-way-deep-c80.hkstruct.json']['reasons'])
        assert not any('h > 400' in x or 'fcu > 40' in x for x in indexed['boundary-400-c40.hkstruct.json']['reasons'])
        assert all(r['sha256'] for r in indexed.values())
        with (outputs/'historical-slab-screening.csv').open(encoding='utf-8-sig',newline='') as f:
            assert len(list(csv.DictReader(f)))==len(expectations)
        assert data['realHistoricalCasesReplayed']==0 and data['historicalCaseDenominator'] is None
        empty=root/'empty';empty.mkdir()
        no_files=subprocess.run(['node',str(SCRIPT),str(empty),str(root/'empty-out')],capture_output=True,text=True)
        assert no_files.returncode==0
        empty_data=json.loads((root/'empty-out/historical-slab-screening.json').read_text())
        assert empty_data['filesDiscovered']==0 and empty_data['counts']=={'unresolved':1}
        bad=subprocess.run(['node',str(SCRIPT),str(root/'missing-directory')],capture_output=True,text=True)
        assert bad.returncode==2
        # Keep outputs in /tmp for parent inspection; the input temp tree is removed.
        evidence=Path('/tmp/d2-slab-01-historical-test-results')
        evidence.mkdir(exist_ok=True)
        for name in ['historical-slab-screening.json','historical-slab-screening.csv']:
            (evidence/name).write_bytes((outputs/name).read_bytes())
        report={'result':'PASS','exitCode':proc.returncode,'fixturesAreSyntheticOrTrackedAuditProbes':True,'fixtureSource':str(SOURCE.relative_to(REPO)),'fixtureSourceSha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'scriptSha256':hashlib.sha256(SCRIPT.read_bytes()).hexdigest(),'filesDiscovered':data['filesDiscovered'],'counts':data['counts'],'missingRequiredFieldsChecked':len(required),'jsonCsvRowParity':True,'threshold400C40NoTrigger':True,'v0165StillHeldCandidate':True,'emptyFolderUnresolved':True,'missingInputDirectoryExitCode':bad.returncode,'realHistoricalCasesReplayed':0,'historicalCaseDenominator':None,'temporaryEvidenceDirectory':str(evidence)}
        (HERE/'recheck-test-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps(report,ensure_ascii=False))

if __name__=='__main__':main()
