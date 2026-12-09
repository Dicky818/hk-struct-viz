#!/usr/bin/env python3
"""D4 technical rehearsal; mutate only disposable copies; never grant signoff.
Frozen D1/D2 scripts are invoked unchanged. Exit 0 means technical checks only.
"""
import argparse
import datetime
import difflib
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

SCRIPT_DIR = Path(__file__).resolve().parent
OLD_AUDIT = 'skills/structural-calculation-audit/scripts/run_calculation_audit.ts'
NEW_AUDIT = 'skills/structural-calculation-audit/scripts/run_d4_assertions.ts'
FROZEN_MUTATION = 'skills/structural-calculation-audit/scripts/run_mutation_check.py'
A2 = 'PILOT-A (A2 SW=ON, extra=7, SW=3)'
BX = 'PILOT-B ((15.00, 14.99) -> SLENDER X)'
BY = 'PILOT-B ((14.99, 15.00) -> SLENDER Y (reversed))'
BY_ABOVE = 'PILOT-B ((14.99, 15.01) -> SLENDER Y)'
C_ORDER = 'PILOT-C (Combined Case C governs & order-invariant)'
C_TIE = 'PILOT-C (Equal-DCR tie rule)'
MUTANTS = [
    dict(id='M1', path='src/engine/beamSolver.ts', old='const gkTotal = selfWeight_kNm + gkExtra;', new='const gkTotal = 0 + gkExtra; // D4 MUTANT M1', target=A2, failures=[A2], reasons=['Total=7.0000', 'RL=21.0000', 'RR=21.0000', 'M_mid=31.5000']),
    dict(id='M2', path='src/engine/columnSolver.ts', old='const isSlenderX = slenderRatioX >= slenderLimit;\n  const isSlenderY = slenderRatioY >= slenderLimit;', new='const isSlenderX = slenderRatioX > slenderLimit;\n  const isSlenderY = slenderRatioY > slenderLimit; // D4 MUTANT M2', target=BX, failures=[BX, BY], reasons=['ratios=(15.0000, 14.9900)', 'isSlender=false (X=false, Y=false)', 'MaddX=0.000']),
    dict(id='M3', path='src/engine/columnSolver.ts', old='const isSlender = isSlenderX || isSlenderY;', new='const isSlender = isSlenderX && isSlenderY; // D4 MUTANT M3', target=BX, failures=[BX, BY, BY_ABOVE], reasons=['ratios=(15.0000, 14.9900)', 'isSlender=false (X=true, Y=false)']),
    dict(id='M4', path='src/engine/columnSolver.ts', old="const governingCaseResult = pool.reduce((best, c) => {\n    const cFail = c.status === 'FAIL';\n    const bFail = best.status === 'FAIL';\n    if (cFail !== bFail) return cFail ? c : best;\n    return c.dcrExact > best.dcrExact ? c : best;\n  }, pool[0]);", new='const governingCaseResult = pool[pool.length - 1]; // D4 MUTANT M4', target=C_ORDER, failures=[C_ORDER, C_TIE], reasons=['gov([C,B,A])=LC-A', 'signs preserved=true']),
    dict(id='M5', path='src/engine/transferBeamDesign.ts', old="const globalVerdict: TransferBeamResult['globalVerdict'] = anyFail\n    ? 'FAIL'\n    : upliftBlocked\n    ? 'BLOCKED'\n    : 'NOT_ASSESSED';", new="const globalVerdict: TransferBeamResult['globalVerdict'] = anyFail\n    ? 'FAIL'\n    : upliftBlocked\n    ? 'BLOCKED'\n    : 'PASS'; // D4 MUTANT M5", target='D4-M5-GLOBAL-NOT_ASSESSED', failures=['D4-M5-GLOBAL-NOT_ASSESSED'], additionalEdits=[dict(path='src/engine/beamSolver.ts', old="      finalOverallStatus = 'NOT_ASSESSED';", new="      finalOverallStatus = 'PASS'; // D4 MUTANT M5: bypass redundant integration scope gate")]),
    # Ratio is dimensionless in the actual production failFlags; not 1e-6 MPa or a toy helper.
    dict(id='M6', path='src/engine/transferBeamDesign.ts', old='    topBearingUtilRatio > 1.0,', new='    topBearingUtilRatio > 1.0 + 1e-6, // D4 MUTANT M6', target='D4-M6-ABOVE-LOCAL', failures=['D4-M6-ABOVE-LOCAL']),
]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args], text=True).strip()


