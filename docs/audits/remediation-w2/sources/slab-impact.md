# D2 slab impact triage

Reliance on the shared-helper slab shear paths must remain on hold. Fixed public-input probes reproduce local `PASS` decisions with overstated concrete resistance in flat-slab punching and waffle rib shear. The ordinary one-way solid-slab path in the inspected build bypasses this helper. The tested overall slab verdicts are `WARN`, not `PASS`.

Author: Manus AI. Inspection date: 2026-12-09. Working copy: `/home/ubuntu/hksv-phase1`. Terminal session: `d2slab`. Fixed HEAD: `5b858a886713cda39aa2e1a2c910b2574eb93a9d`; package version `0.16.0`. This is a source/solver impact triage, not a release audit or historical incident closure. No deployed build or browser save/reopen/print cycle was tested.

## Table 6.3 source and discrepancy

The actual local official PDF `/tmp/hk_cop/CoP_SUC2013e.pdf`, PDF page 63 / printed page 49, was read as text and page rendering. Its SHA-256 is `2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664`. Table 6.3 Note 1 includes `γm = 1.25`. Note 2 derives the table from `vc = (0.79/1.25)(100As/(bv d))^(1/3)(400/d)^(1/4)`. The steel ratio is capped at 3. The depth-factor floor is **0.67 without shear reinforcement**, and **1.0 with qualifying minimum links** in accordance with Table 6.2 Note 2. Note 3 allows the strength multiplier above C25, with `fcu` capped at **80**, not 40 N/mm². [1]

Clause 6.1.2.5(c), on that same page, requires longitudinal tension steel continuing at least `d` beyond the section. Support steel must meet curtailment/anchorage provisions. A computed `As required` is not evidence of effective provided steel. The first table row is `≤0.15`; this triage does not resolve expression-versus-row treatment below that value. Every solver comparison here has an unclamped steel ratio between 0.15 and 3.

`src/engine/hkcpMaterials.ts:111–123` instead sets `fcuEff = min(fcu,40)` and `sizeFloor = hasShearLinks ? 0.67 : 1.0`. It also clamps the steel ratio to `[0.15,3]` and evaluation depth to at least 50 mm. Its existing deprecation comment already identifies these unaudited slab branches. The comment does not prevent their outputs being used in decisions.

All four tracked production calls pass `false`. Consequently, the wrong **no-links** floor is active. The reversed linked floor is an intermediate defect only for this shared symbol: no tracked caller supplies `true` or relies on its default `true`.

For the same effective steel and section, the cap error lowers resistance above C40. The no-links floor error raises resistance when `d > 400 mm`. Both factors operate for deep high-strength sections; the net direction depends on their product. At C40 and below, a deep section is overstated by the depth floor. At C80 and `d ≤ 400 mm`, the legacy strength factor is lower by `2^(-1/3)`, with no depth-floor difference. These directions are not interchangeable with a beam comparison: the separate beam rule `beamShearTrace.ts:6–17` uses the 80 cap and floor 1 because its stated model supplies structural minimum links.

Official punching applicability was also read directly at PDF pages 86–87 / printed pages 72–73. Clause 6.1.5.7(d) uses Table 6.3 for no-links punching resistance; the no-links criterion is `v < vc`. Clause 6.1.5.7(e) provides linked regimes for slabs over 200 mm deep. The probes avoid equality, so the existing solver's `<=` comparison cannot explain the counterexamples. [1]

## Exact tracked symbol reachability

`git grep -n calcTable63Vc` identified one exported shared definition, one import of that shared symbol, and four production call sites. The sole shared importer is `src/engine/slabSolver.ts:3`. Other tracked imports from `hkcpMaterials` use material lists, bar-area functions or other named exports; they do not import this symbol. No tracked alias, re-export or namespace import of this helper was found.

1. **Punching around columns, line 379.** `solvePunchingShear` returns before this call when punching is inapplicable (`315–342`). It is applicable only for `flat-slab` or `waffle` with `waffleDirection === 'two-way'` (`1731–1733`). Its supplied steel is `π topBarDia²/4 × 1000/topBarSpacing`, and its supplied depth is `max(45,hAtCol-cover-topBarDia)` (`1734–1749`). Drop depth is included for flat slabs with a drop. The helper's `vc` feeds ring demand ratios, no-links decisions, 1.6vc/2vc regimes, required link areas, suggested legs, loop termination, safe outer distance and punching status (`459–551`). Column-face crushing uses `min(0.8√fcu,7)` independently; changing this helper does not alter that limit.

