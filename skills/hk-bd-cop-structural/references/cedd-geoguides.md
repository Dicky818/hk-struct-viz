# Hong Kong CEDD GEO Geoguides (Geoguide 1 to Geoguide 7) Reference

Verified directly against official Civil Engineering and Development Department (CEDD), Geotechnical Engineering Office (GEO) web pages and PDFs on 2026-12-09. Official Geoguides index: [CEDD Geoguides](https://www.cedd.gov.hk/eng/publications/geo/geoguides/index.html).

## 1. Source Hierarchy & Engineering Guardrails

- **Document status**: All seven Geoguides are published by the **Geotechnical Engineering Office (GEO), Civil Engineering and Development Department (CEDD)** as **recommended standards of good engineering practice** in Hong Kong. Their forewords explicitly state that recommendations are **not mandatory** and do not replace statutory requirements.
- **Boundary against BD Codes**: For private building works under the Buildings Ordinance, statutory deemed-to-satisfy compliance remains governed by Buildings Department (BD) Codes of Practice — in particular *Code of Practice for Foundations 2017 (2024 Edition)* + Sep 2025 Amendments, *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)* + 2022–2024 Amendments, and current PNAPs. Use Geoguides for geotechnical good practice, ground investigation, rock/soil description, retaining walls, reinforced fill, soil nails, caverns, and slope maintenance, while linking structural member checks to the active BD structural code.
- **Do not conflate with separate GEO Publications**: *Foundation Design and Construction* is **GEO Publication No. 1/2006** (`https://www.cedd.gov.hk/filemanager/eng/content_148/ep1_2006.pdf`), a separate technical reference series (not a Geoguide; its §1.1 still references the 2004 BD Foundation Code).
- **No fabricated site defaults**: Geoguides never supply a universal default allowable bearing pressure `qa` for a project footing. Citing Geoguide 2 or Geoguide 3 identifies the site investigation / logging standard, while typical parameter tables (such as Geoguide 1 Table 8) are general guidance only and cannot replace site-specific GI reports or BD CoP Foundations 2017 assessment.
- **Provenance convention**: Count `pdfPage` one-based from page 1 of the official PDF (verify the per-document printed-to-PDF offset below). Use `codeId` identifiers `CEDD_GEO_GG1_2020` through `CEDD_GEO_GG7_2023`, and keep them distinct from `BD_CoP_*` statutory/deemed-to-satisfy citations. Do not redistribute full third-party PDFs.

## 2. Master Summary of All Seven Geoguides

