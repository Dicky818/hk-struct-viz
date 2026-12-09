---
name: structural-calculation-audit
description: Independent calculation and decision-logic audit protocol for HKStructViz and Hong Kong BD CoP structural WebApps. Use after solver, load-combination, verdict-threshold, saved-file schema, or print-sheet changes, and for reproducible Phase-1 D4 technical rehearsals (Pilot A/B/C, preserved original 20 assertions, isolated six-fault mutation testing, raw threshold discipline, incident replay, and separate human release and incident-closure gates).
---

# Structural Calculation & Decision-Logic Audit

Run this audit protocol on a **fixed release build** whenever structural solvers, load assembly, governing-case selectors, PASS/FAIL thresholds, saved-file schemas, or A4 calculation sheets are modified.

Agreement between two releases proves nothing if both inherited the same error. Every check must confirm two independent facts:
1. An independent engineer can reproduce the intended numerical result from first principles.
2. The WebApp reaches that verdict through the **correct code branch and decision logic** (not a plausible number from the wrong branch or a shifted threshold).

## Bundled Resources

- `scripts/run_calculation_audit.ts`: Executable TypeScript audit suite covering Pilot Tests A/B/C, strict PASS/FAIL boundary checks (`0.9999` vs `1.0001`), disabled-case and shear-vs-flexure governing-case edge cases, and missing-field JSON migration checks.
- `scripts/run_mutation_check.py`: Disposable-sandbox mutation harness ("Test the Tests") injecting four canonical faults (`M1`–`M4`) into a `/tmp` copy without modifying the repository.
- `scripts/run_d4_rehearsal.py` and `scripts/run_d4_assertions.ts`: New Phase-1 D4 one-command isolated harness and 13 additional production-rule assertions. Preserve the two original scripts and D1 frozen hashes. Read `references/d4-rehearsal.md` before running; require exact candidate SHA, original 20/20, full input/diff/hash/exit evidence, six declared faults and restored green baselines. Treat output as technical rehearsal only.
- `references/v0.11.0-audit-baseline.md`: Complete baseline audit record for `HKStructViz v0.11.0` (`28debde`), including the dual-direction rule inventory, exact Pilot A/B/C traces, 4/4 mutation proofs, and open discrepancies (`DISC-01`–`DISC-05`).
- `templates/audit-evidence-register.md`: Reusable per-release evidence pack template (rule inventory, defect register, historical impact dispositions, and progress denominators).
- `references/benchmark-cases.json` and `scripts/verify_benchmarks.py`: frozen v0.16.0 legacy fixtures and writer (four beam-flexure and three beam-shear cases). Use these to reproduce the old data, **not as evidence that a solver or a design complies**. The writer replaces its sibling `references/benchmark-cases.json`; run only in a temporary copy. In an HKStructViz Phase-1 checkout, run `python3 docs/audits/phase-1-d2/replay-migration.py` from the repository root for a non-destructive old/new comparison.
- **D1-SHEAR-01 hold:** Do not use legacy `vc_MPa` from `SH-02-C60-VR-SCALING` or `SH-03-C80-VMAX-7MPA` as engineering acceptance values. The generator caps concrete strength at 40 for this term. Preserve historical bytes; review Table 6.3 Notes 2–3, reinforcement assumptions and the independent calculation. Passing a file comparison never clears this hold. A corrected engineering dataset must be a separately reviewed change, not an edit to the historical fixture.

## Mandatory 7-Step Post-Update Audit Workflow

Execute in strict order on every calculation-impacting release:

### Step 1 — Freeze Fixed Build & Governance Roles
Record before running any test:
- Release tag, exact Git SHA, deployed URL, and declared HK BD CoP edition + amendment list (attach both printed and PDF page numbers).
- Named roles: Engineering Lead, Independent Checker (must not be sole author of the modified calculation), Developer, QA Lead, and Release Owner.
- **Immediate hold rule**: If a credible false `PASS` or understated demand is discovered, freeze reliance on the affected calculation path immediately. Releasing a corrected build never clears an earlier issued calculation sheet.

### Step 2 — Dual-Direction Rule & Decision Inventory
Build or update the rule register from **both directions** (one entry per rule/decision, not per screen):
1. **Report-backwards**: Start from every user-facing `PASS`/`WARN`/`FAIL`/`BLOCKED`/`NOT_ASSESSED` badge, governing case ID, required reinforcement, and print-sheet value; trace back to inputs.
2. **Code-forwards**: Start from mandatory HK BD CoP clauses; trace forward to implementation.

Classify every entry strictly as `verified`, `discrepancy open` (an absent mandatory check is a discrepancy, never a scope exclusion), `unverified`, or `outside supported scope` (with an explicit technical reason).

### Step 3 — Run Independent Pilot Tests A, B, and C
Freeze independent first-principles expectations and tolerances **before** running the solver:

```bash
AUDIT_REPO_ROOT="/home/ubuntu/hk-struct-viz" \
  npx -y tsx "/home/ubuntu/skills/structural-calculation-audit/scripts/run_calculation_audit.ts"
```

