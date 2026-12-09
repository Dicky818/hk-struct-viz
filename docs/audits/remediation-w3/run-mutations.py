#!/usr/bin/env python3
"""W3 deterministic fault detection. All writes stay in this worktree; restore in finally."""
from pathlib import Path
import hashlib, json, subprocess
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'docs/audits/remediation-w3/logs'
MUTANTS = [
 ('M1-zero-accepted', 'src/engine/geometryValidation.ts', 'value > 0) return null;', 'value >= 0) return null;', 'beam/ordinary/direct/zero', 'expected [Function] to throw an error'),
 ('M2-missing-height-borrowed', 'src/store/useBeamStore.ts', "merged.depthMm = preserveSectionDimension(raw, 'depthMm');", "merged.depthMm = Object.hasOwn(raw, 'depthMm') ? raw.depthMm : base.depthMm;", 'beam/ordinary/raw import/missing', 'expected [Function] to throw an error'),
 ('M3-stale-design-title', 'src/components/BlockedSectionGeometry.tsx', '未進行分析 No analysis', '未進行分析 No analysis Design Calculation Sheet', 'D5-INVALID-beam-screen and print', 'not to match'),
 ('M4-project-bypass', 'src/engine/projectTransferSolver.ts', 'if (errors.length) return {', 'if (false) return {', 'Project invalid beam height/zero', 'to deeply equal []'),
]
results = []
for name, filename, old, new, target, expected in MUTANTS:
    path = ROOT / filename
    original = path.read_bytes()
    text = original.decode()
    assert text.count(old) == 1, (name, text.count(old))
    try:
        path.write_text(text.replace(old, new))
        result = subprocess.run(['npm', 'test', '--', 'src/engine/__tests__/remediationW3.test.tsx', '-t', target], cwd=ROOT, capture_output=True, text=True)
        log = result.stdout + result.stderr
        (OUT / f'{name}.log').write_text(log)
        detected = result.returncode != 0 and expected in log and 'AssertionError' in log
        results.append({'id': name, 'target': target, 'expectedAssertion': expected, 'exitCode': result.returncode, 'detectedForExpectedReason': detected, 'originalSHA256': hashlib.sha256(original).hexdigest()})
        print(name, 'DETECTED' if detected else 'NOT DETECTED', flush=True)
    finally:
        path.write_bytes(original)
        assert path.read_bytes() == original
(OUT.parent / 'mutation-results.json').write_text(json.dumps(results, indent=2) + '\n')
raise SystemExit(0 if all(row['detectedForExpectedReason'] for row in results) else 1)
