---
name: hkstructviz-element-layout
description: "Unified dark-slate tri-pane layout standard for Hong Kong reinforced concrete structural elements in HKStructViz (Beam, Column, Slab, Wall, Staircase, and future elements such as Pad Footing, Pile Cap, Corbel, Transfer Plate, Retaining Wall). Use whenever creating a new structural element workspace or refactoring an existing element UI so it matches the exact three-column grid, parameter sidebar, 4-card KPI strip, 3D + synchronized SVG diagram center pane, HK BD CoP formula provenance drawer, fail-closed gating, mobile responsive behavior, and A4 print sheet."
---

# HKStructViz Unified Tri-Pane RC Element Layout Standard

Follow this layout standard whenever implementing a new reinforced concrete (RC) structural element or refactoring an element workspace in HKStructViz. Every element (Beam, Column, Slab, Wall, Staircase, and future elements) shares one cohesive visual grammar, spatial rhythm, and engineering verification flow.

## Core Architecture — The Tri-Pane Grid

Mount every element workspace as a `<main>` grid directly beneath the sticky top header (`header.sticky`) and verification bar:

```tsx
<main
  className="flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
  data-testid="<el>-workspace"
>
  {/* 1. Left Pane: Parametric Inputs */}
  <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:hidden">
    <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
      ...
    </aside>
  </div>

  {/* 2. Center Pane: KPI Strip + 3D Viewport + Synchronized Force Diagrams */}
  <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0">
    ...
  </section>

  {/* 3. Right Pane: HK BD CoP Formula Provenance & Workings Drawer */}
  <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
    <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0">
      ...
    </div>
  </div>
</main>
```

Use exact Tailwind widths (`lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px]`, or `315px`/`335px` on legacy Beam) so switching tabs between elements causes zero horizontal layout jump.

## Three Pane Responsibilities

### 1. Left Pane — Parametric Sidebar (`bg-slate-900/60 border-r border-slate-800`)
- Organize controls into clear sections separated by `border-t border-slate-800 pt-3` with uppercase `text-xs font-bold uppercase tracking-wider text-slate-400` headers and `h-3.5 w-3.5 text-sky-400` Lucide icons (`Layers`, `Sliders`).
- **Top section**: Presets / worked-example selector and Reset button.
- **Parameter sections**: Geometry → Support / Boundary Conditions → Materials & HKCP-2020 Rebar (CS2 bar sizes `8..50 mm`, Concrete `C30..C100`) → Loads & Self-Weight (`24.5 kN/m³`, explicit ON/OFF checkbox).
- **Dual Input Control**: Every continuous parameter MUST provide both a smooth range slider (`accent-sky-500`) and a 2-decimal-place direct numeric input (`w-[74px] font-mono text-xs text-sky-300 bg-slate-950 border-slate-700`). Never reinterpret a blank/unfinished edit as `0`; restore the last valid store value on blur or trigger fail-closed blocking.
- **Bilingual Traditional Chinese + English**: Always display HK Traditional Chinese and English side-by-side (`繁中 · English`); never hide one language behind a switch.

### 2. Center Pane — KPI Strip, 3D Model & Synchronized Force Diagrams
Render content in strict top-to-bottom engineering scanning order:
1. **4-Card KPI Strip**: `grid grid-cols-2 sm:grid-cols-4 gap-2`, each card styled `rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2` with `text-[10px] text-slate-400` label, `font-mono text-sm font-bold` primary metric (semantic colors: `text-rose-300` governing demand, `text-sky-300` geometry/rebar, `text-emerald-300` pass/shear, `text-amber-300` warn/slender, `text-red-400` fail), and compact secondary context line.
2. **Station / View Controls**: 3D view mode buttons (`Rebar` / `Deformed` / `Heatmap` or `3D Model` / `2D Schematic` toggle) and same-station cut selector (slider + direct numeric coordinate input + quick endpoint/midspan buttons).
3. **Interactive 3D Viewport**: Dark canvas (`#020617`) inside `rounded-xl border border-slate-800 bg-slate-950` (`h-[295px] sm:h-[325px]` or `350px`) with Three.js / React Three Fiber WebGL rendering and an automatic 2D vector SVG fallback (also used for print).
4. **Synchronized SVG Force Diagrams & Tables**: BMD (tension side downward where applicable), SFD, AFD (or N–Mx–My interaction curves / moment-candidate table) linked to the same analytical cut plane (`#38BDF8` cyan highlight) via pointer hover/click and keyboard navigation.

