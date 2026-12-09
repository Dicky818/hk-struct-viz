#!/usr/bin/env python3
"""D2 migration-only proof. Run from any directory; writes JSON to stdout only.
Splits old/new into isolated trees and forces the generator to actually create a file.
Not an engineering acceptance test. No solver import or change to tracked references.
"""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[3]
D1 = ROOT / 'docs/audits/phase-1-d1/frozen-inputs.json'
OLD = ROOT / 'skills/structural-qa-benchmark'
NEW = ROOT / 'skills/structural-calculation-audit'
DATA = Path('references/benchmark-cases.json')
SCRIPT = Path('scripts/verify_benchmarks.py')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def main():
    manifest = json.loads(D1.read_text())
    hashes = {f['path']: f['sha256'] for f in manifest['files']}
    for file, expected in hashes.items():
        require(digest((ROOT / file).read_bytes()) == expected, f'D1 input changed: {file}')
    old = (OLD / DATA).read_bytes()
    original_hashes = {p: digest((OLD / p).read_bytes()) for p in (DATA, SCRIPT)}
    for file, expected in original_hashes.items():
        require(digest((NEW / file).read_bytes()) == expected, f'New resource differs: {file}')
    report = {'scope': 'file migration only, not design acceptance', 'source': manifest['sourceCommit'],
              'd1FrozenFilesVerified': len(hashes), 'generatorSHA256': original_hashes[SCRIPT],
              'frozenJsonSHA256': original_hashes[DATA], 'runs': {}}
    baseline_cases = json.loads(old)['cases']
    baseline_ids = [c['id'] for c in baseline_cases]
    expected_fields = sum(len(c['expected']) for c in baseline_cases)
    require(len(set(baseline_ids)) == len(baseline_ids) == 7 and expected_fields == 46, 'Unexpected denominator')
    with tempfile.TemporaryDirectory(prefix='hksv-d2-') as work:
        for label, source in [('legacy', OLD), ('candidate', NEW)]:
            sandbox = Path(work) / label
            (sandbox / SCRIPT.parent).mkdir(parents=True)
            (sandbox / DATA.parent).mkdir()
            shutil.copy2(source / SCRIPT, sandbox / SCRIPT)
            # No pre-existing JSON, so a skipped write cannot pass this check.
            out = subprocess.run([sys.executable, '-I', str(sandbox / SCRIPT)], cwd=sandbox,
                                 capture_output=True, text=True, check=True)
            generated = (sandbox / DATA).read_bytes()
            cases = json.loads(generated)['cases']
            require([c['id'] for c in cases] == baseline_ids, f'{label}: missing/changed case IDs')
            for a,b in zip(cases, baseline_cases):
                require(a['expected'] == b['expected'] and a['inputs'] == b['inputs'], f"{label}: {b['id']} differs")
            require(generated == old, f'{label}: byte-level drift')
            report['runs'][label] = {'exitCode': out.returncode, 'caseIds': baseline_ids, 'matchedExpectedFields': expected_fields,
                                     'byteIdenticalToD1': True, 'generatedSHA256': digest(generated)}
    for directory in [OLD, NEW]:
        for file, expected in original_hashes.items():
            require(digest((directory / file).read_bytes()) == expected, f'Pinned source changed: {directory.name}/{file}')
    report['sourceCopiesUnchangedAfterReplay'] = True
    report['engineeringHold'] = ['SH-02-C60-VR-SCALING.vc_MPa', 'SH-03-C80-VMAX-7MPA.vc_MPa']
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
