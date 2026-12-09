#!/usr/bin/env python3
"""
Mutation Testing Harness ("Test the Tests") for HKStructViz.
Creates a disposable copy of src/engine, src/types, src/data in /tmp,
intentionally injects 4 canonical calculation/decision faults (M1-M4),
and verifies that run_calculation_audit.ts detects 4/4 for the exact expected reason.
Never modifies the target repository.
"""
import argparse
import os
import pathlib
import shutil
import subprocess
import tempfile


def run_mutant(
    sandbox_root: pathlib.Path,
    repo_root: pathlib.Path,
    audit_script: pathlib.Path,
    label: str,
    rel_path: str,
    old_str: str,
    new_str: str,
    expected_token: str,
) -> bool:
    target = sandbox_root / rel_path
    orig = target.read_text(encoding="utf-8")
    if old_str not in orig:
        print(f"[ERROR] Anchor not found for {label} in {rel_path}: {old_str!r}")
        return False

    target.write_text(orig.replace(old_str, new_str, 1), encoding="utf-8")
    try:
        env = dict(os.environ, AUDIT_REPO_ROOT=str(sandbox_root))
        proc = subprocess.run(
            ["npx", "-y", "tsx", str(audit_script)],
            cwd=str(repo_root),
            env=env,
            capture_output=True,
            text=True,
            timeout=90,
        )
        out = proc.stdout + proc.stderr
        hits = [ln for ln in out.splitlines() if "[DISCREPANCY]" in ln and expected_token in ln]
        ok = len(hits) > 0
        print(f"[MUTATION {'DETECTED' if ok else 'MISSED'}] {label}")
        print(f"  Target : {rel_path}")
        print(f"  Mutant : {old_str.strip()!r} -> {new_str.strip()!r}")
        for h in hits[:2]:
            print(f"  Caught : {h}")
        return ok
    finally:
        target.write_text(orig, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run 4-mutant Test-the-Tests audit check.")
    parser.add_argument("--repo", default="/home/ubuntu/hk-struct-viz", help="Path to HKStructViz repo")
    args = parser.parse_args()

    repo_root = pathlib.Path(args.repo).resolve()
    audit_script = pathlib.Path(__file__).resolve().parent / "run_calculation_audit.ts"

    with tempfile.TemporaryDirectory(prefix="hkstructviz-mutation-") as tmp:
        sandbox = pathlib.Path(tmp)
        (sandbox / "src").mkdir()
        for sub in ("engine", "types", "data"):
            shutil.copytree(repo_root / "src" / sub, sandbox / "src" / sub)
        os.symlink(repo_root / "node_modules", sandbox / "node_modules")
        shutil.copy2(repo_root / "package.json", sandbox / "package.json")

        mutants = [
            (
                "M1: Omit beam self-weight",
                "src/engine/beamSolver.ts",
                "const gkTotal = selfWeight_kNm + gkExtra;",
                "const gkTotal = 0 + gkExtra; // MUTANT M1",
                "PILOT-A (A2",
            ),
            (
                "M2: Change column strict < 15 to <= 15",
                "src/engine/columnSolver.ts",
                "const isSlenderX = slenderRatioX >= slenderLimit;\n  const isSlenderY = slenderRatioY >= slenderLimit;",
                "const isSlenderX = slenderRatioX > slenderLimit;\n  const isSlenderY = slenderRatioY > slenderLimit; // MUTANT M2",
                "PILOT-B ((15.00, 14.99)",
            ),
            (
                "M3: Change column either-axis (||) to both-axes (&&)",
                "src/engine/columnSolver.ts",
                "const isSlender = isSlenderX || isSlenderY;",
                "const isSlender = isSlenderX && isSlenderY; // MUTANT M3",
                "PILOT-B ((15.00, 14.99)",
            ),
            (
                "M4: Make column report select last case instead of max DCR",
                "src/engine/columnSolver.ts",
                "const governingCaseResult = pool.reduce((best, c) => {\n    const cFail = c.status === 'FAIL';\n    const bFail = best.status === 'FAIL';\n    if (cFail !== bFail) return cFail ? c : best;\n    return c.dcrExact > best.dcrExact ? c : best;\n  }, pool[0]);",
                "const governingCaseResult = pool[pool.length - 1]; // MUTANT M4",
                "PILOT-C (Combined Case C",
            ),
        ]

        detected = sum(
            1
            for m in mutants
            if run_mutant(sandbox, repo_root, audit_script, *m)
        )
        print(f"\nMUTATION RESULT: {detected} / {len(mutants)} detected")
        return 0 if detected == len(mutants) else 1


if __name__ == "__main__":
    raise SystemExit(main())