### 3. Right Pane — HK BD CoP Formula Provenance Drawer (`bg-slate-900/60 border-l border-slate-800`)
- **Sticky Drawer Header**: `BookOpen` (`text-amber-400`) icon, bilingual title (`屋宇署 CoP 公式溯源 · <Element> Provenance`), subtitle citing active HK BD CoP clauses, and a single honest status pill (`PASS`, `WARN`, `FAIL`, `FIRST ORDER`, `LOCAL PASS`, `NOT ASSESSED`, or `BLOCKED` — never emit a fake global `PASS` when checks are partial).
- **Scope / Warnings Banner**: `bg-amber-950/30 border-b border-slate-800 p-2.5` with `AlertTriangle` (`text-amber-400`) stating exact model boundaries and applicability guards.
- **Scrollable Formula Cards**: Follow the strict three-tier presentation order required by `rc-element-refinement`:
  1. **Formula** (standard code equation or explicitly labeled mechanics derivation)
  2. **Current Values** (live substitution from the exact same unrounded solver run)
  3. **Step-by-Step Derivation & Primary Source** (exact BD CoP book, clause, equation/table, printed page, PDF page, and official PDF anchor link).

## Fail-Closed Gating, Responsive Mobile & A4 Print Rules

- **Fail-Closed State**: On invalid inputs, unsupported geometry (e.g., Wall `L/t ≤ 4`, invalid Column Condition 4 combination), or corrupted JSON/URL import, render a prominent `role="alert"` blocked card and **unmount** stale 3D models, force diagrams, actions, and capacity verdicts on both screen and print. Never display stale outputs behind an error banner.
- **Mobile Breakpoints (`<1024px`, verified at `360px` and `390px`)**: Collapse the tri-pane grid to `grid-cols-1`, remove fixed viewport heights (`lg:h-[calc(100vh-53px)]` only applies at `lg+`), display a compact quick-jump bar (`lg:hidden print:hidden`) whose links use `event.preventDefault()` + `window.scrollTo(...)` so `#state=` share hashes are never overwritten, and require zero document-level horizontal overflow at the D5 viewports (360 × 800 and 390 × 844); sticky header ≤110 CSS px, interactive targets ≥44 × 44 CSS px.
- **A4 Print Sheet (`@media print`)**: Hide the sticky app header and left input sidebar (`print:hidden`), switch `<main>` to `print:block` with white background (`#fff`) and dark ink (`#111`), reveal a print-only header (`HKStructViz vX.Y.Z · <sha>`) + complete input snapshot, render the 2D vector schematic instead of WebGL canvas, keep every step card and candidate table unbroken (`break-inside: avoid`), and guarantee screen and print consume the exact same solver result.

## Bundled References & Starter Template

- Read `references/tri-pane-blueprint.md` for exact Tailwind design tokens, color semantics, `data-testid` naming conventions, and the mandatory pre-release visual/Playwright QA checklist.
- Read [3D / SVG conventions](references/viz-tokens-and-conventions.md) for case, station, units, force signs, colors and performance. Pass one selected solver sample into every renderer; never reconstruct member actions in the UI.
- Start any new element workspace from `templates/ElementWorkspace.tsx.tmpl` to inherit the tri-pane shell, fail-closed gate, KPI strip, provenance drawer, and print structure directly.

- Run [the D5 browser/A4 CLI](scripts/run_d5_browser_qa.py) with `--qa QA_TREE --product PRODUCT_REPO --product-sha SHA --node-modules CACHE --out NEW_DIR --port PORT`. Build only the archived product commit; load fixtures and the original D1 runner from the QA tree. Record the reversible D1 UI-version rebinding and unchanged reverse-normalised assertion AST.
- Add `--station-only` for focused diagnosis and mutations. Use the same `QA.station()` implementation as the full matrix. Optionally add `--base URL` for an existing preview serving `d5-build-fingerprint.json` with the resolved product SHA. Record mutant source hashes separately when that preview contains a deliberate fault.
- Preserve the original single-case fixture and expected file. Add the independent half-load/tensile control separately. Measure actual cut world coordinates and identity, all three SVG cursors, strict signed raw/visible actions, the bound native PDF section, and genuine canvas hit/state-change controls. Keep nonfocused rows `NOT_EXECUTED`; retain the original 44 and additional 117 denominators and physical-iPhone hold.
- Preserve [the original runner and evidence archive](references/d5-runner-archive/manifest.json). Verify its SHA-256 manifest before using earlier results; never overwrite an archived run or promote infrastructure errors to product passes.