2. **Flat-slab drop-edge punching, line 531.** This call executes only for flat slabs with a drop and positive extra drop depth (`523`). It uses average slab depth and `0.75 × supplied top steel`, outside the drop. Its result directly controls `dropEdgeCheck.status` (`538`), which can force punching `FAIL` (`547`). The 0.75 steel assumption and steel continuation at this section require separate verification. No drop-edge numerical fixture was run.

3. **Waffle rib shear, line 1629.** Both one-way ribbed and two-way waffle branches execute this call. It uses rounded bars-per-rib times bar area, rib web width and `dx` (`1620–1629`). The returned `ribVcMPa` controls `ribShearStatus`: `FAIL` above crushing, `WARN` above vc, otherwise `PASS` (`1631–1636`). There is no computed rib link-area requirement in this path; it only recommends enlarged solid heads or links. Two-way waffle additionally executes the punching path above. One-way waffle does not.

4. **Generic line shear fallback, line 1710.** The nullish fallback executes for two-way solid, flat and waffle slabs. It uses `strips[0].AsProvMm2PerM` and `dx`, with a 500 mm²/m fallback if the strip is absent (`1677–1682`). Its result controls `slabShearStatus` (`1711–1717`): crushing failure, thin-slab failure above vc, otherwise warning above vc or pass. It produces no line-shear link-area requirement for these legacy branches.

For ordinary **one-way solid slabs**, the selected support strip supplies tension steel and depth. `calculateSlabTable63` and `classifySolidSlabShear` from `slabShear.ts` execute at `1684–1709`; `solidSlabShear.vcMPa` is present, so JavaScript's nullish fallback at `1710` does not call the shared helper. Simply-supported, continuous and cantilever routing is covered by the selector at `1677–1679`. Punching is inapplicable and returns early. This is an exclusion from this shared-symbol defect at the fixed SHA, not a claim that every one-way rule or older release is verified.

Two-way line shear takes the maximum X/Y shear (`slabSolver.ts:1220–1233`), but the generic check always pairs it with the first X-positive strip and `dx`. Flat line shear uses its first column-negative strip with `dx`. Waffle generic line shear uses a per-metre rib steel strip in a nominal 1000-mm section, while its separate rib check uses the rib web. These are branch-specific section/steel assumptions, not issues a two-constant shared-helper change can resolve.

## Same-name helpers are separate implementations

`transferSlabDesign.ts:54` defines a private local function with the same name. It imports material functions from `beamSolver`, not the shared symbol. Its two local calls at `382–383` use separate no-links and linked values. Its own implementation uses the 80 cap and correct depth-floor selection. The transfer branch returns at `slabSolver.ts:919–953`, before every shared-helper call. Transfer upper/lower punching output is therefore excluded from the **shared-symbol** dependency, including when adapted into the ordinary punching result shape. Its overall correctness was not audited here.

`wallCapacity.ts:293` is another private local function. Its call at `392` uses the 80 cap and floor 1 only when its local minimum-steel condition passes. A textual same-name match is not a shared import. Wall effective reinforcement and qualifying steel checks were not audited here.

## Display, print and required reinforcement dependence

The affected values are not dead intermediate calculations. `SlabAnalysisPanel.tsx:424–438` displays rib and line resistance. Its punching panel shows vc, per-ring status, required area and suggested legs (`638–710`). `SlabWorkspace.tsx:365–381` presents a shear KPI whose punching value/status takes precedence when punching is applicable. Therefore a flat slab or two-way waffle can show the local punching pass even when another check warns or fails.

`SlabViewport3D.tsx:475–481,648,784–792` uses punching status, ring requirements, link visibility and `v/vc`. Helper outputs consequently affect status colour and reinforcement geometry, not just printed numbers.

The `anyFail` and `anyWarn` aggregation at `slabSolver.ts:1977–1999` consumes line, punching and waffle status. It also treats any warning text as a warning. Every non-transfer branch currently inserts an audit warning at `958–963`, so a locally passing set of checks still aggregates to `WARN`. This explains the absence of a whole-slab false `PASS` in these probes.

