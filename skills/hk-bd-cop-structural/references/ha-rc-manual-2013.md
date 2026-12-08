# RC Design and Detailing Manual — September 2013 (secondary reference)

## Identity and source hierarchy

Use the exact designation *Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013*, **September 2013**. Retrieve it from the [Hong Kong Housing Authority official PDF](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf). Verified on 2026-12-08: 340 PDF pages, cover at PDF p.1, contents at PDF p.2, introduction at printed pp.1–2 / PDF pp.3–4.

Record the official provider as **Hong Kong Housing Authority website**. The inspected 2013 cover does not explicitly name an issuer/publisher or a numbered edition; do not invent “Version 2.3”, “2020 Edition”, an ISBN, or a formal author attribution. The PDF metadata Author is “Law Chi Wai”, which is not proof of a formally credited author. The [HA resource landing page](https://www.housingauthority.gov.hk/en/business-partnerships/resources/index.html) did not list this manual at verification; cite the direct PDF rather than claiming a current landing-page listing.

Distinguish the different older document at the [official /sc/ PDF URL](https://www.housingauthority.gov.hk/sc/common/pdf/business-partnerships/resources/concrete.pdf): *Manual for Design and Detailings of Reinforced Concrete to Code of Practice for Structural Use of Concrete 2004*, explicitly **Housing Department, May 2008 (Version 2.3)** on its cover. Its title, issuer statement, edition and page mapping belong only to that older document. Do not switch between these same-basename URLs or carry its details into the 2013 citation.

Do not conflate this manual with HKIE Structural Division's separate *An Explanatory Handbook to the Code of Practice for Structural Use of Concrete 2013*, listed on the [HKIE official technical publications page](https://hkie.org.hk/st/resources/technical-publications/). This reference does not establish the HKIE handbook's edition/year and does not use it as a paired source.

Treat the manual as **non-authoritative secondary explanation and worked-example material**, not a BD Code, amendment or proof of statutory/deemed-to-satisfy compliance. The primary basis remains the BD *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)* plus applicable amendments. The BD foreword itself says the Code is not a statutory document; compliance with it is deemed to satisfy relevant Buildings Ordinance/regulation provisions. Its first issue is February 2013, this revision December 2020, incorporating the 2017 and 2020 amendments (foreword printed p.i / PDF p.3).

## Primary BD baseline and amendments

Use the [BD current code index](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html) and [2020 Edition PDF](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf), verified on 2026-12-08. The index lists these additional amendments:

- [February 2022](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf): adds plain concrete **linings** in Cl.6.2.3; do not confuse linings with reinforced wall design in Cl.6.2.2.2. Its lining shear provisions refer to Cl.6.1.2.5(k) and Cl.6.2.2.3(r), not a new general RC wall shear formula.
- [June 2023](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf): mechanical coupler test reference and alternative **beam** link/tie arrangement; do not automatically transfer the beam alternative to wall boundary reinforcement.
- [April 2024](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf): couplers, strut-and-tie Cl.6.9, column details and other changes; the detailed schedule also changes Cl.9.9.2.2(c). Do not relabel column details or Cl.6.9 as an amendment to Cl.9.9.3 wall rules.

The reviewed three amendment schedules do not replace Cl.6.2.2.2, Cl.9.6 or Cl.9.9.3. This is not a blanket statement that later changes cannot affect a wall project: check live BD publications and all referenced general requirements before implementation.

## Verified manual wall locators

Count `pdfPage` from the first PDF page, one-based; do not put the printed number in that field. The manual body has a +4 offset at the wall chapter; appendix labels have separate numbering. The official 2013 manual locators are:

- **Section 7, Walls**: printed pp.106–121 / PDF pp.110–125.
- **§7.1–7.6**: general design, categories, effective height, slenderness and stocky/plain walls; printed pp.106–107 / PDF pp.110–111.
- **§7.7.1, Worked Example 7.1, Figs.7.1–7.2**: axial load plus in-plane uniaxial moment; printed pp.107–109 / PDF pp.111–113, example starts printed p.108 / PDF p.112. Inputs: C45, 300 mm thick × 3000 mm long, P=27000 kN, Mx=4500 kNm. The manual reports about 3.5% steel from its four-bar-column idealisation versus 3.4% from uniformly distributed wall bars. Treat chart readings as approximate, not an exact numerical regression tolerance or a general proof of conservative idealisation.
- **§7.7.2–7.7.3, Worked Example 7.2, Figs.7.3–7.6**: transverse bending and combined significant in-plane/transverse moments; printed pp.109–116 / PDF pp.113–120, example starts printed p.111 / PDF p.115. Inputs: C45, 300 × 3000 mm, P=27000 kN, Mx=4500 kNm, My=300 kNm. It compares points, unit-length and integral-section approaches; it is not just a whole-wall uniaxial check. The discussion at printed p.116 / PDF p.120 warns about reverse wind direction and reports an inadequate tributary reinforcement assignment when checked by ADSEC. Do not use one favourable assignment as universal validation.
- **§7.8, Worked Example 7.3 — Braced Wall**: slender-wall additional design moments; printed pp.116–117 / PDF pp.120–121. Inputs: C35, 200 × 2000 mm, clear height 3.6 m, specified monolithic end connections, N=7200 kN, major-axis end moments 1800/1200 kNm and minor-axis 25/24 kNm. Preserve its axis/sign/end-condition convention and initial K=1 trial. Independently recalculate before treating its rounded numbers as a benchmark.
- **§7.9**: shear-method status warning, printed p.117 / PDF p.121.
- **§7.10–7.10.2, Figs.7.7–7.12**: ductility, critical zones, confined boundary elements and general reinforcement; printed pp.117–121 / PDF pp.121–125. Verify current BD Cl.9.1, Cl.9.6 and Cl.9.9.3 instead of treating the manual sketches as current primary requirements.
- **Appendix F, Derivation of Formulae for Structural Design of Wall**: printed F-1 / PDF p.305. It uses the concrete/steel stress-strain model and **30 bars per face uniformly distributed**. Charts F-Chart1–F-Chart7 are PDF pp.307–313; PDF pp.306 and 314 have no extracted text. Two spreadsheet illustrations at PDF pp.315–316 have no printed page label; cite their PDF page only, not an invented F-2/F-3. Do not reuse these charts for arbitrary discrete cages, boundary-concentrated bars, openings, flanged sections or arbitrary biaxial bending without a separate compatible analysis.
- **Appendix G, Design of Shear Wall against In-plane Shear**: printed G-1–G-4 / PDF pp.317–320. G.1 analytical approach based on Law & Su is PDF pp.317–319, with eight worked problems in Table G-2 at printed G-3 / PDF p.319. G.2 modification of ACI 318-11 starts at printed G-3 / PDF p.319; Eqns G-1–G-3 and the C45 shear example are at printed G-4 / PDF p.320. These are manual-proposed methods, **not BD equations**.

## Applicability and citation safeguards

Read §1.3 (printed p.2 / PDF p.4): **Ceqn** denotes an equation quoted from the Code and **Eqn** denotes a manual-derived equation. Verify a Ceqn against the current BD original before assigning it as a primary citation. The manual defaults to ribbed reinforcement fy=500 N/mm² and its design charts use the parabolic-plus-rectangular concrete stress-strain relationship, not automatically the simplified rectangular block.

Do not promote the manual's §7.9 statement that the Code has no wall shear design provisions into a blanket claim about the current Code. BD Cl.5.4 requires combined axial/shear effects, and Cl.6.2.2.3(r) specifically addresses **plain walls**. The manual's Appendix G modified-ACI formulae and material conversion remain secondary/alternative methods; surface the method and its limits, and obtain the appropriate engineering/approval basis rather than calling them “BD CoP wall shear”.

Recognise age-dependent scope: §2.2 (printed p.3 / PDF p.5) still points to Wind Code 2004, while the active skill uses Wind Code 2019 plus December 2023 amendments. Do not import the manual's old wind/load/detailing assumptions without reconciliation to the active baseline.

For calculation provenance, keep `copSource` / `CopSourceRef` tied to the verified primary BD clause and actual **BD PDF** page. Store a manual explanation or example separately as a secondary reference with title, provider, date, section/example, printed page or appendix label, one-based PDF page, URL and applicability/model assumptions. If a step is only a manual-derived alternative with no verified BD equation, identify it as such and do not fabricate a `BD_CoP` clause or PASS/compliance claim. For the primary wall module, use the verified BD locator list in `cop-concrete-2013.md`.

Keep only bibliographic pointers, short summaries and independently derived calculations in the skill. Do not bundle, upload or redistribute the complete third-party PDF, its extracted full text, chart images or full chapter reproductions.
