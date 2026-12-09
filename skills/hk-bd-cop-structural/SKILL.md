---
name: hk-bd-cop-structural
description: Authoritative Hong Kong Buildings Department (BD) structural engineering code reference and calculation provenance standard. Use whenever designing, coding, verifying, or reviewing Hong Kong reinforced concrete structures (Beam, Column, Slab, Wall, Staircase), dead/imposed loads, wind loads, or generating BD-compliant calculation sheets and TraceableResult metadata.
---

# HK BD Structural Code of Practice Reference

Enforce strict compliance with Hong Kong Buildings Department (BD) Codes of Practice. Never substitute BS 8110, Eurocode 2, or ACI 318 constants when HK BD clauses differ (for example: HK Concrete CoP 2013 caps shear stress at `7.0 N/mm²` instead of BS 8110's `5.0 N/mm²`, scales `v_r = 0.4(f_cu/40)^(2/3)` for `f_cu > 40`, and applies three strength tiers up to C100).

## Active HK BD Code Baseline (2026)

1. **Concrete**: *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)* including Amendments of Feb 2022, Jun 2023, and Apr 2024. Load `references/cop-concrete-2013.md` before coding or auditing concrete calculations.
2. **Dead & Imposed Loads**: *Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)*. Load `references/cop-loads-wind.md` before coding load presets or reductions.
3. **Wind**: *Code of Practice on Wind Effects in Hong Kong 2019* including Dec 2023 Amendments. Load `references/cop-loads-wind.md` before coding lateral wind forces.
4. **Foundations**: *Code of Practice for Foundations 2017 (2024 Edition)* including September 2025 Amendments (Appendix A to PNAP APP-18). Use the [official BD PDF](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf#page=57) and the **Structure** entry in the [BD code index](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html). Load `references/cop-foundations-2017.md` for foundations, then `references/d2-transfer-locators.md` for verified title/edition, Cl.4.3–4.4.1 (printed p.49 / PDF p.57), amendment scope and prior-summary qualifications. This is the cited edition, not an unqualified claim about future/latest editions.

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

Count `pdfPage` from the first page of the cited official PDF, one-based, not from its printed page label. Keep `copSource` tied to the primary BD source; record manual examples/derived methods separately as secondary citations with their own title, date, section, printed/PDF pages, URL and applicability assumptions. Never invent a BD clause for a manual-only method or label the manual's modified-ACI wall shear equations as BD requirements.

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

- `references/cop-concrete-2013.md`: Verified clause numbers, equations, and lookup tables for ULS, SLS, Beams, Slabs, Columns, Walls, Torsion, Staircases, and Detailing.
- `references/cop-loads-wind.md`: Verified clauses and tables for CoP Dead & Imposed Loads 2011 (2021 Ed.) and CoP on Wind Effects in Hong Kong 2019 (+ Dec 2023 Amend.).
- `references/ha-rc-manual-2013.md`: Secondary September 2013 RC design/detailing manual identity, official URLs, wall examples and appendix page mapping, model assumptions, version distinctions and limitations. Load for worked-example checks or explanation, not as a replacement for primary BD clauses.
- `references/cop-foundations-2017.md`: Existing foundations and pad-footing reference for the cited 2024 Edition plus September 2025 Amendments; read the D2 lookup alongside it for literal applicability qualifiers.
- `references/d2-transfer-locators.md`: Bilingual D2 primary-source lookup. Load before transfer-region/strut-and-tie or punching provenance work: Cl.6.9 in the separate April 2024 schedule, Eqns 6.40/6.41 moment-transfer assumptions, Fig.6.14/6.15 opening/free-edge geometry, exact printed/PDF anchors, official Fig.6.12 cross-reference discrepancies, and foundations identity/scope. Source verification only; no app implementation or compliance verification is implied.