Trace steps `slab.punching`, `slab.waffle` and `slab.shear` consume the same results (`2166–2225`). Punching notes report required ring count, total required area, or no links needed. `SlabWorkspace.tsx:151–188` prints those steps and notes, and `83` prints the overall verdict. `CombinedProjectReportModal.tsx:38,49–54` recalculates the live slab store and reports its overall status, but its slab summary capacity is span/depth, not vc. No dependency of the Project transfer solver on this shared symbol was found.

Flexural `AsReqMm2PerM`, its strip utilization and deflection/cracking calculations are calculated independently of this helper. The helper can change **punching shear reinforcement required**, including zero versus nonzero, but it does not feed back to increase main flexural steel. Saved input merging in `useSlabStore.ts` is also independent of this symbol. There is no saved schema migration prerequisite for correcting the engineering rule.

## Fixed original-solver probes

The audit-only runner is `slab-probe.ts`; its captured output is `slab-probe-results.json`. It imports the actual original `analyzeSlab` and public presets. It does not replace, mock or mutate the solver. The JSON includes every final input, original statuses, supplied sections, original rings, independent same-section factors, HEAD and four source hashes. Execute from the repository root:

```bash
node_modules/.bin/vite-node docs/audits/phase-1-d2/slab-probe.ts \
  > docs/audits/phase-1-d2/slab-probe-results.json
```

The independent expression is written separately from the product helpers. Only Table 6.3 is independently recalculated. Demand, section and effective-steel assumptions are fixed to those of the original solver. For punching, the first-ring link-area comparison reuses the existing Eq. 6.44/minimum-link formula with the independent vc; it is a conditional design comparison, not a verified reinforcement schedule. The runner does not execute a corrected full solver or render the browser.

**Flat C40 deep section — actual local false PASS under the fixed assumptions.** The fixture starts from `commercial_flat_slab` and sets a 10×10 m panel, 800-mm thickness, C40, no drop, no opening, internal 700×700-mm column and exact zero moment transfer. Top steel is T25@150; both bottom directions use T25@100. Self-weight is on, SDL is 12 kPa, and imposed load is 2 kPa. These values are within the public sidebar ranges: spans up to 14 m, thickness up to 800 mm, SDL up to 12 kPa and imposed load up to 15 kPa.

The original solver returns `nULS = 47.44 kPa`. With its full-panel tributary demand and zero exact transfer moment, `Veff = 4744 kN`. The punching depth is 745 mm. The first perimeter is 11740 mm, giving `v1 = 0.542400787 MPa`. Supplied top steel is 3272.492347 mm²/m, with ratio 0.439260718%.

The original helper returns `vc = 0.561907111 MPa`. It reports punching `PASS`, `SAFE_NO_LINKS`, no required links and total area zero. Independent Table 6.3 uses `kd = 0.856004267` and the same C40 strength factor, giving `vc = 0.480994885 MPa`. The original resistance is overstated by 16.82%. The independent demand ratio is 1.127664355, so the first ring is not safe without links. With the existing Eq. 6.44/minimum formula, the first-ring conditional area becomes 8042.574713 mm² rather than zero.

The original line-shear check remains locally `PASS` under either vc. All original flexural, deflection and cracking checks are `PASS`. The original overall verdict is **WARN** because the audit warning exists. Thus this is an actual original punching no-links `PASS` contradicted by the independent same-assumption rule; it is not a demonstrated overall `PASS→FAIL` or corrected-app verdict flip. Effective top steel is assumed continuous/anchored as required by the Code, equally for both calculations. Its adequacy is not established by the input model.

**One-way waffle C40 — actual rib PASS contradicted by the same-section rule.** The fixture uses the public carpark waffle preset with 6×6 m spans, 600-mm depth, one-way ribs, 175-mm webs, SDL 12 kPa and imposed load 10 kPa. Two T25 bars per rib give 981.747704 mm². The rib depth is 557.5 mm. Original `v = 0.711708776 MPa` is below legacy `vc = 0.740734769`, and `ribShearStatus` is `PASS`.

