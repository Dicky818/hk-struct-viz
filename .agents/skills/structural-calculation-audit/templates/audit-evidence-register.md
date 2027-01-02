# Post-Update Calculation & Decision-Logic Audit Record — `vX.Y.Z`

## 1. Release & Governance Metadata
- **Release Tag / Git SHA**: `vX.Y.Z` (`<commit-sha>`)
- **Deployed URL**: `https://dicky818.github.io/hk-struct-viz/`
- **Declared HK BD CoP Basis**: Concrete 2013 (2020 Ed. + 2022–2024 Amend.) · DIL 2011 (2021 Ed.) · Wind 2019 (+ Dec 2023) · Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18) · CS2:2012
- **Engineering Lead / Independent Checker / Developer / QA Lead / Release Owner**: `<names>`
- **Hold Required?**: `No` / `Yes (scope: ...)`

## 2. Automated Verification & Mutation Results
- `scripts/run_calculation_audit.ts`: `<PASS> / <TOTAL>` (`OPEN DISCREPANCY: <N>`)
- `scripts/run_mutation_check.py`: `<DETECTED> / 4` (must be `4 / 4`)
- `scripts/verify_worked_examples.py`: `<PASS> / <TOTAL>`
- `npm run test`: `<PASS> / <TOTAL>`
- Level-3 Browser E2E (Screen vs Print, Valid→Invalid Fail-Closed, Mobile 390px): `PASS / FAIL`

## 3. Open / Closed Discrepancy Register
| ID | File & Line | Trigger | Affected Versions (Earliest Plausible / Proven / Unknown) | Status | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DISC-XX` | | | | `open` / `fixed & verified` | |

## 4. Historical Impact Dispositions (If Any Credible Defect Found)
- **Excluded by evidence**: `<count>`
- **Affected, no change to engineering decision**: `<count>`
- **Affected, action required**: `<count>`
- **Unresolved** (owner + due date required): `<count>`
- **Uncontactable teams/projects**: `<count>`

## 5. Progress Denominators & Dual Sign-Off
- Critical rules verified / inventoried: `<X> / <Y>`
- Decision outcomes tested / identified: `<X> / <Y>`
- Deliberately introduced faults detected / tried: `<X> / 4`
- Historical cases disposed / known candidates: `<X> / <Y>`
- **Release Return-to-Use Sign-Off** (Independent Checker + Release Owner): `<Pending / Approved>`
- **Historical Incident Closure Sign-Off** (Engineering Lead, separate decision): `<N/A / Open / Closed>`