| No. | Official Title & Active Version | Issue Date | Official PDF (Total Pages / Printed-to-PDF Offset) | Primary Engineering Scope |
|---|---|---|---|---|
| **Geoguide 1** | *Guide to Retaining Wall Design* (2020 Version) | 1 Jun 2020 | [eg1_20200601.pdf](https://www.cedd.gov.hk/filemanager/eng/content_106/eg1_20200601.pdf) (248 pp / `+1`) | Permanent on-land retaining walls (mass concrete, crib, gabion, RC, cantilevered pile/caisson); partial safety factor limit state design; earth/water pressures; spread foundation design (Appendix A). |
| **Geoguide 2** | *Guide to Site Investigation* (2017 Version) | 18 Dec 2017 | [eg2_20171218.pdf](https://www.cedd.gov.hk/filemanager/eng/content_108/eg2_20171218.pdf) (352 pp / `+1`) | Site & ground investigation planning, exploration depths, field/lab testing, bearing tests, factual descriptive reports and engineering interpretation (BS 5930 Sections 1–7 adapted for HK; pair with Geoguide 3). |
| **Geoguide 3** | *Guide to Rock and Soil Descriptions* (2017 Version) | 29 Aug 2017 | [eg3_20170829.pdf](https://www.cedd.gov.hk/filemanager/eng/content_110/eg3_20170829.pdf) (176 pp / `+1`) | Engineering description of Hong Kong rocks, decomposition grades I–VI, rock mass weathering zones, saprolites/residual soils, and soil compactness/consistency (BS 5930 Section 8 adapted for HK; pair with Geoguide 2). |
| **Geoguide 4** | *Guide to Cavern Engineering*, Second Edition (2018) | Jan 2018 | [eg4_20180102.pdf](https://www.cedd.gov.hk/filemanager/eng/content_112/eg4_20180102.pdf) (265 pp / `+1`) | Planning, geological/hydrogeological modelling, site investigation, rock mass classification, cavern design, support/lining, and drill-and-blast construction (also largely applicable to rock tunnelling). |
| **Geoguide 5** | *Guide to Slope Maintenance*, Fourth Edition (2023) | Nov 2023 | [eg5_2023.11.pdf](https://www.cedd.gov.hk/filemanager/eng/content_113/eg5_2023.11.pdf) (134 pp / `+2`; [Chinese page](https://www.cedd.gov.hk/tc/publications/geo/geoguides/geo-g5/index.html)) | Routine & engineer maintenance inspections, defect/maintenance classification, preventive works, and maintenance of man-made slopes, retaining walls, and natural terrain hazard mitigation measures. |
| **Geoguide 6** | *Guide to Reinforced Fill Structure and Slope Design* (2022 Version) | 27 Oct 2022 | [eg6_2022.10.27.pdf](https://www.cedd.gov.hk/filemanager/eng/content_115/eg6_2022.10.27.pdf) (221 pp / `+1`) | Permanent reinforced fill structures (face `<= 20°` from vertical) and slopes (`> 20°`), partial consequence/material/load factors, external/internal/compound stability, facing tolerances, and Model Specification (Appendix A). |
| **Geoguide 7** | *Guide to Soil Nail Design and Construction* (2023 Version) | 21 Nov 2023 | [eg7_2023.11.21.pdf](https://www.cedd.gov.hk/filemanager/eng/content_117/eg7_2023.11.21.pdf) (93 pp / `+1`) | Drill-and-grout high-yield deformed steel bar soil-nailed slopes, retaining walls, and excavations; soil aggressivity & corrosion protection classes; global FoS for external/internal checks; pullout/creep/NDT testing. |

---

## 3. Detailed Technical Reference by Geoguide

### Geoguide 1 — *Guide to Retaining Wall Design* (2020 Version)
- **Code ID**: `CEDD_GEO_GG1_2020` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope & Exclusions (§1.1, printed p. 12 / PDF p. 13)**: Covers new permanent earth retaining walls on land (gravity: mass concrete, crib, gabion; RC walls; cantilevered bored pile / caisson walls). Excludes maritime structures, assessment of existing walls, and temporary deep-excavation strutted/anchored walls (see GCO Pub. 1/90).
- **Partial Safety Factor Method (§4.3.4, printed pp. 30–32 / PDF pp. 31–33)**:
  - `Ff = F * gamma_f` (Eq. 4.1), `Xf = X / gamma_m` (Eq. 4.2); apply `gamma_m` to selected `c'` and `tan(phi')` (Eqs. 4.3–4.4) before deriving active/passive earth pressures and skin/wall friction; base friction `tan(delta_bf) = tan(delta_b) / gamma_m`.
  - For SLS checks, set all `gamma_f = gamma_m = 1.0` (except favourable surcharge `gamma_f = 0`).
  - **Table 6 (printed p. 138 / PDF p. 139) — Minimum Partial Load Factors `gamma_f` (ULS)**: wall dead load `1.0`; soil/rock/water dead load `1.0`; surcharge `1.5` (`0` when favourable); seismic load `1.0`; water pressure `1.0`.
  - **Table 7 (printed p. 138 / PDF p. 139) — Minimum Partial Material Factors `gamma_m` (ULS)**: soil `gamma = 1.0`, base friction `tan(delta_b) = 1.2`, drained shear strength `c'` & `tan(phi') = 1.2`, undrained shear strength `su = 2.0`, permeability `k = 1.0`; rock `gamma = 1.0`, joint shear strength `1.2`, compressive strength `qc`/`qu = 2.0`, `k = 1.0`; granular filter/drainage permeability `k = 10.0`; structural materials per relevant structural code.
- **Structural Design Interface (§4.3.5, printed p. 32 / PDF p. 33)**: Evaluate earth, water, surcharge, and seismic loads per Geoguide 1 (generally unfactored parameters when feeding limit-state structural codes), then apply the structural code's partial load factors (e.g. BD Concrete CoP 2013).
- **Geotechnical Parameters & Base Friction (Ch. 5, Tables 8–9, printed pp. 35–55, 139–140 / PDF pp. 36–56, 140–141)**: §5.12 recommends `delta_b = phi'_cv` for RC/mass concrete walls without shear key unless foundation weakening is prevented; Table 8 gives general guidance ranges for HK compacted fill, insitu CDG (`phi' = 35°–44°`, `c' = 5–15 kPa`, lower-bound `phi'_cv ~ 34°`), insitu CDV (`phi' = 32°–38°`, `c' = 5–10 kPa`, lower-bound `phi'_cv ~ 30°`), and colluvium — general guidance only, not a replacement for GI testing.
- **Earth Pressures & Water (Ch. 6–8, printed pp. 56–82 / PDF pp. 57–83)**: At-rest `K0 = 1 - sin(phi')` (Eq. 6.1, printed p. 59 / PDF p. 60); Rankine/Rankine-Bell, Coulomb, Caquot & Kerisel, trial wedge; compaction-induced pressures (§6.8); drainage, granular/geotextile filters, hydraulic failure (§8.4–8.6).
- **Gravity & RC Walls (Ch. 9–10, printed pp. 83–99 / PDF pp. 84–100)**: ULS checks for overall stability (per Geotechnical Manual for Slopes), sliding, overturning, bearing capacity, and hydraulic failure (§9.2.3); shear key minimum depth `0.5 m` and not exceeding `0.5 * B`. SLS (§9.2.4, printed p. 86 / PDF p. 87): resultant force within middle third of base on soil (or carry out deformation analysis).
- **Spread Foundations for Retaining Walls (Appendix A, printed pp. 216–226 / PDF pp. 217–227)**:
  - §A.1 cross-references Geoguide 2 (2017) for ground investigation.
  - §A.2 (printed p. 218 / PDF p. 219): minimum founding depth `>= 0.5 m` below front ground level in soil.
  - §A.3.1 (printed pp. 219–221 / PDF pp. 220–222): ULS check `Qn <= Qult` (Eq. A1) using factored loads and materials; valid for shallow foundations `D <= B`; no depth factor (treat soil above base as zero-strength surcharge); use effective reduced base area `A'` for eccentric loads; account for load inclination, base tilt, shape, groundwater, and front ground slope.

### Geoguide 2 — *Guide to Site Investigation* (2017 Version)
- **Code ID**: `CEDD_GEO_GG2_2017` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope (Part I §1, printed p. 18 / PDF p. 19)**: Recommended standard of good practice for site investigation in Hong Kong (covers Sections 1–7 of BS 5930; companion to Geoguide 3).
- **Planning & Exploration Depth for Foundations (§10.3.3 & §10.7.2, printed pp. 43, 45–47 / PDF pp. 44, 46–48)**:
  - Shallow foundations: explore to at least **`1.5 ×` width of loaded area** below footing/raft base (individual footing width, whole structure plan width if footing spacing `< ~3 × breadth` or floor load is significant, or raft width), penetrating unsuitable fill/weak compressible strata.
  - End-bearing piles in strong rock: prove bedrock conclusively, normally penetrating at least **`max(5 m, 2.5 × pile diameter)`** below founding level; increase where corestones, boulders, karst/cavities (e.g. Yuen Long marble), or weak zones are suspected.
- **Logging, Testing & Specialist Control (§15.4–15.7, printed p. 69 / PDF p. 70)**: Log all borehole/trial-pit ground conditions and samples in accordance with **Geoguide 3**; lab testing under approved laboratory and qualified supervision; engineering interpretation directed by the responsible engineer or engineering geologist.
- **Bearing Tests / Vertical Plate Loading Tests (§29.1, printed pp. 149–154 / PDF pp. 150–155)**:
  - Typical rigid circular plates `300 mm` to `1000 mm` diameter; stressed zone is only about **`1.5 ×` plate diameter/width**.
  - **Critical limitation (§29.1.1, printed p. 149 / PDF p. 150)**: A single-elevation plate load test does **not** directly represent allowable bearing capacity or settlement of a full-scale foundation stressing much deeper strata; account for excavation disturbance, dewatering seepage forces, and scale effects.
- **Site Investigation Report Structure (Ch. 40, printed pp. 183–193 / PDF pp. 184–194)**:
  - **§40.1**: Separate into two distinct parts — **Descriptive (Factual) Report (§40.2)** and **Engineering Interpretation (§40.3)**.
  - **§40.2 (printed pp. 183–188 / PDF pp. 184–189)**: Formal record of site location (HK Metric Grid), geology (linked to Geoguide 3), field work, borehole logs (HKPD levels, groundwater, test depths), laboratory results, and sample descriptions; copy normally lodged in GEO Geotechnical Information Unit (GIU).
  - **§40.3 (printed pp. 188–193 / PDF pp. 189–194)**: Clearly state project loading/geometry basis and how representative ground parameters are selected from factual data (§40.3.2); cover design recommendations (§40.3.4: slopes, retaining wall bearing/earth pressures, embankments, basements, piles, anchors, chemical attack), construction expedients (§40.3.5), calculations (§40.3.8), and references (§40.3.9). Note §40.3.1 explicitly states Geoguide 2 itself does not prescribe calculation methods.

### Geoguide 3 — *Guide to Rock and Soil Descriptions* (2017 Version)
- **Code ID**: `CEDD_GEO_GG3_2017` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope**: Recommended Hong Kong standard for engineering description of rocks and soils (covers BS 5930 Section 8; companion to Geoguide 2).
- **Rock Material Strength (Table 2, printed p. 69 / PDF p. 70)**: Eight classes from *Extremely weak* (`UCS < 0.5 MPa`) to *Extremely strong* (`UCS > 200 MPa`), with approximate point load index `Is(50)` for granitic/volcanic rocks and field hammer/pick/knife identification tests.
- **Rock Material Decomposition Grades (Table 4, printed p. 71 / PDF p. 72)**:
  - **Grade I — Fresh**: Not broken easily by geological hammer; ringing sound; no visible decomposition/discolouration.
  - **Grade II — Slightly Decomposed**: Not broken easily by hammer; ringing sound; stained near joint surfaces (granite N-Schmidt `> 45`).
  - **Grade III — Moderately Decomposed**: Cannot usually be broken by hand; easily broken by hammer; completely stained throughout (granite N-Schmidt `25–45`).
  - **Grade IV — Highly Decomposed**: Broken by hand into smaller pieces; dull sound; does **not** slake in water (granite hand penetrometer `> 250 kPa`, N-Schmidt `< 25`).
  - **Grade V — Completely Decomposed (e.g. CDG / CDV)**: Original rock texture preserved; crumbled by hand/finger pressure into constituent grains; easily indented by pick; slakes in water (granite hand penetrometer `< 250 kPa`, N-Schmidt zero rebound).
  - **Grade VI — Residual Soil**: Original rock texture completely destroyed; crumbled by hand/finger pressure into constituent grains.
  - **Applicability note (§2.3.4(2), printed p. 22 / PDF p. 23)**: Applies primarily to strong igneous/pyroclastic rocks (granite/tuff); very limited use for carbonate/marble rocks (e.g. Yuen Long Formation), where dissolution causes sharp soil-rock contacts and karst cavities rather than gradual decomposition.
- **Rock Mass Weathering Zones (§2.4.4 & Table 10, printed pp. 27–31, 77 / PDF pp. 28–32, 78)**: Six zones — `RS` (100% residual soil), `PW 0/30` (`<30%` rock), `PW 30/50` (`30%–50%` rock), `PW 50/90` (`50%–90%` rock), `PW 90/100` (`>90%` rock), `UW` (100% unweathered rock). **Guardrail**: Do not assign rock mass weathering zones during routine borehole core logging (cores are 1D line samples; log material decomposition grades instead).
- **Soils Derived from Insitu Rock Weathering (§3.5, printed p. 47 / PDF p. 48)**: Distinguish **saprolites** (retaining parent rock texture/fabric/structure — describe in rock terms with remoulded soil strength/name in brackets) from structureless **residual soils** (Grade VI / RS).
- **Soil Strength — Compactness & Consistency (Table 12, printed p. 80 / PDF p. 81)**:
  - Sands & gravels (SPT `N`, blows/300 mm): Very loose `0–4`, Loose `4–10`, Medium dense `10–30`, Dense `30–50`, Very dense `> 50`.
  - Silts & clays (undrained shear strength `su`, kPa): Very soft `< 20`, Soft `20–40`, Firm `40–75`, Stiff `75–150`, Very stiff or hard `> 150`.
- **Composite Soil Naming & Classification**: Table 15 (printed p. 81 / PDF p. 82) secondary constituents; Tables 19–20 (printed pp. 84–85 / PDF pp. 85–86) BSCS grading/plasticity letters.

### Geoguide 4 — *Guide to Cavern Engineering*, Second Edition (2018)
- **Code ID**: `CEDD_GEO_GG4_2018` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope (§1.1, printed p. 17 / PDF p. 18)**: Civil/geotechnical good practice for design and construction of rock caverns in Hong Kong (largely applicable to rock tunnelling). Excludes special-purpose caverns (e.g. nuclear/fuel/cold storage) and fire/ventilation/E&M design.
- **Site Investigation & Geological/Ground Models (Ch. 4–5, §6.6, printed pp. 28–70, 84–94 / PDF pp. 29–71, 85–95)**: Staged SI (planning -> preliminary -> detailed -> construction face mapping & probing); cross-references Geoguide 2 & Geoguide 3; recommends Geotechnical Baseline Report (GBR) for contractual ground baselines (§5.2) and hydrogeological impact assessment (§6.10).
- **Geometry & Minimum Rock Cover (§6.4.2, printed p. 75 / PDF p. 76)**: At feasibility stage with limited data, prudent minimum rock cover is **not less than `0.5 ×` cavern span** (greater cover needed for poor rock mass, faults, or beneath water bodies).
- **Stability Criteria & Analysis (§6.8.4–6.8.8, printed pp. 103–111 / PDF pp. 104–112)**:
  - Minimum global **Factor of Safety `>= 1.5`** against structurally controlled block/wedge failures and for rock pillar load-carrying capacity.
  - Detailed design should preferably use **at least two methods of analysis** (empirical Q-system / RMR / RMi within their database scope, combined with analytical or numerical stress/yield-zone modelling).
  - Structural design of permanent linings/supports must comply with applicable structural codes (e.g. BD Concrete CoP 2013); do not count temporary support toward permanent capacity unless design life and durability are compatible (§6.8.3, printed p. 102–103 / PDF p. 103–104).
- **Construction & Blast Vibration Criteria (Ch. 7, §7.6.3, Tables 7.2–7.3, printed pp. 155–158 / PDF pp. 156–159)**: Reference PPV limits (subject to facility-owner agreement): buildings `5–25 mm/s` (`<= 0.2 mm` amplitude), WSD water-retaining structures/tunnels `13 mm/s` (`0.1 mm`), MTR railway structures `25 mm/s` (`0.2 mm`; up to `100 mm/s` only during approved non-operational periods); air overpressure limit `120 dBL` (GEO Report No. 232).

### Geoguide 5 — *Guide to Slope Maintenance*, Fourth Edition (2023)
- **Code ID**: `CEDD_GEO_GG5_2023` | **Page mapping**: `pdfPage = printedPage + 2` (cover + inner pages shift by 2).
- **Scope (§1.1, printed p. 11 / PDF p. 13)**: Good practice for maintaining man-made slopes, retaining walls, and natural terrain hazard mitigation measures (rigid/flexible barriers, check dams).
- **Routine Maintenance Inspections (§3.1 & Table 3.1, printed pp. 25–31 / PDF pp. 27–33)**:
  - Consequence-to-life Categories 1 & 2: **once every year**; Category 3: **once every two years** (preferably Oct–Feb, completing works before April wet season; plus post-heavy-rainstorm drainage checks).
- **Engineer Inspections for Maintenance (§3.2 & Table 3.3, printed pp. 31–34 / PDF pp. 33–36)**:
  - Categories 1 & 2: **once every 5 years**; Category 3: **once every 10 years**.
  - Must be carried out by a professionally qualified geotechnical engineer in Hong Kong (e.g. **RPE (Geotechnical)**); refer suspected structural problems to **RPE (Structural)** (§3.2.3).
- **Defect & Overall Maintenance Classification (§4.11, Tables 4.1–4.2, printed pp. 47–48 / PDF pp. 49–50)**:
  - Individual items (surface protection, surface drainage, subsurface drainage/weepholes, water-carrying services, special measures) rated *Minor* vs *Major*.
  - Overall state: **Class 1** (none or only minor defects — generally satisfactory) vs **Class 2** (major defects hampering function — significant maintenance improvement needed).
- **Natural Terrain Mitigation & Appendices (Ch. 6–7, Appendices A–I, printed pp. 52–127 / PDF pp. 54–129)**: Maintenance manuals, record sheets, debris clearance, steel flexible barrier corrosion/tree checks, and model briefs for private slope inspections and stability assessments.

### Geoguide 6 — *Guide to Reinforced Fill Structure and Slope Design* (2022 Version)
- **Code ID**: `CEDD_GEO_GG6_2022` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope (§1.1, printed p. 11 / PDF p. 12)**: Permanent reinforced fill features (design life `> 2 years`; companion to Geoguide 1). Face inclination `<= 20°` from vertical = **reinforced fill structure** (Ch. 7); `> 20°` = **reinforced fill slope** (Ch. 8). Excludes soil nailing, dams, marine/estuarine environments, and assessment of existing reinforced fill features.
- **Limit State & Partial Factor Framework (§6.5, printed pp. 48–51 / PDF pp. 49–52)**:
  - Overall slope stability uses global FoS per *Geotechnical Manual for Slopes* (§6.5.2).
  - Internal/external block checks use partial factors: `RD = R / (gamma_n * gamma_m)` (Eq. 6.1), `GD = G / gamma_m` (Eq. 6.2), `FD = gamma_f * F` (Eq. 6.3). For polymeric reinforcement, `gamma_m = gamma_d * gamma_cr * gamma_cd` (Eq. 6.4) per CEDD accepted product design data sheets.
  - **Table 3 (printed p. 110 / PDF p. 111) — Partial Consequence Factor `gamma_n`**: `1.1` for Consequence-to-life Category 1 OR Economic Category A; `1.0` for all other combinations (Cat. 2/3 with Cat. B/C).
  - **Table 6 (printed p. 113 / PDF p. 114) — Partial Material Factors `gamma_m` (ULS / SLS)**: fill/ground `gamma = 1.0 / 1.0`; fill/ground effective shear strength `tan(phi')` (and `c'`) `= 1.2 / 1.0`; base friction `tan(delta_b) = 1.2 / 1.0`; drainage permeability `k = 10.0`; steel reinforcement tensile strength `1.5`, pullout/sliding interaction `1.2`; facing unit-to-unit & unit-to-reinforcement `1.2`; facing structural strength per relevant structural code.
  - **Tables 7 & 8 (printed p. 114 / PDF p. 115) — Partial Load Factors `gamma_f` & Combinations**: fill/facing dead load `1.0`, external dead/live loads `1.5` (ULS) / `1.0` (SLS; `0` when favourable), water/seismic `1.0`. Check **Combination A** (max tension & foundation bearing), **Combination B** (max overturning/sliding/pullout with zero live load on block), and **Combination C** (SLS dead load only, `gamma_f = 1.0`).
- **Stability, Serviceability & Specification**: External sliding, overturning, and bearing checks follow **Geoguide 1 (2020)** (§7.4.2, printed p. 61 / PDF p. 62). Post-construction reinforcement strain guidance: `<= 1%` for walls, `<= 0.5%` for abutments (§6.6.1(2)). **Table 9 (printed p. 115 / PDF p. 116)** differential settlement limits: full-height panels `1:200`, discrete concrete panels `1:100`, steel/geosynthetic facings `1:50`. **Table 2 (printed p. 110 / PDF p. 111)** galvanised steel sacrificial thickness (`0.30–0.75 mm` non-submerged / `0.55–1.00 mm` submerged for 50–120 yr life). Appendix A provides the Model Specification.

### Geoguide 7 — *Guide to Soil Nail Design and Construction* (2023 Version)
- **Code ID**: `CEDD_GEO_GG7_2023` | **Page mapping**: `pdfPage = printedPage + 1`.
- **Scope (§1.1, printed p. 11 / PDF p. 12)**: High-yield deformed steel bars installed by drill-and-grout method (non-prestressed) for soil cut slopes, retaining walls, fill slopes, excavations, disturbed terrain, and natural hillsides. Excludes prestressed soil nails and soil nails in tunnels, caverns, and river banks.
- **Soil Aggressivity & Corrosion Protection (§4.3, §5.5, §5.12.2, Tables 4.1–4.2, 5.1, 5.9, printed pp. 27–28, 36, 62 / PDF pp. 28–29, 37, 63)**:
  - `pH < 4` or `pH > 10` is automatically classified as *aggressive*.
  - **Class 1**: hot-dip galvanising `>= 610 g/m²` + corrugated plastic sheathing. **Class 2**: hot-dip galvanising `>= 610 g/m²` + `2 mm` sacrificial radius thickness. **Class 3**: hot-dip galvanising `>= 610 g/m²` (design life `<= 2 years`).
  - Transient loads (`<= 120 yr`, Table 5.1): Class 1 for *highly aggressive* & *aggressive*; Class 2 for *mildly* & *non-aggressive*. Sustained loads (`<= 120 yr`, Table 5.9): Class 1 for *highly*, *aggressive*, and *mildly aggressive*; Class 2 only for *non-aggressive*.
- **Minimum Factors of Safety (Global FoS Approach, Ch. 5)**:
  - **New soil-nailed cut slopes (Table 5.4, printed p. 39 / PDF p. 40, 10-yr return period rainfall)**: Cat. 1 = `1.4` (also `>= 1.1` for predicted worst groundwater); Cat. 2 = `1.4` (Econ A) / `1.2` (Econ B, C); Cat. 3 = `1.4` (Econ A) / `1.2` (Econ B) / `> 1.0` (Econ C).
  - **Existing cut slopes upgraded by soil nails (Table 5.5, printed p. 39 / PDF p. 40)**: Cat. 1 = `1.2`, Cat. 2 = `1.1`, Cat. 3 = `> 1.0` (strictly subject to Note 1 rigorous historical/geotechnical review; otherwise use Table 5.4).
  - **Internal failure of a soil nail (Table 5.6, printed p. 40 / PDF p. 41)**: Tensile failure of bar `FT = 1.5`; soil-grout pullout `FSG = 1.5` (transient loads in weathered granite/volcanic rocks) or `FSG = 2.0` (sustained loads or other soils); grout-reinforcement pullout `FGR = 2.0`.
  - **Existing retaining walls upgraded by soil nails (Table 5.8, printed p. 49 / PDF p. 50)**: Set 1 — sliding `1.5`, overturning `2.0` (masonry wall resultant within middle third), bearing capacity `3.0`, overall stability per Table 5.4. Set 2 (only with rigorous Note 1 study) — sliding `1.25`, overturning `1.5`, maintain existing bearing FoS if `< 3.0`, overall stability per Table 5.5.
- **Construction Testing (§6.3, printed pp. 73–77 / PDF pp. 74–78)**: Material compliance testing, staged pullout tests (`Ta -> TDL1 -> TDL2 -> 0.9 Tp` or `Tult`), creep tests (especially for sustained loads / plastic clays), non-destructive testing (e.g. TDR per GEO TGN 18), and destructive verification.
