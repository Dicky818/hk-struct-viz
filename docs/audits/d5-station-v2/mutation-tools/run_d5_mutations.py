#!/usr/bin/env python3
"""Isolated D5 mutation runner. No Git operations; never builds the supplied trees.

QA contract: --qa-command is a JSON argv array with {qa}, {product}, {url},
{out}, {sha} placeholders. It MUST invoke the SAME focused runner for all runs.
The runner writes --results-file (default focused-results.json) in {out}.
Expected result: {"rows":[{"id":"D5-STATION-3D", "pass":true,
"evidence":{...}}], "exceptions":[]} (results/additional aliases accepted).
A result is never a mutation kill if infrastructure errors or absent evidence occur.
--build-only verifies compile/HTTP only and explicitly records no assertion verdict.
"""
import argparse
import contextlib
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

IDS = ['D5-STATION-3D', 'D5-STATION-VALUES', 'D5-STATION-UNITS', 'D5-STATION-REVERSE']
EXCLUDED = {'.git', 'node_modules', 'dist', '__pycache__', '.venv', '.pytest_cache'}
FAULTS = [
    ('cut-offset', IDS[0], 'src/components/BeamStationScene.tsx',
     [('position={[section.worldX, 0, 0]}', 'position={[section.worldX + 0.01, 0, 0]}')],
     'Actual Three.js cut group world X is +0.01 m; label remains unchanged.'),
    ('signed-shear', IDS[1], 'src/components/ForceDiagrams.tsx',
     [('data-testid="beam-action-V" data-value={hovered.V}>V={hovered.V.toFixed(2)}', 'data-testid="beam-action-V" data-value={-hovered.V}>V={(-hovered.V).toFixed(2)}')],
     'Both raw and visible selected shear have the wrong sign; case/station unchanged.'),
    ('wrong-unit', IDS[2], 'src/components/ForceDiagrams.tsx',
     [('data-testid="beam-action-V" data-value={hovered.V}>V={hovered.V.toFixed(2)} kN{isEnvelopeMode', 'data-testid="beam-action-V" data-value={hovered.V}>V={hovered.V.toFixed(2)} kN/m{isEnvelopeMode')],
     'Visible selected V uses force per length, not force; raw numerical value unchanged.'),
    ('ray-disabled', IDS[3], 'src/components/BeamStationScene.tsx',
     [('const hit = ray.intersectObject(mesh.current, false)[0];', 'const hit = ([] as THREE.Intersection[])[0];')],
     'Real pointer handler still runs but ray hit is disabled, preventing station selection.'),
    ('event-no-select', IDS[3], 'src/components/BeamStationScene.tsx',
     [('onSelect(selected.sample.x); invalidate();', '/* mutation: selection event remains, state update omitted */ invalidate();')],
     'Real ray hit and emitBeamSelection remain; onSelect state update is omitted.'),
]

def sha(data):
    return hashlib.sha256(data).hexdigest()

def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')

def files(root):
    for base, dirs, names in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDED)
        for name in sorted(names):
            if name in EXCLUDED or name.endswith(('.tsbuildinfo', '.pyc')): continue
            p = Path(base) / name
            yield p.relative_to(root).as_posix(), p

def fingerprint(root):
    manifest = {rel: sha(p.read_bytes()) for rel, p in files(root)}
    return sha(json.dumps(manifest, sort_keys=True).encode()), manifest

def copy_source(src, dst):
    def ignore(directory, names):
        return [n for n in names if n in EXCLUDED or n.endswith(('.tsbuildinfo', '.pyc'))]
    shutil.copytree(src, dst, ignore=ignore)

def patch(root, fault):
    name, assertion, rel, edits, description = fault
    p = root / rel
    original = p.read_text()
    mutated = original
    for old, new in edits:
        count = mutated.count(old)
        if count != 1:
            raise RuntimeError(f'{name}: anchor must match exactly once, got {count}: {old}')
        mutated = mutated.replace(old, new, 1)
    p.write_text(mutated)
    return {'fault': name, 'assertion': assertion, 'path': rel,
            'originalSHA256': sha(original.encode()), 'mutantSHA256': sha(mutated.encode()),
            'edits': [{'before': a, 'after': b} for a, b in edits], 'description': description}