def hashes(root, files):
    return {p: sha((root / p).read_bytes()) for p in files}


def fingerprint(items):
    return sha(json.dumps(items, sort_keys=True, separators=(',', ':')).encode())


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


def invoke(root, tsx, script, out, stem):
    cmd = [str(tsx), str(root / script)]
    env = dict(os.environ, AUDIT_REPO_ROOT=str(root), AUDIT_STRICT_EXIT='1', NO_COLOR='1')
    try:
        p = subprocess.run(cmd, cwd=root, env=env, capture_output=True, text=True, timeout=120)
        record = dict(command=cmd, cwd=str(root), exitStatus=p.returncode, timeout=False, stdout=p.stdout, stderr=p.stderr)
    except subprocess.TimeoutExpired as e:
        record = dict(command=cmd, cwd=str(root), exitStatus=None, timeout=True, stdout=str(e.stdout or ''), stderr=str(e.stderr or ''))
    (out / (stem + '.stdout.log')).write_text(record.pop('stdout'))
    (out / (stem + '.stderr.log')).write_text(record.pop('stderr'))
    record['stdoutFile'] = stem + '.stdout.log'
    record['stderrFile'] = stem + '.stderr.log'
    return record


def suite(root, tsx, out, stem):
    old = invoke(root, tsx, OLD_AUDIT, out, stem + '-old20')
    new = invoke(root, tsx, NEW_AUDIT, out, stem + '-added13')
    old_text = (out / old['stdoutFile']).read_text()
    new_text = (out / new['stdoutFile']).read_text()
    old_rows = [dict(status=m[0], id=m[1], detail=m[2]) for m in re.findall(r'^\[(PASS|DISCREPANCY)\] (.+?): (.*)$', old_text, re.M)]
    new_rows = [json.loads(line.removeprefix('D4_FINDING ')) for line in new_text.splitlines() if line.startswith('D4_FINDING ')]
    inputs = [json.loads(line.removeprefix('D4_INPUT ')) for line in new_text.splitlines() if line.startswith('D4_INPUT ')]
    rows = old_rows + new_rows
    complete = len(old_rows) == 20 and len(new_rows) == 13 and len({r['id'] for r in rows}) == 33 and len(inputs) == 5 and len({r['id'] for r in inputs}) == 5
    return dict(old=old, added=new, findings=rows, inputs=inputs, complete=complete,
                green=complete and old['exitStatus'] == 0 and new['exitStatus'] == 0 and all(r['status'] == 'PASS' for r in rows))


