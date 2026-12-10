#!/usr/bin/env python3
"""Disposable /tmp 4-fault mutation check for Phase 1 two-way solid slab linear shear."""
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

REPO = Path("/home/ubuntu/hksv-slab-remediation")
MUTANTS = [
    (
        "P1-M1-wrong-steel-on-Y-cont",
        "src/engine/slabSolver.ts",
        "        stripId: 'tw_y_neg',\n        betaV: twoWaySummary.betaVyCont,\n        dMm: dTopYMm,\n        AsEffectiveMm2PerM: AsTopYProvPerM,",
        "        stripId: 'tw_y_neg',\n        betaV: twoWaySummary.betaVyCont,\n        dMm: dTopYMm,\n        AsEffectiveMm2PerM: AsBotXProvPerM,",
    ),
    (
        "P1-M2-wrong-depth-on-Y-cont",
        "src/engine/slabSolver.ts",
        "        stripId: 'tw_y_neg',\n        betaV: twoWaySummary.betaVyCont,\n        dMm: dTopYMm,",
        "        stripId: 'tw_y_neg',\n        betaV: twoWaySummary.betaVyCont,\n        dMm: dTopMm,",
    ),
    (
        "P1-M3-relax-strict-equality",
        "src/engine/slabShear.ts",
        "    : p.v < p.vcNoLinks ? 'NO_LINKS' as const",
        "    : p.v <= p.vcNoLinks ? 'NO_LINKS' as const",
    ),
    (
        "P1-M4-pick-gov-by-raw-shear-not-ratio",
        "src/engine/slabSolver.ts",
        "      if (cur.utilRatio !== best.utilRatio) {\n        return cur.utilRatio > best.utilRatio ? cur : best;\n      }",
        "      if (cur.shearKNPerM !== best.shearKNPerM) {\n        return cur.shearKNPerM > best.shearKNPerM ? cur : best;\n      }",
    ),
]

results = []
with tempfile.TemporaryDirectory(prefix="p1-mut-") as tmp:
    work = Path(tmp) / "repo"
    shutil.copytree(REPO, work, symlinks=True, ignore=shutil.ignore_patterns(".git", "dist"))
    for mid, rel_path, old, new in MUTANTS:
        target = work / rel_path
        orig = target.read_text(encoding="utf-8")
        assert old in orig, f"Pattern not found for {mid}"
        target.write_text(orig.replace(old, new, 1), encoding="utf-8")
        proc = subprocess.run(
            ["npx", "vitest", "run", "src/engine/__tests__/slabPhase1TwoWay.test.tsx"],
            cwd=work,
            capture_output=True,
            text=True,
        )
        target.write_text(orig, encoding="utf-8")
        killed = proc.returncode != 0
        fail_lines = [l.strip() for l in (proc.stdout + "\n" + proc.stderr).splitlines() if "FAIL " in l or "AssertionError" in l][:4]
        results.append({"id": mid, "killed": killed, "returncode": proc.returncode, "sample": fail_lines})
        print(f"  {mid}: {'KILLED' if killed else 'SURVIVED'} (rc={proc.returncode})")

killed_count = sum(1 for r in results if r["killed"])
summary = {"phase": "P1", "detected": killed_count, "total": len(results), "mutants": results}
(REPO / "docs/audits/slab-p1-two-way/p1-mutation-results.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
print(f"Phase 1 mutation score: {killed_count}/{len(results)}")
raise SystemExit(0 if killed_count == len(results) else 1)
