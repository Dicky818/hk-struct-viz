#!/usr/bin/env python3
"""D1 adapter: retain original 44 assertion predicates; relocate I/O only.
Usage: python3 rerun_exact_matrix.py --root /path/to/pristine/v0.16.0 --port 4193
Requires existing fresh dist, Python Playwright/Chromium/Linux WebKit, pdftotext.
"""
import argparse
import ast
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import time
import traceback
import urllib.request

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('--root', type=Path, required=True)
ap.add_argument('--port', type=int, default=4193)
args = ap.parse_args()
root = args.root.resolve()
assert (root / 'dist/index.html').is_file(), 'Build pristine tag first'
assert subprocess.check_output(['git', '-C', str(root), 'describe', '--tags', '--exact-match'], text=True).strip() == 'v0.16.0'
# Prevent fallback to another user's server on this port.
import socket
with socket.socket() as check:
    check.bind(('127.0.0.1', args.port))
run = HERE / 'outputs'
run.mkdir(exist_ok=True)
original = (HERE / 'original/runner-v0.16.0-exact.py').read_text()
start = original.index('proc = subprocess.Popen(')
end = original.index('results = {', start)
code = original[:start] + original[end:]
for old, new in [
    ('/home/ubuntu/transfer-audit151/envelope/', str(HERE / 'fixtures') + '/'),
    ('/home/ubuntu/transfer-audit151/small-moment/', str(HERE / 'fixtures') + '/'),
    ('/home/ubuntu/transfer-audit151/plate/', str(HERE / 'fixtures') + '/'),
    ('/tmp/v016_', str(run) + '/v016_'),
]:
    code = code.replace(old, new)
code = code.replace('    proc.terminate()\n    proc.wait()', '    pass  # adapter owns the isolated server lifecycle')
# Prove every original assertion call is unchanged in the adapted executable.
def predicates(text):
    return [ast.dump(n, include_attributes=False) for n in ast.walk(ast.parse(text))
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'assert_ok']
assert predicates(original) == predicates(code)
(run / 'adapted-executable.py').write_text(code)
serverlog = (run / 'server.log').open('w')
proc = subprocess.Popen([str(root / 'node_modules/.bin/vite'), 'preview', '--host', '127.0.0.1', '--port', str(args.port), '--strictPort'], cwd=root, stdout=serverlog, stderr=subprocess.STDOUT, start_new_session=True)
base = f'http://127.0.0.1:{args.port}/hk-struct-viz/'
ns = {'BASE_URL': base, '__name__': '__main__'}
meta = {'startedUTC': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'url': base,
        'root': str(root), 'gitSHA': subprocess.check_output(['git', '-C', str(root), 'rev-parse', 'HEAD'], text=True).strip(),
        'originalAssertionCallASTUnchanged': True, 'originalRunnerSHA256': hashlib.sha256(original.encode()).hexdigest(),
        'expectedChecks': 44, 'exception': None}
rc = 0
try:
    for _ in range(80):
        if proc.poll() is not None:
            raise RuntimeError(f'Isolated server exited {proc.returncode}')
        try:
            with urllib.request.urlopen(base, timeout=1) as response:
                assert response.status == 200
            break
        except OSError:
            time.sleep(.25)
    else:
        raise RuntimeError('Isolated server startup timed out')
    print(f'D1 isolated static production target: {base}', flush=True)
    exec(compile(code, 'original/runner-v0.16.0-exact.py (I/O adapted)', 'exec'), ns)
except BaseException as error:
    rc = 1
    meta['exception'] = f'{type(error).__name__}: {error}'
    traceback.print_exc()
finally:
    os.killpg(proc.pid, signal.SIGTERM)
    proc.wait(timeout=15)
    serverlog.close()
    meta.update({'finishedUTC': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'serverStopped': proc.poll() is not None})
    result = ns.get('results', {'errors': [], 'checks': []})
    result['execution'] = meta
    result['completedChecks'] = len(result['checks'])
    result['passCount'] = sum(x['status'] == 'PASS' for x in result['checks'])
    result['failCount'] = sum(x['status'] == 'FAIL' for x in result['checks'])
    (run / 'matrix-results.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    for pdf in run.glob('*.pdf'):
        text = subprocess.check_output(['pdftotext', str(pdf), '-'], text=True)
        pdf.with_suffix('.txt').write_text(text)
    print(f'D1 result: {result["passCount"]}/{meta["expectedChecks"]}, exceptions={meta["exception"]}, isolated server stopped={meta["serverStopped"]}', flush=True)
raise SystemExit(rc)