Independent `kd = 0.920351617` gives `vc = 0.681736443 MPa`. The resistance is overstated by 8.65%; the existing rib classifier would require `WARN`, not `PASS`. Punching is inapplicable. The generic line check stays `PASS` under either rule. Original flexural, deflection and cracking checks pass; overall status is `WARN`. This is a local rib no-links false PASS, not an actual whole-slab verdict flip. The rib longitudinal steel is assumed to meet the same continuation/anchorage requirement in both calculations.

**Shallow C80 — conservative error and unnecessary link requirement.** The modified flat preset has no drop or opening and exact zero moment transfer. At `d = 225 mm`, depth-floor selection is inactive. Original punching vc is 0.833396757 MPa; independent vc is 1.050014117 MPa. First-ring demand is 0.999822222 MPa. The original solver reports punching `WARN` and total required area 1806.352921 mm². The independent first-ring no-links criterion passes. Overall status remains `WARN`; its deflection check already warns. This proves that affected usage is not uniformly nonconservative.

**Ordinary one-way C80 — dependency exclusion control.** The public balcony preset with 600-mm depth, T20@100 in the relevant directions and confirmed anchorage produces vc 0.702485070 MPa. The independent same-section expression agrees. The actual line check is `PASS` and `usesShared` is false. Overall status is `WARN`. This control tests one continuous case; the other one-way modes are excluded by source routing, not additional numerical runs.

The linked helper-only diagnostic returns 0.393531187 MPa against independent 0.494839270 MPa at C40, d=1000 mm and ratio 0.3%. This is explicitly **intermediate only**, with no tracked slab verdict or reinforcement demand attached.

## Hold, historical disposition and non-migration fix

Hold reliance on line shear for two-way solid slabs, flat slabs and waffles; flat/two-way-waffle punching; flat drop-edge checks; and waffle rib shear using this helper. The fixed C40 probes establish credible overstated resistance and local false PASS. The existing explanatory warning does not clear that hold, because local badges, zero required links and print notes still communicate safety.

No historical project case, issued sheet, stored user calculation or deployed release was replayed. Historical candidates and their engineering decisions are **unresolved**, with no disposed-case count established. Tracked presets, worked-example snapshots and old audit documents are candidate discovery aids, not evidence of actual user reliance. Older releases remain unknown until their symbol routing and cases are checked. A corrected release cannot clear an earlier issued calculation.

A repair is a separate **non-migration engineering change**. Do not rewrite old JSON, worked-example snapshots or expected values merely to make the current output agree. Preserve original artifacts, source identity and inputs. Fixing only the constants is insufficient for branch acceptance: effective steel, governing direction/support, rib width, average punching depth, drop-edge steel and actually provided qualifying links must be resolved at their own checks.

## Reversible scope and handoff gate

This subtask created exactly these files:

- `docs/audits/phase-1-d2/slab-impact.md`
- `docs/audits/phase-1-d2/slab-probe.ts`
- `docs/audits/phase-1-d2/slab-probe-results.json`

Removal of exactly these three files reverses this subtask. Do not remove the containing directory wholesale: other agents may own files there. No product source, baseline, snapshot, CI configuration, package metadata or saved schema was edited. No commit was created. Product source hashes captured in the probe were checked unchanged after execution. Other agents' shared-worktree edits observed during this task were left untouched, including repository-local structural-audit skill files.

The handoff is ready for branch-specific investigation, not return to use. A future correction must independently verify all four call-site contexts, add raw-threshold and above/below-depth/strength cases, and establish actual output parity across solver, UI, required reinforcement and print. Include ordinary one-way exclusion and transfer/wall same-name isolation regression checks. Complete relevant rule, integration and browser checks, and demonstrate that mutations to cap, floor, steel selection and decision threshold are detected. Keep historical replay/disposition separate from the corrected-build gate. No human signoff, release approval or incident closure is claimed here.

Coverage denominators: **4/4 tracked shared call sites traced**; **4 fixed original-solver fixtures executed**; **2 local nonconservative decision counterexamples reproduced**; **0 corrected full-solver/browser runs**; **0 historical cases replayed**. Drop-edge numerical behavior, two-way directional steel pairing, and two-way waffle punching remain pending branch-specific verification.

## References

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "Hong Kong Buildings Department — Code of Practice for Structural Use of Concrete 2013, 2020 Edition; Table 6.3 PDF p63 and punching PDF pp86–87"
