# Hong Kong BD Code of Practice for Foundations 2017 & Concrete CoP 2013 Cl. 6.7 (Pad Footings)

Verified directly against official Hong Kong Buildings Department (BD) PDFs (2026-12-08):

## 1. Code of Practice for Foundations 2017 (2024 Edition) + Amendments (September 2025)
- **Primary PDF**: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf
- **Sep 2025 Amendments (PNAP APP-18)**: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017_amendment202509.pdf
- **Clause 1.1 & 1.2** (Printed pp. 1–3 / PDF pp. 9–11; printed + 8 = PDF): Local deemed-to-satisfy code under Building (Construction) Regulations. Cl. 1.2 defines allowable bearing pressure as a site- and structure-specific value considering ultimate bearing capacity, expected settlement, and structural tolerance — never a generic fallback when GI data are missing. Dry condition requires highest anticipated groundwater level at least `max(1 m, footing width)` below base.
- **Clause 2.2** (Printed p. 9–19 / PDF p. 17–27): Allowable vertical bearing pressure (Table 2.1 presumed values, Cl. 2.2.4 bearing capacity equation `qa = (qu - qo)/F + qo`, `F >= 3`; Sep 2025 Amend. Item 1 increases `qu` cap for basement granular soil to 4500 kPa, standard cap 3000 kPa; Item 2 revises max effective overburden depth for basement granular soil).
  - **Cl. 2.2.2(1)–(2) & (5)** (Printed pp. 9–10, 12–13 / PDF pp. 17–18, 20–21): Presumed values in Table 2.1 (soils on printed p. 12 / PDF p. 20) still require Chapter 3 ground investigation and settlement suitability checks; the simplified `100 / 50 kPa` granular-soil rule in Cl. 2.2.2(5) applies strictly to **minor or temporary structures** on horizontal ground and must never be used as a general missing-field default.
- **Clause 2.3.1 & 2.3.2** (Printed p. 19–24 / PDF p. 27–32): Estimation of settlement and acceptable settlement/rotation (Sep 2025 Amend. Item 3 revises Cl. 2.3.1(4) Young's modulus correlation `Es = 1.0 N` MPa for shallow foundations, `1.5 N` for raft on weathered rock saprolites with `N > 30`).
- **Clause 2.5.4** (Printed p. 27–29 / PDF p. 35–37): Resistance to sliding, uplift, and overturning.
- **Clause 2.7 & Chapter 3 (Cl. 3.4)** (Printed pp. 32–33, 44–45 / PDF pp. 40–41, 52–53): Plans must specify allowable bearing capacity and site verification method (Cl. 2.7(1)(f)); submissions require GI/testing reports, design calculations, and adjacent impact assessment (Cl. 2.7(2)); GI must cover the full stressed zone and groundwater conditions (Cl. 3.4.3–3.4.7). Cross-reference **CEDD Geoguide 2 & Geoguide 3** (`references/cedd-geoguides.md`) for HK site investigation and rock/soil logging practice.
- **Clause 4.1** (Printed p. 47 / PDF p. 55): General requirements for shallow foundations.
- **Clause 4.2** (Printed p. 47–49 / PDF p. 55–57): Allowable bearing pressure and settlement (Cl. 4.2.1 rock; Cl. 4.2.2 soil + Fig. 4.1 flow chart + Cl. 4.2.2(2) plate load testing triggers; Sep 2025 Amend. Item 4 aligns Cl. 4.2.2(2)(c) with Cl. 2.3.1(4) `1.0 N` / `1.5 N`).
- **Clause 4.3** (Printed p. 49 / PDF p. 57): Structural requirements — RC design per *Code of Practice for Structural Use of Concrete*, stability per Cl. 2.5.4.
- **Clause 4.4.1** (Printed p. 49 / PDF p. 57): Pad footings — total and differential settlement must be estimated and checked per Cl. 2.3.1 & 2.3.2; superstructure designed for differential settlement actions where relevant.
- **Clause 8.2** (Printed pp. 94–96 / PDF pp. 102–104): Plate load testing details and limitations (see also Geoguide 2 §29.1).

## 1A. Related CEDD Technical Reference (Non-Statutory, Separate from Geoguides)
- **GEO Publication No. 1/2006 — *Foundation Design and Construction***: [CEDD Page](https://www.cedd.gov.hk/eng/publications/geo/geo-gco/geo-p106/index.html) | [PDF](https://www.cedd.gov.hk/filemanager/eng/content_148/ep1_2006.pdf) (separate GEO Publication series, not a Geoguide; §1.1 printed/PDF p. 23 uses the older BD 2004 Foundation Code as context). Useful secondary technical reference for geological models and representative parameters (§2.8–2.9, pp. 38–39), settlement control of granular shallow foundations (§3.1, p. 41), empirical vs rational bearing design (§3.2.1–3.2.4, pp. 42–48); do not treat its worked-case pressures or empirical correlations as universal defaults or as superseding BD Foundations 2017 (2024 Ed.).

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

## 3. Pile Caps — Concrete CoP 2013 Cl. 6.7.3 & Foundations CoP 2017 Chapter 5
- **CoP Concrete 2013 Cl. 6.7.3.1–6.7.3.2** (Printed p. 98 / PDF p. 112): Pile caps may be designed by bending theory or **truss analogy** (2-pile `T = F L / (4d)`, 3-pile `T = F L / (9d)`, 4-pile `T = F L / (8d)` per chord / `2T` across full width). Where pile spacing `L > 3φ`, only tension steel within `1.5φ` of pile centrelines acts as the truss tie. Tension bars require full tension anchorage (`Cl. 8.4.4 / Table 8.4`) beyond pile centrelines (bend up cap end faces when straight overhang < `L_anc`).
- **CoP Concrete 2013 Cl. 6.7.3.3 & Fig. 6.19** (Printed pp. 98–99 / PDF pp. 112–113):
  - `(a)` Maximum shear at column perimeter `u_0 = 2(c_x + c_y)`: `v_max = F_u / (u_0 d) <= min(0.8 sqrt(f_cu), 7.0 N/mm²)`.
  - `(b)` Critical shear section located **`0.2φ` inside the pile face** (`a_v = (L - c - φ)/2 + 0.2φ` for 2/4-pile caps). Short-shear-span enhancement applies (`2.0d / a_v` for 2-pile beam-type cap; `1.5d / a_v` for 3+ pile caps), capped at `v_max`. Where `L > 3φ`, enhancement applies ONLY to strips of width `3φ` centred on each pile; remaining width uses unenhanced `v_c` (Table 6.3, `(400/d)^0.25 >= 0.67` without links, `f_cu` cap `80 MPa`).
  - `(c)` **1.5d Punching shear** around column perimeter `u_1 = 2(c_x + c_y) + 12d` is required ONLY when pile spacing `L > 3φ` (exempt when `L <= 3φ`).
- **CoP Foundations 2017 Chapter 5**: Allowable pile working load `P_allow` (SLS) and GI/pile-test provenance must be supplied explicitly (never silently defaulted). Compression-only simple truss models must Fail-Closed `BLOCKED` if any pile goes into tension (`P_min < 0`) or if a 2-pile cap receives out-of-plane moment `My` without ground tie beams. Pile shaft/end-bearing capacity, group settlement, and lateral p–y resistance are explicitly `NOT ASSESSED` in simple rigid-cap RC checks.

