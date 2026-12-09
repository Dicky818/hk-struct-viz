# D1 browser/A4 baseline rerun — v0.16.0

The recovered original matrix completed **44/44 PASS**, with **0 assertion failures and 0 execution exceptions** on a freshly built static production preview. The exact assertion predicates were retained. This is the D1 execution baseline, not D5 migration or engineering/release approval. Human developer, independent checker and release-owner signoff have not been supplied.

## Frozen build and execution

The pristine tag worktree was `/home/ubuntu/hksv-phase1`, at `v0.16.0`, SHA `5efa71b9a3e90575374740369bba9a6964091b3f`. Installation had completed before building: the shared `install.log` recorded “added 204 packages in 7s”, and no `npm ci` process remained. This subagent ran `npm run build` itself; it succeeded. It did not use or share the main worktree's `dist`.

The isolated target was `http://127.0.0.1:4193/hk-struct-viz/`. Execution ran from `2026-12-09T07:01:07Z` to `2026-12-09T07:01:48Z`. The adapter launched the worktree-local Vite binary with `preview --host 127.0.0.1 --port 4193 --strictPort`, rejected an occupied port, checked startup, and terminated its entire server process group in `finally`. Shutdown was confirmed by the process result and absence of a listener on port 4193.

The build used the tag's normal `npm run build` command without `VITE_GIT_SHA`. Therefore the A4 build label is `v0.16.0 (local)`; the exact Git SHA and build hashes are recorded separately. The 117 fresh `dist` files have an integrity inventory in `dist-sha256.json`. `build-fingerprints.json` records package, lockfile, Vite config, built HTML and manifest hashes.

No tracked files were changed or committed by this subagent. Final `git diff --exit-code` and `git diff --cached --exit-code` both succeeded. The parent's concurrent untracked D1 documentation is outside this subagent's work. All deliberately created evidence is under this directory; the build output is in the ignored worktree `dist`.

## Recovery and matrix enumeration

The original final runner was an inline command preserved in `/home/ubuntu/terminal_full_output/2026-12-09_06-23-16_556310_412.txt`. Its source was recovered from header lines 4–214 by removing the `#   ` prefix. `original/runner-v0.16.0-exact.py` preserves that source. `original/historical-results.log` contains the previous 44 outcome rows, separately from this rerun.

`rerun_exact_matrix.py` is an I/O adapter, not a replacement test suite. It redirects the four original fixture paths to local copies, redirects the four generated PDFs into `outputs`, and replaces only the original server startup/cleanup with an isolated owned lifecycle. An AST comparison confirms every original `assert_ok(...)` call is unchanged, including its predicate and displayed detail. No assertion threshold was strengthened or relaxed for this rerun.

The denominator is **44 assertion rows**, not 44 independent project scenarios:

| Matrix portion | Rows | Result |
|---|---:|---:|
| Desktop Chromium, 1440 × 900: version, two transfer presets, four imports, four native A4 PDFs, runtime errors | 12 | 12 PASS |
| Chromium, 390 × 844: Beam/Slab summary and Workings checks | 8 | 8 PASS |
| Chromium, 360 × 800: same checks | 8 | 8 PASS |
| Linux WebKit, 390 × 844: same checks | 8 | 8 PASS |
| Linux WebKit, 360 × 800: same checks | 8 | 8 PASS |
| Total original assertion rows | 44 | 44 PASS |

The complete ordered matrix is in `MATRIX.md` and `outputs/matrix-results.json`. All five runtime-error collector checks passed. Both presets displayed `LOCAL PASS · GLOBAL NOT ASSESSED`; TB-ENV-AB and TP-M800 displayed FAIL. TP04-corner displayed `LOCAL NOT_ASSESSED · GLOBAL NOT ASSESSED`. The four A4 header statuses matched their intended preset/import states. Every mobile header measured 105 px; every tested overflow measurement was 0 px. These are current measurements, not reused historical scores.

## Assertion audit and limitations

No critical application exception or observed false global PASS occurred in the executed matrix. Several original assertions can yield misleading acceptance claims if their names are interpreted as stronger guarantees:

