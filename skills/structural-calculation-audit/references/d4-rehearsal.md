# D4 isolated technical rehearsal

Read the approved `docs/audits/phase-1-d3-d5-acceptance.md` and D2 record before running. Keep the D1 frozen manifest, `run_calculation_audit.ts`, `run_mutation_check.py`, historical fixtures and production source unchanged. Use the new D4 entry point; never replace frozen scripts with stronger versions.

## One-command execution

Prepare dependencies separately. Use a local `tsx` executable (rehearsed with 4.23.15). The harness never downloads packages. Require the exact full commit SHA, not a moving branch name. Use a new evidence directory outside the checkout for a clean-candidate rerun:

```bash
python3 skills/structural-calculation-audit/scripts/run_d4_rehearsal.py \
  --repo "$PWD" --candidate-sha "$CANDIDATE_SHA" --require-clean \
  --tsx "$TSX_BIN" --out "$NEW_EVIDENCE_DIRECTORY"
```

Allow `--require-clean` to be omitted only for explicitly labelled technical-overlay development. Even then, reject any production source, dependency manifest, original audit or D2 probe that differs from the candidate commit. Record both the candidate SHA and the hashes of the new, possibly uncommitted test scripts. Never label an overlay run as a clean-commit rerun.

## Fixed test inventory

Run all original 20 assertions unchanged, including Pilot A/B/C. Run 13 additional assertions: four M5 checks (coexistent case, local PASS with nonempty unassessed list, global NOT_ASSESSED, heavy-case FAIL control), plus three checks per M6 boundary (measured raw ratio, isolation of all other fail flags, local verdict). Freeze these IDs and five full input objects before mutation. Require identical input objects and SHA values during each injection and restoration.

Inject only the declared six faults into `/tmp` copies of the production source. Preserve each unified diff, expected and actual failure IDs, actual values, source hashes, full-source fingerprints and subprocess exit codes. Require the old/new suite exit pair `(2,0)` for M1–M4 and `(0,2)` for M5–M6. A missing anchor, incomplete inventory, unexpected failure, crash, missing file or timeout earns no detection credit. Restore after every mutant, require original 20/20 and additional 13/13 again, then run the complete clean baseline once more.

M1–M4 retain the original mutation semantics and exact Pilot assertion IDs. Require numerical/branch evidence, not a matching substring alone. Permit only the declared related failure set: M1 A2; M2 the exact X/Y boundaries; M3 the two boundaries and Y-above; M4 order-invariance and first-in-order tie.

M5 must produce real local `PASS` with nonempty unassessed items and erroneous global `PASS` in all three production fields: `transferBeam.globalVerdict`, `transferBeam.status`, and `overallStatus`. The production path has two independent gates. Declare both edits as one composite scope-gating fault: the transfer evaluator's `NOT_ASSESSED` branch and the beam integration mapper's `NOT_ASSESSED` fallback. Do not credit evaluator-only mutation when the integration layer still blocks whole-result PASS. Preserve such an incomplete-injection attempt as a failed rehearsal, not a product defect.

M6 must mutate the actual `topBearingUtilRatio > 1.0` entry in `transferBeamDesign.ts` production `failFlags` to `> 1.0 + 1e-6`. This is a dimensionless ratio, not `1e-6 MPa`, a toy comparator or a test-only helper. For C50 and a 900×900 mm² upper bearing area, `0.40 fcu = 20 MPa` and `Pd = r × 16200 kN`. Measure raw `r = 0.9999995`, `1.0000000`, `1.0000005`; require local `PASS`, `PASS`, `FAIL` before injection. Use ample trial tie/web/strut capacities to keep all other local fail flags false, and assert that isolation. A `1e-12` tolerance may check numerical reconstruction only; it must never enter verdict logic. The above-boundary mutant must wrongly return local PASS and fail `D4-M6-ABOVE-LOCAL`, while its RAW and ISOLATED assertions still pass.

## Incident and governance

Run the original D2 `slab-probe.ts` unchanged in the restored disposable copy. Require both original local false-greens and the two original contrasting controls (shallow C80 direction reversal; ordinary one-way bypass). Preserve the original four-case output and source hashes. Label this as `D2-SLAB-01` incident evidence only. It is neither a seventh mutant nor proof of product acceptance. Keep the existing engineering hold and historical incident tracking open.

Report original 20/20, additional 13/13, exact-reason detections / six planned faults, and D2 incident/control reproduction separately. Keep `humanSignoff=false` and `formalD4=false` for automated rehearsals. Require signed D3 tickets, named independent engineering checking and the parent-owned migration/unit/type/build gates before formal D4 approval; technical 6/6 never supplies those approvals. Do not perform browser E2E or D5 signoff from this harness.
