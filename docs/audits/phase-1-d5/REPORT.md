# D5 engineering browser technical rehearsal — gate held

The 9 December 2026 technical rehearsal replayed the authentic D1 **44/44** successfully. The latest completed browser run executed **116/116 automated additional rows**, with **108 PASS and 8 FAIL**. One physical iPhone Safari row remains **MANUAL_REQUIRED**, making the frozen additional denominator **117**. Execution exceptions were **0** in that run. This is not the scheduled 16 December signed D5 gate, and it does not approve engineering return to use.

## Fixed candidate and isolation

The tested committed candidate was `e657cf9bc1bba714058313c9f5b15bc4f438aa3e`, tree `3c70039a96afe7e7534fe089c2a36da13ab778b2`. The CLI builds a `git archive HEAD` snapshot in a temporary directory, using a read-only symlink to installed Node dependencies. It writes no shared `dist`, starts its own Vite production preview on `127.0.0.1:4295` with `--strictPort`, compares the served index bytes and SHA-bound artifact fingerprint, records its PID/process group, and stops that process in `finally`. The recorded preview was stopped. No product or D1 files were changed, and no commit or push was made.

The candidate archive excludes concurrent uncommitted skill/document work. This rehearsal therefore exercises the committed product, not the parent's still-uncommitted layout template. D3 named independent ticket signatures and D4 signed release approval were not supplied as input to this browser gate. Existing D2 slab restrictions remain held.

## Frozen matrix and results

`rehearsal-03/matrix-frozen.json` freezes IDs and device denominators before build/browser execution. Each successive run retained the same 117 IDs. Original D1 output remains a separate denominator; its original `assert_ok` call AST list was compared without attribute/line-number noise. Only server ownership and fixture/output paths were adapted. The historical version predicates were not changed, and this candidate still displays `v0.16.0`.

| Device | Additional denominator | PASS | FAIL | Manual |
|---|---:|---:|---:|---:|
| Desktop Chromium 1440×900 | 32 | 24 | 8 | 0 |
| Chromium 360×800 | 21 | 21 | 0 | 0 |
| Chromium 390×844 | 21 | 21 | 0 | 0 |
| Linux WebKit 360×800 | 21 | 21 | 0 | 0 |
| Linux WebKit 390×844 | 21 | 21 | 0 | 0 |
| Physical iPhone Safari | 1 | 0 | 0 | 1 |
| Total | 117 | 108 | 8 | 1 |

The four mobile groups passed header ≤110 px, full first-screen summary/unit visibility, exactly zero page overflow, every measured header/summary action width and height ≥44 px, touch Inputs/Results/Workings positioning, genuine app-produced share URLs with all three jumps preserving the actual hash, and fresh-page exported-input equality. Fresh first viewports had no canvas or Three/R3F requests. Actual viewport activation produced successful renderer requests and nonblank canvas images. Console/page errors were zero, including reopened share pages.

The existing static startup closure script passed at **661,691 raw bytes / 209,842 gzip bytes**. This includes eager KaTeX and the ordinary Beam dependency closure rather than just the entry chunk.

## Eight failed additional rows

| IDs | Classification and observed evidence |
|---|---|
| `D5-INVALID-beam-screen`, `D5-INVALID-slab-screen` | Product fail-closed failure. Importing zero depth/thickness after a valid transfer case leaves no alert and retains capacity verdict/diagram/canvas output. Counted stale visualization/verdict nodes: Beam 5, Slab 4. Outputs may be recomputed on invalid geometry; retaining them is itself the fail-closed failure. |
| `D5-INVALID-beam-print`, `D5-INVALID-slab-print` | Product print gating failure. Native print media still emits `Status: FAIL` rather than a blocked invalid-state sheet. Beam contains an isolated BLOCKED/invalid mention elsewhere, which deliberately does not satisfy the predicate. |
| `D5-STATION-3D`, `D5-STATION-CURSORS` | Same-station discrepancy plus pointer-precision limitation. All three SVG cursors agree with each other for each picked diagram, but raw hover drives the 3D cut while the value bar selects the nearest solver sample. On the final AFD pick, the 3D label is `x = 1.49 m` while the sampled M/V bar says `x=1.50m`. Different diagram picks near the requested 1.50 m yielded 1.48–1.50 m raw cuts. Fractional CSS/pointer coordinates prevented exact requested-cut targeting; these rows remain FAIL rather than being relaxed. No GPU scene-position telemetry was available; world placement has source evidence only (`hoverX − L/2`). |
| `D5-STATION-UNITS` | Selected M/V values lack units in the selected-value bar. Axis titles have units, but the stringent predicate requires units bound to selected M/V/N values. |
| `D5-STATION-REVERSE` | Product missing capability: existing 3D has OrbitControls and no observed station-picking handler. SVG pointer changes the cut, but a reverse 3D-to-SVG station interaction was not available. This absence is recorded as FAIL, not a skipped pass. |

