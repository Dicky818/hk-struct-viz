# HKStructViz Tri-Pane Design Tokens & QA Blueprint

## 1. Color & Surface Tokens (Tailwind v4 / Slate Dark Theme)

| Surface / Semantic Role | Tailwind Classes | Hex Equivalent |
|---|---|---|
| Page canvas | `bg-slate-950 text-slate-100` | `#020617` / `#f1f5f9` |
| Left & right pane background | `bg-slate-900/60 border-slate-800` | `rgba(15,23,42,0.6)` / `#1e293b` |
| KPI & content cards | `rounded-lg border border-slate-800 bg-slate-900/80` | `rgba(15,23,42,0.8)` |
| 3D viewport & formula wells | `bg-slate-950 border border-slate-800` | `#020617` |
| Numeric inputs & active links | `bg-slate-950 border-slate-700 text-sky-300 font-mono` | `#7dd3fc` |
| Active tab / primary accent | `bg-sky-500/20 text-sky-300 border-sky-500/50` | `#38bdf8` |
| CoP drawer icon & warnings | `text-amber-400`, `bg-amber-950/30 text-amber-200` | `#fbbf24` / `#fde68a` |
| Demand / BMD / Governing M | `text-rose-300` / SVG stroke `#EF4444` | `#fda4af` / `#ef4444` |
| Shear / SFD / PASS metric | `text-emerald-300` / SVG stroke `#10B981` | `#6ee7b7` / `#10b981` |
| Axial / AFD / Warning metric | `text-amber-300` / SVG stroke `#F59E0B` | `#fcd34d` / `#f59e0b` |
| Synchronized cutting plane | `#38BDF8` (cyan dashed line & marker) | `#38bdf8` |
| FAIL / Overlimit | `text-red-400`, `bg-red-500/20 border-red-500/40` | `#f87171` |

## 2. Exact Grid Geometry

- Desktop `lg` (`1024px–1279px`): `lg:grid-cols-[325px_1fr_360px]`
- Wide desktop `xl` (`≥1280px`): `xl:grid-cols-[345px_1fr_400px]`
- Pane viewport height on desktop: `lg:h-[calc(100vh-53px)]` (independent scrollbars on left sidebar, center workspace, and right CoP provenance body; top header remains sticky).
- Mobile / tablet (`<1024px`): `grid-cols-1` stacked flow (Left inputs → Center KPI/3D/Diagrams → Right CoP provenance), with `min-w-0` on every grid child to prevent horizontal overflow.

## 3. Standard `data-testid` Contract for New Elements

Replace `<el>` with the lowercase element slug (e.g. `footing`, `pilecap`, `corbel`):

- `<el>-workspace` (with `data-analysis-valid="true|false"`)
- `<el>-inputs`, `<el>-input-<field>`, `<el>-slider-<field>`, `<el>-self-weight`, `<el>-reset`
- `<el>-blocked`, `<el>-error-reset`
- `<el>-viewport` (with `data-renderer="webgl|svg"`), `<el>-toggle-schematic`, `<el>-schematic`
- `<el>-same-station` (with `data-x-m` or `data-z-m`), `<el>-station-slider`, `<el>-station-input`
- `<el>-actions`, `<el>-action-M`, `<el>-action-V`, `<el>-action-N` (each with raw `data-value`)
- `<el>-workings`, `<el>-step-<id>` (with `data-status`), `<el>-formula-<id>`, `<el>-value-<id>`, `<el>-source-<id>`
- `<el>-print-inputs`, `<el>-sources`

## 4. Mandatory Verification Checklist Before Release

1. **Desktop Tri-Pane Parity**: Visually compare `1440×900` and `1280×800` screenshots against Beam, Column, and Slab. Confirm left sidebar width, 4-card KPI alignment, 3D viewport contrast, and right CoP header align seamlessly when switching tabs.
2. **Mobile Zero-Overflow**: Verify `document.documentElement.scrollWidth <= window.innerWidth + 2` at `360px`, `390px`, and `768px`. Confirm quick-jump links preserve `#state=` URL hashes.
3. **Fail-Closed Verification**: Inject an invalid parameter and malformed JSON import; verify `<el>-blocked` appears and `<el>-actions`, `<el>-workings`, and `<el>-viewport` unmount on both screen and print.
4. **A4 Print & PDF Audit**: Emulate `media='print'` and generate A4 PDF via Playwright; extract text with `pdftotext` and verify printed input snapshot, 2D vector schematic, exact solver numbers, and primary BD CoP citations appear cleanly with zero clipped formulas.
5. **Dual-Screen Single-Solver Guarantee**: Confirm both screen and print consume the exact same unrounded solver output object without duplicating formulas in JSX.
