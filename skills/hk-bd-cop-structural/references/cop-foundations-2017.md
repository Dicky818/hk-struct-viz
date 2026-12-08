# Hong Kong BD Code of Practice for Foundations 2017 & Concrete CoP 2013 Cl. 6.7 (Pad Footings)

Verified directly against official Hong Kong Buildings Department (BD) PDFs (2026-12-08):

## 1. Code of Practice for Foundations 2017 (2024 Edition) + Amendments (September 2025)
- **Primary PDF**: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf
- **Sep 2025 Amendments (PNAP APP-18)**: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017_amendment202509.pdf
- **Clause 2.2** (Printed p. 9–19 / PDF p. 17–27): Allowable vertical bearing pressure (Table 2.1 presumed values, Cl. 2.2.4 bearing capacity equation `qa = (qu - qo)/F + qo`, `F >= 3`; Sep 2025 Amend. Item 1 increases `qu` cap for basement granular soil to 4500 kPa, standard cap 3000 kPa; Item 2 revises max effective overburden depth for basement granular soil).
- **Clause 2.3.1 & 2.3.2** (Printed p. 19–24 / PDF p. 27–32): Estimation of settlement and acceptable settlement/rotation (Sep 2025 Amend. Item 3 revises Cl. 2.3.1(4) Young's modulus correlation `Es = 1.0 N` MPa for shallow foundations, `1.5 N` for raft on weathered rock saprolites with `N > 30`).
- **Clause 2.5.4** (Printed p. 27–29 / PDF p. 35–37): Resistance to sliding, uplift, and overturning.
- **Clause 4.1** (Printed p. 47 / PDF p. 55): General requirements for shallow foundations.
- **Clause 4.2** (Printed p. 47–49 / PDF p. 55–57): Allowable bearing pressure and settlement (Cl. 4.2.1 rock; Cl. 4.2.2 soil + Fig. 4.1 flow chart + Cl. 4.2.2(2) plate load testing triggers; Sep 2025 Amend. Item 4 aligns Cl. 4.2.2(2)(c) with Cl. 2.3.1(4) `1.0 N` / `1.5 N`).
- **Clause 4.3** (Printed p. 49 / PDF p. 57): Structural requirements — RC design per *Code of Practice for Structural Use of Concrete*, stability per Cl. 2.5.4.
- **Clause 4.4.1** (Printed p. 49 / PDF p. 57): Pad footings — total and differential settlement must be estimated and checked per Cl. 2.3.1 & 2.3.2; superstructure designed for differential settlement actions where relevant.

## 2. Code of Practice for Structural Use of Concrete 2013 (2020 Edition) — Section 6.7 Foundations
- **Primary PDF**: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=111
- **Clause 6.7.1.1** (Printed p. 97 / PDF p. 111): Assumptions in design of rigid pad footings — uniform reaction under axial load; linear reaction distribution under eccentric load.
- **Clause 6.7.1.2** (Printed p. 97 / PDF p. 111): Critical section for isolated pad footing flexure at the face of the supported column/wall.
- **Clause 6.7.2.1** (Printed p. 97 / PDF p. 111): Design moment on a vertical section completely across a pad footing = moment due to all external design ultimate loads and reactions on one side of that section; **no moment redistribution**.
- **Clause 6.7.2.2** (Printed p. 97 / PDF p. 111): Distribution of reinforcement — where `lc > (3c/4 + 9d/4)`, 2/3 of required reinforcement shall be concentrated within `c/2 + 1.5d` from column centre-line; otherwise uniformly distributed over `lc`.
- **Clause 6.7.2.3** (Printed p. 97 / PDF p. 111): Design shear = algebraic sum of all design ultimate vertical loads acting on one side of (one-way) or outside the periphery of (punching) the critical section (see Cl. 6.1.3.5 & 6.1.3.6).
- **Clause 6.7.2.4** (Printed p. 97 / PDF p. 111):
  - `(a)` One-way shear along a vertical section across the full width of base at `1.0d` from column face (Cl. 6.1.3.5(a)–(b), Table 6.3, depth factor `(400/d)^0.25 >= 0.67` without shear links).
  - `(b)` Punching shear around loaded area (`u_0` face check Eq. 6.42 `v_max = min(0.8 sqrt(f_cu), 7.0 N/mm²)` and `1.5d` critical perimeter per Cl. 6.1.5.6 / 6.1.5.7; no shear reinforcement needed when `v < v_c`). Do NOT copy flat-slab moment-transfer magnification factors directly without footing-specific justification.
- **Table 9.1 & Note 2** (Printed p. 136 / PDF p. 150): Minimum tension reinforcement `0.13% * alpha_min` (Grade 500), `alpha_min = max(40 f_cu^(2/3) / f_y, 1.0)`.
