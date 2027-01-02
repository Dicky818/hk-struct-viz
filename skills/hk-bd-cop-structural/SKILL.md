---
name: hk-bd-cop-structural
description: Authoritative Hong Kong Buildings Department (BD) Codes of Practice, Design Manuals, and Guidelines (all 39 official publications across Structure, Site & Building Works, Planning & Construction, Miscellaneous, and Guidelines) plus CEDD GEO Geoguides (Geoguide 1–7) reference and calculation provenance standard. Use whenever designing, coding, verifying, or reviewing Hong Kong reinforced concrete, precast concrete, structural steel, structural glass, foundations/pile caps, retaining walls, dead/imposed loads, wind loads, demolition/site supervision, fire safety, barrier-free/universal accessibility, MBIS/MWIS, bamboo scaffolds, BIM statutory submissions, or generating traceable HK calculation sheets and TraceableResult metadata.
---

# HK BD Structural Codes, Design Manuals, Guidelines & CEDD Geoguides Reference

Enforce strict compliance with Hong Kong Buildings Department (BD) Codes of Practice, Design Manuals, and Guidelines ([official BD index](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html), verified 29 September 2026). Never substitute BS 8110, Eurocode 2, or ACI 318 constants when HK BD clauses differ (for example: HK Concrete CoP 2013 caps shear stress at `7.0 N/mm²` instead of BS 8110's `5.0 N/mm²`, scales `v_r = 0.4(f_cu/40)^(2/3)` for `f_cu > 40`, and applies three strength tiers up to C100).

## Active HK BD Code Baseline — Structure (2026)

1. **Concrete**: *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)* including Amendments of Feb 2022, Jun 2023, and Apr 2024. Load `references/cop-concrete-2013.md` before coding or auditing concrete calculations.
2. **Dead & Imposed Loads**: *Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)*. Load `references/cop-loads-wind.md` before coding load presets or reductions.
3. **Wind**: *Code of Practice on Wind Effects in Hong Kong 2019* including Dec 2023 Amendments, plus *Explanatory Notes to the Code of Practice on Wind Effects in Hong Kong 2019* (incl. Dec 2023 Amendments). Load `references/cop-loads-wind.md` before coding lateral wind forces.
4. **Foundations**: *Code of Practice for Foundations 2017 (2024 Edition)* including Sep 2025 Amendments (PNAP APP-18). Load `references/cop-foundations-2017.md` before coding or auditing pad footings, pile caps, shallow/deep foundations, bearing capacity, settlement, or ground investigation submission requirements.
5. **Precast Concrete**: *Code of Practice for Precast Concrete Construction 2016* including Amendments of Nov 2020 and **Jun 2026** (PNAP APP-174). Load `references/bd-codes-manuals-guidelines.md`.
6. **Structural Steel**: *Code of Practice for the Structural Use of Steel 2011 (2023 Edition)* including Amendments of **Apr 2026** (PNAP APP-168), plus *Explanatory Materials to Code of Practice for the Structural Use of Steel 2011*. Load `references/bd-codes-manuals-guidelines.md`.
7. **Structural Glass**: *Code of Practice for Structural Use of Glass 2018* including Amendments of Jul 2020 and Feb 2024. Load `references/bd-codes-manuals-guidelines.md`.

## Full BD Codes, Design Manuals & Guidelines Catalogue (All 39 Publications)

Load `references/bd-codes-manuals-guidelines.md` for the complete, verified catalogue of all **39** publications on the official BD *Codes, design manuals and guidelines* page (24 Codes of Practice & Design Manuals + 15 Guidelines), including:
- **Site and Building Works (3)**: *Demolition of Buildings 2004* (+ Sep 2016, Oct 2023), *Site Supervision 2009 (2024 Ed.)*, *Technical Memorandum for Supervision Plans 2009* (statutory under BO s. 39A).
- **Planning and Construction (9)**: *Fire Safety in Buildings 2011 (2024 Ed.)* (replacing 1996/2004 FRC/MoE/MoA codes), *Building Works for Lifts and Escalators 2011 (2020 Ed.)*, *OTTV 1995*, *Access for External Maintenance 2021 (2024 Ed.)*, *Design Manual - Barrier Free Access 2008 (2025 Ed.)*, *Design Manual on Universal Accessibility 2026*.
- **Miscellaneous (3)**: *MBIS & MWIS 2012 (2023 Ed.)*, *Oil Storage Installations 1992*, *Guide to Fire Safety Design for Caverns 1994*.
- **Guidelines (15)**: *Energy Efficiency of Residential Buildings 2014 (RTTV/NVTC)*, *General & Technical Guidelines on MWCS (2024 Ed. + Oct 2025 / Aug 2026)*, *Adaptive Re-use & A&A to Heritage Buildings 2012 (2021 Ed.)*, *Bamboo Scaffolds (Rev. Apr 2025)*, *Water Seepage in New Buildings*, *Drainage & Sanitary Fitments M&R*, *Advertising / Abandoned & Dangerous Signboards*, *Building Maintenance Guidebook*, *Greening in Buildings*, *BIM in GBP Submission 2019*, *BIM in Statutory Plan Submissions (other than GBP) 2023*, and BD Internal Guidelines on Defaulted Works Surcharge & UBW Prioritisation.