1. **Verdict/provenance text presence.** Screen checks use substring presence. PDF checks search the whole extracted document for `Status: ...`, `LC-B`, or `Mt=800.0 kNm`; they do not bind these values to a specific governing-case row or independently derive forces. A stale or contradictory value elsewhere could satisfy a predicate. The generated PDF headers were inspected and had the intended statuses; governing-case correctness remains the separate numerical audit's responsibility.
2. **First-screen Slab visibility.** The predicate checks the summary's bottom against viewport height, not its top against the sticky header. An obscured or above-screen summary could pass. Beam checks both bounds but neither element checks individual numerical labels, units or occlusion.
3. **Touch-target wording.** The “>= 44px” predicate measures heights only, allows 43.5 px, and covers header/Beam-summary controls, not widths or every Slab/app control. It does not establish 44 × 44 px touch areas. Actual measured minimum heights were 44 px.
4. **Zero-overflow and header thresholds.** Original predicates permit overflow up to 1 px and a header up to 120 px. The approved later requirements of 0 px and ≤110 px are stricter. Actual D1 readings satisfy those two stricter numbers, but no D5 matrix is claimed.
5. **Share-link and Workings scope.** Beam replaces its valid state hash with the synthetic `#state=test-preserve` before clicking. It tests literal preservation, not a valid share-link roundtrip. Slab checks only target/header geometry, not hash preservation. A destination far below the viewport could satisfy the one-sided jump comparison.
6. **Deferred 3D and browser scope.** Zero canvases are asserted at sampled points only; the runner does not watch Three.js/R3F requests or verify startup raw/gzip budgets. Mobile activation, orbit, same-section 3D/chart synchronization and real touchscreen tap behavior are outside these 44 rows. Clicks use Playwright `.click()`. Linux WebKit uses the original `has_touch=True, is_mobile=False` setting and is not real iPhone Safari.
7. **Timing and exception accounting.** The original suite has fixed 200/400/450 ms waits and no independent per-row exception recovery. A critical timeout aborts the remaining matrix. This adapter records any exception and completed denominator, so an incomplete run cannot become 44/44. No timeout occurred here.
8. **Historical server ownership.** The original launcher used `npx vite preview` on a fixed port and did not check process liveness or port ownership. Its readiness probe could have reached an existing preview. The recovered historical score is retained as history; this D1 execution used a checked unique port and owned process-group cleanup.

The repository's `scripts/qa_transfer_performance.py` is a different four-browser-case suite. The v0.15.1 `qa/screen_print.py` and `mobile/final_run.py` are also different runners. None was substituted for the recovered 44-row matrix or added into its denominator. No new D5 assertions were executed here.

## Public-safe fixtures and reproducibility

The four inputs are synthetic audit fixtures already present in `/home/ubuntu/transfer-audit151`; their exact bytes match the corresponding audit-document worktree copies. They contain structural inputs, release identifiers and synthetic audit metadata, with no user project documents, client identities or credentials. No user files were downloaded or published. The four PDFs and extracted text files in `outputs` were newly generated locally from these synthetic inputs and built-in presets.

`provenance.json` gives the original evidence paths and full SHA-256 values. The exact runner SHA-256 is `05ee559a5ed12c1282e2e4b6d4d190da8cc28449cf284de036995b781c8bece8`; the original terminal evidence SHA-256 is `50e214aaef24bf79cc8149c5959a4d0820df86328e26e354cec4f9f31e35d03f`. No live website or external uploaded document is a runtime dependency of the portable adapter.

Reproduction requires Node/npm, a pristine `v0.16.0` worktree with locked dependencies, Python Playwright with Chromium and Linux WebKit installed, and `pdftotext`. The executed environment was Python 3.12.3, Playwright 1.64.1, system Chromium 156.0.8078.73 and Poppler 24.02.0; `environment.json` records full versions. The unmodified original launch uses `/usr/bin/chromium`.

```bash
# In a pristine tag worktree; wait for npm ci to finish before build.
npm ci
npm run build
# Run the recovered matrix using a free port; runner owns and stops preview.
TMPDIR=/absolute/path/to/browser/tmp PYTHONDONTWRITEBYTECODE=1 \
  python3 /absolute/path/to/browser/rerun_exact_matrix.py \
  --root /absolute/path/to/pristine-worktree --port 4193
```

For repo D1 inclusion, copy this directory's record, matrix, provenance, fingerprint/environment JSON, exact original source, adapter, four fixtures, rerun log and `outputs/matrix-results.json`. The four synthetic PDFs/texts are available for A4 evidence. Do not copy the external terminal log, browser temporary directory, another worktree's dist, or user upload directories. Keep new acceptance work under a separate later denominator and obtain named human signoff through the approved migration process.