def command(argv, cwd, log, env=None, timeout=180):
    with log.open('w') as f:
        try:
            result = subprocess.run(argv, cwd=cwd, stdout=f, stderr=subprocess.STDOUT,
                                    env=env, timeout=timeout)
            return result.returncode
        except subprocess.TimeoutExpired:
            f.write('\nHARNESS: command timeout\n')
            return 124

def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]

@contextlib.contextmanager
def preview(root, log, timeout=35):
    port = free_port()
    argv = [str(root/'node_modules/.bin/vite'), 'preview', '--host', '127.0.0.1', '--port', str(port), '--strictPort']
    with log.open('w') as f:
        proc = subprocess.Popen(argv, cwd=root, stdout=f, stderr=subprocess.STDOUT, start_new_session=True)
        url = f'http://127.0.0.1:{port}/hk-struct-viz/'
        try:
            started = time.monotonic()
            while True:
                if proc.poll() is not None: raise RuntimeError('Vite preview exited before HTTP readiness')
                try:
                    with urllib.request.urlopen(url, timeout=2) as response:
                        body = response.read()
                        if response.status == 200 and b'<div id="root"' in body: break
                except Exception: pass
                if time.monotonic()-started > timeout: raise RuntimeError('Vite preview HTTP readiness timeout')
                time.sleep(.25)
            yield url, {'status': 200, 'indexSHA256': sha(body), 'url': url, 'argv': argv}
        finally:
            proc.terminate()
            try: proc.wait(timeout=5)
            except subprocess.TimeoutExpired: proc.kill(); proc.wait(timeout=5)

def parse_results(path):
    obj = json.loads(path.read_text())
    if not isinstance(obj, dict): raise RuntimeError('Focused result must be a JSON object')
    for key in ('exceptions', 'errors', 'infrastructureErrors'):
        if obj.get(key): raise RuntimeError(f'QA infrastructure errors: {key}={obj[key]}')
    rows = obj.get('rows', obj.get('results', obj.get('additional')))
    if not isinstance(rows, list): raise RuntimeError('Focused result rows/results/additional array missing')
    selected = {}
    for row in rows:
        ident = row.get('id', row.get('ID'))
        if row.get('status') == 'ERROR':
            raise RuntimeError(f'QA instrumentation row ERROR: {ident}')
        if ident in ('D5-DESKTOP-CONSOLE', 'D5-TARGET'):
            if row.get('status', row.get('pass')) not in ('PASS', True):
                raise RuntimeError(f'QA infrastructure prerequisite failed: {ident}')
        if ident not in IDS: continue
        if ident in selected: raise RuntimeError('Duplicate focused assertion: '+ident)
        state = row.get('pass', row.get('status'))
        if state is True or state == 'PASS': passed = True
        elif state is False or state == 'FAIL': passed = False
        else: raise RuntimeError(f'{ident}: assertion did not execute as PASS/FAIL: {state}')
        reason = row.get('reason', row.get('category', row.get('classification', '')))
        if any(token in str(reason).lower() for token in ('exception', 'infrastructure', 'not-executed', 'webgl-unavailable')):
            raise RuntimeError(f'{ident}: non-product assertion reason {reason}')
        evidence = row.get('evidence', row.get('details', row.get('detail', row.get('observed'))))
        if evidence is None or evidence == {} or evidence == []:
            raise RuntimeError(f'{ident}: direct observation evidence missing')
        selected[ident] = {'pass': passed, 'row': row}
    if set(selected) != set(IDS): raise RuntimeError('Missing focused IDs: '+str(set(IDS)-set(selected)))
    return selected