def target_reason(m, findings):
    target = next((r for r in findings if r['id'] == m['target']), None)
    if not target or target['status'] != 'DISCREPANCY':
        return False
    if m['id'] in ('M1', 'M2', 'M3', 'M4'):
        return all(s in target['detail'] for s in m['reasons'])
    if m['id'] == 'M5':
        local = next(r for r in findings if r['id'] == 'D4-M5-LOCAL-PASS')
        return target['actual'] == {'globalVerdict': 'PASS', 'status': 'PASS', 'overall': 'PASS'} and local['status'] == 'PASS' and local['actual']['local'] == 'PASS'
    raw = next(r for r in findings if r['id'] == 'D4-M6-ABOVE-RAW')
    isolated = next(r for r in findings if r['id'] == 'D4-M6-ABOVE-ISOLATED')
    return target['actual']['local'] == 'PASS' and target['expected']['local'] == 'FAIL' and raw['status'] == 'PASS' and raw['actual']['rawRatio'] == 1.0000005 and isolated['status'] == 'PASS'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, required=True)
    parser.add_argument('--candidate-sha', required=True, help='Exact full HEAD SHA, not a branch name')
    parser.add_argument('--out', type=Path, required=True, help='New evidence directory; must not already exist')
    parser.add_argument('--tsx', type=Path, help='Pinned local tsx executable; default discovers installed local/cache executable, never downloads')
    parser.add_argument('--require-clean', action='store_true', help='Require fully clean exact candidate checkout (formal rerun preparation only; still no engineering signoff)')
    args = parser.parse_args()
    repo = args.repo.resolve()
    out = args.out.resolve()
    if not re.fullmatch(r'[0-9a-f]{40}', args.candidate_sha) or git(repo, 'rev-parse', 'HEAD') != args.candidate_sha:
        raise RuntimeError('Candidate must match exact full HEAD SHA')
    dirty = git(repo, 'status', '--porcelain')
    if args.require_clean and dirty:
        raise RuntimeError('Clean exact candidate checkout required; working tree is dirty')
    if out.exists():
        raise RuntimeError('Refusing to overwrite evidence directory')
    if out.is_relative_to(repo) and not out.is_relative_to(repo / 'docs/audits/phase-1-d4'):
        raise RuntimeError('Evidence inside repository is restricted to docs/audits/phase-1-d4')
    tsx = args.tsx or repo / 'node_modules/.bin/tsx'
    if not tsx.exists():
        candidates = sorted((Path.home() / '.npm/_npx').glob('*/node_modules/.bin/tsx'))
        if not candidates:
            raise RuntimeError('No local tsx: prepare tsx separately; harness never installs dependencies')
        tsx = candidates[0]
    tsx = tsx.resolve()
    if not (repo / 'node_modules').is_dir():
        raise RuntimeError('Prepare node_modules before running; no install or product write is performed')
    source_files = git(repo, 'ls-files', 'src').splitlines()
    guard_files = source_files + ['package.json', 'package-lock.json', OLD_AUDIT, FROZEN_MUTATION, 'docs/audits/phase-1-d1/frozen-inputs.json', 'docs/audits/phase-1-d2/slab-probe.ts']
    before = hashes(repo, guard_files)
    # Reject dirty production, dependencies and frozen baseline inputs even during an overlay rehearsal.
    for p, value in before.items():
        if value != sha(subprocess.check_output(['git', '-C', str(repo), 'show', f'{args.candidate_sha}:{p}'])):
            raise RuntimeError(f'Candidate-tracked input changed: {p}')
    frozen = json.loads((repo / 'docs/audits/phase-1-d1/frozen-inputs.json').read_text())
    for item in frozen['files']:
        if sha((repo / item['path']).read_bytes()) != item['sha256']:
            raise RuntimeError(f'D1 frozen hash mismatch: {item["path"]}')
    out.mkdir(parents=True)
    snapshots = out / 'scripts-snapshot'
    snapshots.mkdir()
    for p in [OLD_AUDIT, FROZEN_MUTATION, NEW_AUDIT, 'skills/structural-calculation-audit/scripts/run_d4_rehearsal.py', 'docs/audits/phase-1-d2/slab-probe.ts']:
        shutil.copy2(repo / p, snapshots / Path(p).name)
    result = dict(schema='hksv-d4-rehearsal-v1', candidateSha=args.candidate_sha,
                  timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                  mode='technical-rehearsal', formalD4=False, humanSignoff=False,
                  d3Tickets='not human reviewed; technical fixtures only', originalWorkingTreeStatus=dirty,
                  environment=dict(node=subprocess.check_output(['node', '--version'], text=True).strip(), python=subprocess.check_output(['python3', '--version'], text=True).strip(), tsx=str(tsx), tsxVersion=subprocess.check_output([str(tsx), '--version'], text=True).strip(), tsxCliSha256=sha(tsx.read_bytes()), packageLockSha256=before['package-lock.json']),
                  inputScripts=hashes(repo, [OLD_AUDIT, FROZEN_MUTATION, NEW_AUDIT, 'skills/structural-calculation-audit/scripts/run_d4_rehearsal.py']),
                  sourceBefore=before, solverFingerprintBefore=fingerprint({p: before[p] for p in source_files}),
                  mutants=[], incident={}, blockers=[])
    try:
        with tempfile.TemporaryDirectory(prefix='hksv-d4-') as tmp:
            root = Path(tmp)
            shutil.copytree(repo / 'src', root / 'src')
            for p in ['package.json', 'package-lock.json', OLD_AUDIT, NEW_AUDIT, 'docs/audits/phase-1-d2/slab-probe.ts']:
                (root / p).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(repo / p, root / p)
            (root / 'node_modules').symlink_to(repo / 'node_modules', target_is_directory=True)
            # Only read-only git rev-parse is executed by the unchanged D2 script.
            (root / '.git').symlink_to(repo / '.git', target_is_directory=True)
            base_hashes = hashes(root, source_files)
            result['baseline'] = suite(root, tsx, out, 'baseline')
            if not result['baseline']['green']:
                raise RuntimeError('Baseline not 20/20 plus 13/13: mutations not attempted')
            dump(out / 'baseline-findings.json', result['baseline']['findings'])
            dump(out / 'fixed-inputs.json', result['baseline']['inputs'])
            for m in MUTANTS:
                print(f'{m["id"]}: injecting one declared fault into disposable copy', flush=True)
                edits = [m] + m.get('additionalEdits', [])
                originals = {}
                patch = ''
                for edit in edits:
                    target = root / edit['path']
                    orig = target.read_text()
                    if orig.count(edit['old']) != 1:
                        raise RuntimeError(f'{m["id"]}: unique production anchor mismatch: {edit["path"]}')
                    originals[edit['path']] = orig
                    changed = orig.replace(edit['old'], edit['new'], 1)
                    patch += ''.join(difflib.unified_diff(orig.splitlines(True), changed.splitlines(True), fromfile='a/' + edit['path'], tofile='b/' + edit['path']))
                    target.write_text(changed)
                (out / (m['id'] + '.diff')).write_text(patch)
                changed_hashes = hashes(root, source_files)
                if sorted(p for p in source_files if changed_hashes[p] != base_hashes[p]) != sorted(originals):
                    raise RuntimeError('Unexpected extra changed source file')
                try:
                    mutated = suite(root, tsx, out, m['id'] + '-mutated')
                finally:
                    for p, orig in originals.items():
                        (root / p).write_text(orig)
                restored_hashes = hashes(root, source_files)
                restored = suite(root, tsx, out, m['id'] + '-restored')
                failed_ids = [r['id'] for r in mutated['findings'] if r['status'] == 'DISCREPANCY']
                proper_exit = (mutated['old']['exitStatus'], mutated['added']['exitStatus']) == ((2, 0) if m['id'] in ('M1', 'M2', 'M3', 'M4') else (0, 2))
                input_stable = mutated['inputs'] == restored['inputs'] == result['baseline']['inputs']
                caught = mutated['complete'] and proper_exit and set(failed_ids) == set(m['failures']) and target_reason(m, mutated['findings']) and restored['green'] and restored_hashes == base_hashes and input_stable
                item = dict(**m, diffFile=m['id'] + '.diff', preSourceSha256=base_hashes[m['path']], mutantSourceSha256=changed_hashes[m['path']], restoredSourceSha256=restored_hashes[m['path']], preFingerprint=fingerprint(base_hashes), mutantFingerprint=fingerprint(changed_hashes), postFingerprint=fingerprint(restored_hashes), expectedFailureIds=m['failures'], actualFailureIds=failed_ids, exactTargetAssertion=next((r for r in mutated['findings'] if r['id'] == m['target']), None), mutated=mutated, restored=restored, detectedForExactReason=caught)
                item['fixedInputsUnchanged'] = input_stable
                item['changedFiles'] = {p: dict(before=base_hashes[p], mutated=changed_hashes[p], restored=restored_hashes[p]) for p in originals}
                result['mutants'].append(item)
                dump(out / (m['id'] + '-record.json'), item)
                print(f'{m["id"]}: exact-reason={caught}; exits={mutated["old"]["exitStatus"]}/{mutated["added"]["exitStatus"]}; restored={restored["green"]}', flush=True)
            result['postBaseline'] = suite(root, tsx, out, 'post-baseline')
            incident_run = invoke(root, tsx, 'docs/audits/phase-1-d2/slab-probe.ts', out, 'D2-SLAB-01')
            result['incident']['execution'] = incident_run
            if incident_run['exitStatus'] != 0:
                raise RuntimeError('D2 incident/control probe failed or crashed; incident evidence incomplete')
            incident = json.loads((out / incident_run['stdoutFile']).read_text())
            dump(out / 'D2-SLAB-01-results.json', incident)
            flat, shallow, rib, ordinary = incident['results']
            incident_ok = flat['original']['punching']['status'] == 'PASS' and not flat['independentSameSection']['punching']['firstRingNoLinksSafe'] and rib['original']['rib']['status'] == 'PASS' and rib['independentSameSection']['rib']['statusUsingExistingRibClassifier'] == 'WARN' and all(r['original']['overall'] == 'WARN' for r in incident['results'])
            controls_ok = shallow['original']['punching']['status'] == 'WARN' and shallow['independentSameSection']['punching']['firstRingNoLinksSafe'] and not ordinary['original']['line']['usesShared'] and abs(ordinary['original']['line']['vc'] - ordinary['independentSameSection']['line']['vc']) < 1e-12
            result['incident'].update(label='Known original false-greens remain reproducible; incident only, never product PASS or mutant credit', originalFalseGreensReproduced=2 if incident_ok else 0, expected=2, originalD2ControlsPassed=2 if controls_ok else 0, controlsExpected=2, shaMatches=incident['sha'] == args.candidate_sha, sourceHashesMatch=all(v == base_hashes[p] for p, v in incident['sourceHashes'].items()))
            if not incident_ok or not controls_ok:
                raise RuntimeError('Original D2 incident or controls not reproduced')
    except Exception as e:
        result['blockers'].append(str(e))
    finally:
        after = hashes(repo, guard_files)
        result['sourceAfter'] = after
        result['solverFingerprintAfter'] = fingerprint({p: after[p] for p in source_files})
        result['sourceUnchanged'] = before == after and git(repo, 'rev-parse', 'HEAD') == args.candidate_sha
        result['detected'] = sum(m['detectedForExactReason'] for m in result['mutants'])
        result['attempted'] = len(result['mutants'])
        result['planned'] = len(MUTANTS)
        result['technicalChecksPassed'] = not result['blockers'] and result['sourceUnchanged'] and result['detected'] == 6 and result.get('postBaseline', {}).get('green', False) and result['incident'].get('shaMatches', False) and result['incident'].get('sourceHashesMatch', False)
        result['exitStatus'] = 0 if result['technicalChecksPassed'] else 1
        dump(out / 'execution.json', result)
        files = sorted(p for p in out.rglob('*') if p.is_file() and p.name != 'SHA256SUMS')
        (out / 'SHA256SUMS').write_text(''.join(f'{sha(p.read_bytes())}  {p.relative_to(out)}\n' for p in files))
        print(json.dumps({k: result[k] for k in ('candidateSha', 'detected', 'attempted', 'planned', 'technicalChecksPassed', 'humanSignoff', 'formalD4', 'exitStatus', 'blockers')}, ensure_ascii=False), flush=True)
        print(f'Evidence: {out}', flush=True)
    return result['exitStatus']


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Exception as e:
        print(f'D4 HARNESS BLOCKED: {e}', flush=True)
        raise SystemExit(1)