Verify all three canonical pilot tracks:
- **Test A (Beam Self-Weight Exactly Once)**: Pin-and-roller 6.0 m span, unfactored static UDL (`γG = 1.0, γQ = 0.0`), target `10.0 kN/m` → `R_L = R_R = 30.0000 kN` (`±0.0001 kN`), `M_mid = +45.0000 kN·m` (`±0.0001 kN·m`). Compare `A1` (`SW=OFF, extra=10`) vs `A2` (`SW=ON, extra=7, exact SW=3`) and toggle `A1 → A2 → A1`. Inspect component loads (`SW`, `extra`, `total`) — equilibrium alone passes even when `w = 7` or `13 kN/m`.
- **Test B (Column Braced Strict `< 15` Both Axes, Cl. 6.2.1.1(b))**: Test `(14.99, 14.99) → SHORT`, `(15.00, 14.99) → SLENDER X`, `(14.99, 15.00) → SLENDER Y`, `(14.99, 15.01) → SLENDER Y`, plus missing/invalid `clearHeightM` or `endCond` → blocked (no `PASS`). Assert that slender branches actually execute `M_add > 0` rather than only changing a label.
- **Test C (Governing Load Case Survives Into Report, Cl. 5.1.3.3)**: Three coexistent cases at the same section — `LC-A` max axial, `LC-B` max moment, `LC-C` combined governing. Verify `LC-C` governs across permutations `[A,B,C]`, `[C,B,A]`, `[B,A,C]` with exact forces and signs; disabling `LC-C` switches to the verified winner among `A`/`B`; verify deterministic tie rule, all-disabled safeguard, and shear-fail vs flexure-DCR governing identification.

### Step 4 — Verify Threshold Discipline, Migration & 3-Level E2E Parity
1. **Strict PASS/FAIL Boundary Rule**: Numerical comparison tolerances (`±0.0001`, `< 0.5%`) must **never** shift a PASS/FAIL decision threshold. When a rule is `ratio ≤ 1.0`, raw `0.9999` and `1.0001` must yield different verdicts even if both display as `1.00`. Audit `columnSolver.ts`, `slabSolver.ts`, `beamSolver.ts`, and `padFootingSolver.ts` for tolerance padding such as `> 1.0001` or `> 1.001`.
2. **Legacy Saved-File Migration**: Feed omitted/null critical fields (e.g., `soilBearingKPa: null`, missing `extraPoint_kN`, missing `endCondTopY`) and confirm explicit validation error or `BLOCKED` state — never silent `0` defaults or `NaN` leakage into `PASS`.
3. **Level-3 Browser E2E Check**: On the deployed/preview build, verify `edit → recalculate → save → reopen → print` parity, confirm valid `PASS` followed by invalid input clears stale outputs (e.g., `WL1 → WL4`, `PF1 → PF4`, `Project S1 edit → Stale`), and verify zero runtime errors across desktop and 390 px mobile viewports.

### Step 5 — Mutation Testing ("Test the Tests")
Run the disposable-sandbox mutation check to prove the audit suite actually catches real defects:

For Phase-1 D4, use the new isolated entry below instead of changing the frozen four-fault runner. Read `references/d4-rehearsal.md` for exact assertion IDs, the composite two-gate M5 fault and actual production ratio-rule M6. Keep unsigned D3 fixtures labelled technical only; automated 6/6 grants neither human signoff nor formal D4 approval.

```bash
python3 skills/structural-calculation-audit/scripts/run_d4_rehearsal.py \
  --repo "$PWD" --candidate-sha "$CANDIDATE_SHA" --require-clean \
  --tsx "$TSX_BIN" --out "$NEW_EVIDENCE_DIRECTORY"
```

For the historical canonical four-fault audit, retain the existing command unchanged:

```bash
python3 "/home/ubuntu/skills/structural-calculation-audit/scripts/run_mutation_check.py" \
  --repo "/home/ubuntu/hk-struct-viz"
```

Require **4/4 mutants detected for the exact expected assertion**:
- `M1`: Omit beam self-weight (`gkTotal = 0 + gkExtra`) → fails `PILOT-A (A2)` with `21 kN / 31.5 kN·m`.
- `M2`: Change column `< 15` to `<= 15` (`> slenderLimit`) → fails `PILOT-B ((15.00, 14.99))`.
- `M3`: Change column either-axis (`||`) to both-axes (`&&`) → fails `PILOT-B ((15.00, 14.99))`.
- `M4`: Make column governing selector take last case (`pool[pool.length - 1]`) → fails `PILOT-C` order-invariance.

If any mutant survives, strengthen the test suite before accepting any release fix.

### Step 6 — Separate Release Approval From Historical Incident Closure
When a discrepancy is found in a released build:
- Trace shared code **and** shared assumptions across all 6 elements + Project, tags, saved schemas, examples, and PDF manuals. Mark untested older releases `unknown` (never assume safe by age).
- Classify each historical project case into exactly one of four dispositions: `excluded by evidence`, `affected, no change to engineering decision`, `affected, action required`, or `unresolved` (with owner, next action, and due date).
- Keep **Release Return-to-Use Approval** and **Historical Incident Closure** as two independent sign-offs. Roll back only to a build independently proven unaffected; otherwise disable the affected path.

### Step 7 — Report Progress With Explicit Denominators
Always report audit completion using explicit denominators (additions to inventory must remain visible):
- Critical rules independently verified / critical rules inventoried
- Decision outcomes tested / identified outcomes
- Deliberately introduced faults detected / faults tried (canonical `4/4`; Phase-1 D4 requires six exact-reason detections plus unchanged original 20/20 and additional 13/13, all restored green)
- Historical cases disposed / known candidates (with `unresolved` and `uncontactable` shown separately)

Consult `references/v0.11.0-audit-baseline.md` before auditing any build after `v0.11.0` to check whether open discrepancies `DISC-01` through `DISC-05` have been resolved and whether any expected engineering value changed (never update a reference value merely to make a failing test pass without independent derivation and sign-off).