The independently frozen simple-support UDL fixture uses `w=10 kN/m`, `L=6 m`, compression `N=100 kN` and `x=1.5 m`. Independent statics gives `R=30 kN`, `M=33.75 kNm`, `V=15 kN`, and `N=100 kN`. The displayed values passed at the selected 1.50 m solver sample. Inputs, formulas, unrounded expectations and display tolerance are in `station.hkstruct.json` and `station-expected.json`. This mechanics fixture is not a signed HK BD capacity calculation ticket. BMD curve polarity was not independently measured against GPU/curve geometry; current evidence comprises source convention, signed values, SVG cursor coordinates and screenshots. That stricter geometric sign verification remains held.

## Edit, save, reopen and native A4 evidence

All six additional edit roundtrips completed: Beam transfer preset, Slab transfer preset, `TB-ENV-AB`, `TP-M800`, `TP04-corner`, and `TP08-opening`. Each workflow edits depth by +100 mm through the actual numeric UI, recalculates, downloads the app's real Export JSON, reopens/imports it, and checks exact input equality and engineering text equality before native A4 output. The edited `TP-M800` status changes with the increased depth; it is not required to preserve the unedited FAIL result.

The four original PDFs remain exactly the two transfer presets, `TB-ENV-AB` and `TP-M800`. Six additional edited PDFs and two invalid-input PDFs were also produced. `rehearsal-03/pdf/` contains **12 native PDFs and 12 extracted text files**. The six edited sheets include `pdftotext -bbox-layout` outputs. Row-binding JSON anchors the specific Beam STM nodes or Slab dual-punching step between its own title and the next step title. It compares the bound decimal values, units and required governing case/moment, rather than searching for FAIL or LC-B anywhere in the document. The six additional status checks and six bound engineering-row checks passed in the completed browser run.

After that run, the delivered CLI was strengthened further to require extracted PDF status within the bound header and local/global status within the bound scope, not only the print DOM. `supplemental-pdf-binding.json` records **6/6** successful offline evaluations on the same native PDFs. This last strengthening has not had another complete build/browser replay; the parent should validate the exact delivered CLI on its committed candidate. No recorded browser totals were overwritten to hide this distinction.

## Runtime and command

Run from any repository root with installed matching dependencies and an empty output directory:

```bash
python3 skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py \
  --root . \
  --expected-sha "$(git rev-parse HEAD)" \
  --out docs/audits/phase-1-d5/committed-candidate-run \
  --port 4295
```

`--node-modules /path/to/installed/node_modules` can select a dependency cache. The CLI refuses a SHA mismatch, nonempty output directory, occupied port, or uncommitted product changes. It accepts uncommitted documentation/skill work but builds only HEAD. Exit 1 is expected while these failed automated rows remain; exit 2 denotes an execution failure. Physical iPhone remains an explicit manual hold even if all automated rows later pass. A non-green exit must not be masked in CI.

Recorded environment: Python 3.12.3, Playwright 1.64.1, Chromium 156.0.8078.73, Linux WebKit 27.2, Node v22.23.4, npm 10.9.9, Ubuntu/Linux. Chromium uses `/usr/bin/chromium`; WebKit uses the installed Playwright cache. Node modules were reused from the candidate's installed cache rather than downloading dependencies. Candidate lock and installed lock hashes are recorded separately; this was cache reuse, not a fresh `npm ci` dependency attestation. Pillow and Poppler `pdftotext` are required. The third run lasted 08:05:14–08:09:57 UTC (16:05:14–16:09:57 HKT).

## Evidence and iteration history

The CLI is `skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py`. Its delivery snapshot and SHA are recorded beside this report. `rehearsal-03/execution.json`, `additional-results.json`, `d1-results.json`, `matrix-frozen.json`, `production-artifacts-sha256.json`, and `evidence-sha256.json` provide candidate/build/runtime/denominator evidence. Screenshots, real downloaded JSONs, native PDFs and extracted text sit alongside them. Skill `quick_validate.py` passed.

Runs 01 and 02 are intentionally preserved. Run 01 had persisted-tab/collapsed-row instrumentation errors and 22 unexecuted rows; it was not green. Run 02 reached every automated row but had Unicode/status-formatting and forced-screen-print comparison problems. Run 03 corrected those instrumentation issues without deleting IDs or changing any original D1 predicates. Product failure, instrumentation limits, incomplete geometric verification and physical-device signoff remain separate holds. UI/PDF agreement on a known engineering defect is not an engineering correctness approval.