## CEDD GEO Geoguides Baseline (Geoguides 1–7)

Load `references/cedd-geoguides.md` whenever geotechnical evidence, site investigation, rock/soil descriptions, retaining walls, spread-foundation geotechnical checks, reinforced fill, soil nails, rock caverns, or slope/wall maintenance are involved. All seven Geoguides are issued by the **Geotechnical Engineering Office (GEO), Civil Engineering and Development Department (CEDD)** as **recommended standards of good practice** (non-mandatory; distinct from statutory/deemed-to-satisfy BD Codes):

- **Geoguide 1 (2020 Version)**: *Guide to Retaining Wall Design* — permanent on-land retaining walls, partial safety factors (Tables 6–7), earth/water pressures, and spread foundation design (Appendix A).
- **Geoguide 2 (2017 Version)**: *Guide to Site Investigation* — GI planning, foundation exploration depth (`>= 1.5B` for shallow foundations), plate load test limits (Ch. 29), and two-part factual/interpretative GI reports (Ch. 40).
- **Geoguide 3 (2017 Version)**: *Guide to Rock and Soil Descriptions* — rock strength (Table 2), decomposition grades I–VI (Table 4), rock mass weathering zones (Table 10), saprolites/residual soils (§3.5), and SPT `N` / `su` classification (Table 12).
- **Geoguide 4 (2nd Ed., 2018)**: *Guide to Cavern Engineering* — cavern siting/cover (`>= 0.5 × span` feasibility rule), rock mass classification (Q/RMR/RMi), stability `FS >= 1.5`, linings, and blast vibration criteria.
- **Geoguide 5 (4th Ed., 2023)**: *Guide to Slope Maintenance* — routine (1/2-yr) and RPE(G) engineer (5/10-yr) maintenance inspections, Class 1/2 condition ratings, and natural terrain mitigation maintenance.
- **Geoguide 6 (2022 Version)**: *Guide to Reinforced Fill Structure and Slope Design* — reinforced fill structures (`<= 20°`) and slopes (`> 20°`), partial factors `gamma_n`, `gamma_m`, `gamma_f` (Tables 3, 6–8), and Model Specification (Appendix A).
- **Geoguide 7 (2023 Version)**: *Guide to Soil Nail Design and Construction* — drill-and-grout soil nails, aggressivity/corrosion protection Classes 1–3, global FoS (Tables 5.4–5.8), and pullout/creep/NDT testing.

**Geotechnical provenance guardrail**: Never relabel a CEDD Geoguide as a BD Code clause, never conflate Geoguides with the separate *GEO Publication No. 1/2006 (Foundation Design and Construction)*, and never treat Geoguide 2/3 logging standards or Geoguide 1 typical soil parameter ranges as a default project allowable bearing pressure `qa`. Site-specific `qa` and `gross`/`net` basis must always come from project GI evidence and BD CoP Foundations 2017 assessment.

## Secondary RC Manual

For RC explanation, manual derivations or wall worked examples, also load `references/ha-rc-manual-2013.md`: *Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013*, September 2013, provided on the Hong Kong Housing Authority website. Treat it as a **non-authoritative secondary source**, not a BD Code or amendment. Resolve current design requirements against the primary baseline above; do not conflate it with the 2004 manual or the separate HKIE Explanatory Handbook. Do not redistribute the complete PDF.

## Mandatory Calculation Provenance Schema

Wrap every engineering step returned by a calculation engine in a `TraceableStep` object so the UI and exported BD calculation sheet display exact formula provenance:

```ts
export interface CopSourceRef {
  codeId: string;           // e.g. "BD_CoP_SUC_2013_2020Ed"
  codeTitle: string;        // Official BD title + edition/amendments
  section: string;          // e.g. "Section 6: Ultimate Limit States"
  clause: string;           // e.g. "Clause 6.1.2.4(c)"
  equationNo?: string;      // e.g. "Equation 6.10"
  tableOrFigure?: string;   // e.g. "Table 6.3 / Figure 6.1"
  pdfPage: number;          // Official BD PDF page number
  applicabilityGuard?: string;
}

export interface TraceableStep {
  stepId: string;
  title: string;
  symbol: string;
  value: number | string;
  unit: string;
  formulaLatex: string;
  substitutionLatex: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'INFO';
  copSource: CopSourceRef;
}
```