def verify_cause(name, row):
    """Check measured physical discrepancies, not assertion IDs or interpretation strings."""
    detail = row.get('detail', row.get('evidence', {}))
    try:
        if name == 'cut-offset':
            observations = detail['observations']
            return bool(observations) and all(
                o['scene']['stationId'] == o['state']['stationId'] and
                abs(o['scene']['actualCutWorld'][0] - o['expected']['world'][0] - .01) < 1e-7 and
                all(abs(o['scene']['actualCutWorld'][i] - o['expected']['world'][i]) < 1e-7 for i in (1,2)) and
                abs(o['state']['x'] - o['expected']['x']) < 1e-9
                for o in observations)
        if name == 'signed-shear':
            samples = detail['samples']
            return bool(samples) and all(
                o['state']['caseId'] == o['expected']['caseId'] and
                abs(o['state']['x'] - o['expected']['x']) < 1e-9 and
                o['expected']['V'] != 0 and
                abs(o['state']['actions']['V']['raw'] + o['expected']['V']) < 1e-7 and
                abs(o['state']['actions']['V']['visible']['value'] + o['expected']['V']) < 1e-7
                for o in samples)
        if name == 'wrong-unit':
            observations = detail['observations']
            for o in observations:
                state = o['state']; visible = state['actions']['V']['visible']
                text = visible['text'].replace('−', '-')
                match = re.fullmatch(r'V=([+-]?[0-9]+(?:\.[0-9]+)?)\s+kN/m', text)
                w = 10 if state['caseId'] == 'QA-UDL' else 5 if state['caseId'] == 'QA-HALF' else None
                if w is None or not match or visible['ok']: return False
                expected_v = w * 6 / 2 - w * state['x']
                if abs(state['actions']['V']['raw'] - expected_v) > 1e-7 or abs(float(match[1])-expected_v) > .005: return False
            return bool(observations)
        if name in ('ray-disabled', 'event-no-select'):
            before, after = detail['before'], detail['after']
            unchanged = (detail['changed'] is False and before['stationId'] == after['stationId'] and
                         before['caseId'] == after['caseId'] == 'QA-UDL' and
                         abs(before['x']-1.5)<1e-9 and abs(after['x']-1.5)<1e-9 and
                         after['label'] == 'actual-canvas-click' and detail['projection']['x'] == 4.5 and
                         all(abs(a-b)<1e-7 for a,b in zip(detail['projection']['world'], [1.5,0,.5])))
            hits = detail['actualHitEvents']
            if name == 'ray-disabled': return unchanged and hits == []
            return unchanged and bool(hits) and any(
                e.get('source') == 'canvas' and e['hit']['object']=='beam-analytical-picking-envelope' and
                e['hit']['distance']>0 and len(e['hit']['point'])==3 for e in hits)
    except (KeyError, TypeError, ValueError, IndexError):
        return False
    return False

def run_one(args, seed, qa, dependencies, name, evidence, fault=None):
    run_dir = evidence / name
    run_dir.mkdir()
    work = evidence / '_work'
    if work.exists(): shutil.rmtree(work)
    copy_source(seed, work)
    (work/'node_modules').symlink_to(dependencies, target_is_directory=True)
    record = {'run': name, 'state': 'NOT_EXECUTED', 'productSHA': args.sha,
              'build': None, 'http': None, 'assertions': None,
              'seedContentSHA256': fingerprint(seed)[0],
              'preMutationContentSHA256': fingerprint(work)[0]}
    if record['seedContentSHA256'] != record['preMutationContentSHA256']:
        raise RuntimeError('Isolated source restoration does not match seed')
    if fault:
        record['mutation'] = patch(work, fault)
        dump(run_dir/'mutation.json', record['mutation'])
    env = {**os.environ, 'VITE_GIT_SHA': args.sha}
    argv = [str(work/'node_modules/.bin/vite'), 'build']
    print(f'{name}: building isolated product', flush=True)
    rc = command(argv, work, run_dir/'build.log', env, args.build_timeout)
    record['build'] = {'argv': argv, 'exitCode': rc}
    if rc != 0:
        record['state'] = 'BUILD_ERROR'
        dump(run_dir/'run.json', record)
        return record
    record['distSHA256'], manifest = fingerprint(work/'dist')
    dump(work/'dist/d5-build-fingerprint.json', {'candidateSHA': args.sha, 'artifactsSHA256': record['distSHA256'], 'mutationRun': name})
    dump(run_dir/'dist-sha256.json', manifest)
    try:
        with preview(work, run_dir/'preview.log') as (url, http):
            record['http'] = http
            if args.build_only:
                record['state'] = 'BUILD_HTTP_ONLY'
            else:
                qa_out = run_dir/'qa'; qa_out.mkdir()
                mapping = {'qa': str(qa), 'product': str(work), 'url': url, 'out': str(qa_out), 'sha': args.sha,
                           'harness': str(Path(__file__).resolve().parent)}
                argv = [s.format_map(mapping) for s in json.loads(args.qa_command)]
                print(f'{name}: running unchanged focused QA', flush=True)
                rc = command(argv, qa, run_dir/'qa.log', timeout=args.qa_timeout)
                record['qaCommand'] = argv; record['qaExitCode'] = rc
                if rc not in args.assertion_exit_codes: raise RuntimeError(f'QA infrastructure exit {rc}')
                rows = parse_results(qa_out/args.results_file)
                record['assertions'] = rows
                if fault:
                    target = fault[1]
                    if rows[target]['pass']:
                        record['state'] = 'SURVIVED'
                    elif verify_cause(fault[0], rows[target]['row']):
                        record['state'] = 'DETECTED_SPECIFIC_CAUSE'
                    else:
                        record['state'] = 'TARGET_FAILED_CAUSE_REVIEW_REQUIRED'
                else:
                    record['state'] = 'PASS' if all(v['pass'] for v in rows.values()) else 'RESTORED_OR_BASELINE_FAIL'
    except Exception as exc:
        record['state'] = 'INFRASTRUCTURE_ERROR'; record['error'] = f'{type(exc).__name__}: {exc}'
    dump(run_dir/'run.json', record)
    print(f'{name}: {record["state"]}', flush=True)
    return record

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--product', type=Path, required=True)
    p.add_argument('--sha', required=True, help='Pinned product SHA declared by caller; no Git is invoked')
    p.add_argument('--qa', type=Path, required=True)
    p.add_argument('--qa-sha', help='Optional QA commit SHA declared by caller; content hash always recorded')
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--node-modules', type=Path, help='Read-only existing dependency directory, lockfile must match')
    p.add_argument('--qa-command', help='JSON argv of published focused QA command; placeholders documented above')
    p.add_argument('--results-file', default='focused-results.json')
    p.add_argument('--assertion-exit-codes', nargs='+', type=int, default=[0, 1])
    p.add_argument('--build-only', action='store_true')
    p.add_argument('--build-timeout', type=int, default=180)
    p.add_argument('--qa-timeout', type=int, default=240)
    p.add_argument('--only', nargs='+', choices=[f[0] for f in FAULTS])
    args = p.parse_args()
    args.product = args.product.resolve(); args.qa = args.qa.resolve(); args.out = args.out.resolve()
    if not args.build_only and not args.qa_command: p.error('--qa-command required unless --build-only')
    if len(args.sha) < 7 or any(c not in '0123456789abcdef' for c in args.sha.lower()): p.error('--sha must be a hexadecimal source SHA')
    # Safe default: entire run, including evidence, remains below harness workspace.
    owner = Path(__file__).resolve().parent
    if owner not in args.out.parents: p.error('--out must be a NEW directory below the harness workspace')
    if args.out.exists(): p.error('Evidence directory already exists; prior evidence must remain immutable')
    if args.product == owner or args.qa == owner: p.error('Product/QA source must be distinct from harness')
    args.out.mkdir(parents=True)
    product_hash, product_manifest = fingerprint(args.product)
    qa_hash, qa_manifest = fingerprint(args.qa)
    product_seed = args.out/'_product-pin'; qa_seed = args.out/'_qa-pin'
    copy_source(args.product, product_seed); copy_source(args.qa, qa_seed)
    if fingerprint(product_seed)[0] != product_hash or fingerprint(qa_seed)[0] != qa_hash:
        shutil.rmtree(product_seed); shutil.rmtree(qa_seed)
        raise RuntimeError('Source changed while pinning')
    metadata = {'schema': 'd5-mutations-v1', 'startedUTC': dt.datetime.now(dt.timezone.utc).isoformat(),
                'productPath': str(args.product), 'productSHA': args.sha, 'shaVerification': 'caller-declared; content pinned by SHA256, no Git access',
                'productContentSHA256': product_hash, 'qaPath': str(args.qa), 'qaSHA': args.qa_sha, 'qaContentSHA256': qa_hash,
                'harnessSHA256': sha(Path(__file__).read_bytes()), 'execution': 'serial; isolated copy rebuilt for every run',
                'levels': {'rule': 'NOT_EXECUTED', 'integration': 'NOT_EXECUTED',
                           'E2E': 'NOT_EXECUTED' if args.build_only else 'focused runner only'},
                'runs': []}
    dump(args.out/'product-source-sha256.json', product_manifest)
    dump(args.out/'qa-source-sha256.json', qa_manifest)
    deps = args.out/'_dependencies'
    if args.node_modules:
        deps = args.node_modules.resolve()
        lock = deps.parent/'package-lock.json'
        if not lock.exists() or lock.read_bytes() != (product_seed/'package-lock.json').read_bytes():
            shutil.rmtree(product_seed); shutil.rmtree(qa_seed)
            raise RuntimeError('Reused dependencies must have identical package-lock.json')
    else:
        deps.mkdir(); shutil.copy(product_seed/'package.json', deps/'package.json')
        shutil.copy(product_seed/'package-lock.json', deps/'package-lock.json')
        rc = command(['npm', 'ci', '--no-audit', '--no-fund'], deps, args.out/'npm-ci.log', timeout=300)
        if rc: raise RuntimeError('Isolated npm ci failed')
        deps = deps/'node_modules'
    try:
        base = run_one(args, product_seed, qa_seed, deps, 'baseline', args.out)
        metadata['runs'].append(base)
        if base['state'] not in ('PASS', 'BUILD_HTTP_ONLY'):
            metadata['outcome'] = 'BLOCKED_BASELINE'
        else:
            for fault in FAULTS:
                if args.only and fault[0] not in args.only: continue
                mutant = run_one(args, product_seed, qa_seed, deps, fault[0], args.out, fault)
                metadata['runs'].append(mutant)
                restored = run_one(args, product_seed, qa_seed, deps, fault[0]+'-restored', args.out)
                metadata['runs'].append(restored)
                dump(args.out/'summary.json', metadata)
                if restored['state'] not in ('PASS', 'BUILD_HTTP_ONLY'):
                    metadata['outcome'] = 'BLOCKED_RESTORATION'; break
            else:
                mutants = [r for r in metadata['runs'] if 'mutation' in r]
                metadata['detectedSpecificCause'] = sum(r['state']=='DETECTED_SPECIFIC_CAUSE' for r in mutants)
                metadata['faultsTried'] = len(mutants)
                metadata['outcome'] = ('BUILD_HTTP_ONLY_NO_D5_VERDICT' if args.build_only else
                                       'VERIFIED' if all(r['state']=='DETECTED_SPECIFIC_CAUSE' for r in mutants) else 'NOT_VERIFIED')
    finally:
        metadata['originalProductUnchanged'] = fingerprint(args.product)[0] == product_hash
        metadata['originalQaUnchanged'] = fingerprint(args.qa)[0] == qa_hash
        for name in ('_work', '_product-pin', '_qa-pin', '_dependencies'):
            path = args.out/name
            if path.exists(): shutil.rmtree(path)
        if not metadata['originalQaUnchanged']:
            metadata['qaOriginalChangedDuringRun'] = 'Original QA tree changed concurrently; all runs used the same frozen copy and source hashes.'
        if not metadata['originalProductUnchanged']:
            metadata['outcome'] = 'SOURCE_CHANGED_EXTERNALLY_OR_DURING_RUN'
        dump(args.out/'summary.json', metadata)
    print(json.dumps({k:metadata.get(k) for k in ('outcome','detectedSpecificCause','faultsTried')}, indent=2))
    return 0 if metadata['outcome'] in ('VERIFIED','BUILD_HTTP_ONLY_NO_D5_VERDICT') else 2

if __name__ == '__main__':
    raise SystemExit(main())