Count `pdfPage` from the first page of the cited official PDF, one-based, not from its printed page label. Keep `copSource` tied to the primary BD source (or explicit `CEDD_GEO_GG*` ID when citing a CEDD Geoguide good-practice method); record manual examples/derived methods separately as secondary citations with their own title, date, section, printed/PDF pages, URL and applicability assumptions. Never invent a BD clause for a Geoguide or manual-only method, and never label the manual's modified-ACI wall shear equations as BD requirements.

## Non-Negotiable HK Concrete Code Guardrails

Always enforce and surface UI warnings/errors for these HK-specific rules:

- **Three concrete strength tiers (Cl. 6.1.2.4(b)-(c))**:
  - `f_cu <= 45`: `x <= 0.5d`, `K' = 0.156` (redistribution <= 10%), `x = (d - z)/0.45`
  - `45 < f_cu <= 70`: `x <= 0.4d`, `K' = 0.120`, `x = (d - z)/0.40`
  - `70 < f_cu <= 100`: `x <= 0.33d`, `K' = 0.094`, `x = (d - z)/0.36`, **NO moment redistribution permitted**
- **Lever arm cap**: `z <= 0.95d` (Cl. 6.1.2.4(a)(v)).
- **Compression steel yielding check (for `f_y = 500`)**: If `d'/x > 1 - 2.175e-3 / eps_cu` (`0.38` for `f_cu <= 60`), compression steel stress is below `0.87 f_y` and must be reduced via Figure 3.9.
- **Beam small axial thrust threshold**: Ignore axial force in pure flexural beam check only if `N <= 0.1 f_cu A_c` (Cl. 6.1.2.4(a)).
- **Shear stress ceiling**: `v = V / (b_v d) <= min(0.8 * sqrt(f_cu), 7.0 N/mm²)` (Cl. 6.1.2.5(a), Eq. 6.19).
- **Minimum shear links resistance `v_r`**: `0.4 N/mm²` for `f_cu <= 40`; `0.4 * (min(f_cu, 80) / 40)^(2/3)` for `f_cu > 40` (Table 6.2 Note 2).
- **Concrete design shear stress `v_c`**: For `f_cu > 25 N/mm²`, Table 6.3 Note 3 permits `(min(f_cu,80) / 25)^(1/3)`. Note 2: the depth factor floor is `0.67` without shear reinforcement, `1.0` with qualifying minimum links per Table 6.2 Note 2. Do not confuse this with the 40 MPa threshold for `v_r`. [Printed p.49 / PDF p.63](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63).
- **Minimum reinforcement factor `alpha_min`**: `alpha_min = max(40 * f_cu^(2/3) / f_y, 1.0)` (Table 9.1 Note 2).
- **2023 & 2024 Amendments**: Flag strut-and-tie applicability per Cl. 6.9 (Apr 2024 Amend.), alternative beam ductility links per Cl. 9.9.1.3(b) Fig. 9.6a (Jun 2023 Amend.), and column transverse details per Fig. 9.5(g)-(i) (Apr 2024 Amend.).

## Bundled References

- `references/bd-codes-manuals-guidelines.md`: Complete verified catalogue of all 39 official Hong Kong BD Codes of Practice, Design Manuals, and Guidelines from [bd.gov.hk](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html) (verified 29 Sep 2026) — covering Structure (incl. Precast Concrete 2016 + Jun 2026, Steel 2011 (2023 Ed.) + Apr 2026, Glass 2018 + Feb 2024, Explanatory Materials/Notes), Site & Building Works, Planning & Construction, Miscellaneous, and all 15 Guidelines.
- `references/cop-concrete-2013.md`: Verified clause numbers, equations, and lookup tables for ULS, SLS, Beams, Slabs, Columns, Walls, Torsion, Staircases, and Detailing.
- `references/cop-foundations-2017.md`: Verified clauses and page mappings for BD *Code of Practice for Foundations 2017 (2024 Ed.)* + Sep 2025 Amendments, Concrete CoP Section 6.7 (Pad Footings & Pile Caps), and GEO Publication No. 1/2006 cross-reference.
- `references/cop-loads-wind.md`: Verified clauses and tables for CoP Dead & Imposed Loads 2011 (2021 Ed.) and CoP on Wind Effects in Hong Kong 2019 (+ Dec 2023 Amend.).
- `references/cedd-geoguides.md`: Verified official editions, PDF URLs, printed-to-PDF page offsets, partial/global safety factors, classifications, and applicability guardrails for all seven CEDD GEO Geoguides (Geoguide 1 to Geoguide 7).
- `references/ha-rc-manual-2013.md`: Secondary September 2013 RC design/detailing manual identity, official URLs, wall examples and appendix page mapping, model assumptions, version distinctions and limitations. Load for worked-example checks or explanation, not as a replacement for primary BD clauses.
