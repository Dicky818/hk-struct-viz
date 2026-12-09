# 3D Structural & Engineering Diagram Visual Conventions

## Coordinate System (Right-Handed Three.js Standard)
- **X-axis**: Primary longitudinal span direction (left support at `x = 0` or centered at `[-L/2, +L/2]`).
- **Y-axis**: Vertical gravity/height direction (`+Y` upward; downward sagging deflection is `-Y`).
- **Z-axis**: Cross-section width / transverse direction (`[-b/2, +b/2]`).

## Engineering Color Tokens
| Role | Hex | Usage |
| :--- | :--- | :--- |
| Concrete Shell (Translucent) | `#94A3B8` (opacity `0.28`) | Reveals internal 3D rebar cage while preserving geometry edges |
| Tension Main Rebar (`As`) | `#EF4444` | Bottom mid-span / top hogging tension reinforcement |
| Compression Rebar (`As'`) | `#3B82F6` | Top compression bars or hanger bars |
| Shear Links / Stirrups (`Asv`) | `#10B981` | Closed rectangular or circular links, spacing dynamically reflecting `s_v` |
| Neutral Axis Plane | `#F59E0B` (opacity `0.35`) | Optional translucent slice at depth `x` from compression face |
| Active Hover Section Plane | `#38BDF8` | Glowing cutting plane synchronized with BMD/SFD/AFD cursor `x` |
| Utilization Low (`<= 0.5`) | `#0EA5E9` | Low displayed utilization; never a global design verdict |
| Utilization Mid (`0.5 - 0.85`) | `#F59E0B` | Moderate-high utilization zone |
| Utilization Critical (`> 1.0`) | `#DC2626` | Display for an assessed limit exceeded; use the solver verdict |

## 2D Engineering Diagram Conventions (SVG)
- **BMD (Bending Moment Diagram)**: Tension-side-down convention (sagging positive moment plotted downward, hogging negative moment plotted upward). Overlay factored capacity envelope `±Mu` as dashed line.
- **SFD (Shear Force Diagram)**: Positive upward left-to-right; shade critical section distance `d` from support face; when plotting force (kN), never overlay a stress (MPa) on that axis. Use only applicable solver-provided limits in matching units, or a separately labelled stress plot.
- **AFD (Axial Force Diagram)**: Compression plotted as positive shaded block (or explicitly labelled `+C / -T`); for beams, plot dashed threshold `0.1 * f_cu * A_c` (Cl. 6.1.2.4(a)).

## 60 FPS Performance Rules
1. Render repeating shear links and rebar segments with `THREE.InstancedMesh` (target `< 15` draw calls per element).
2. Deform concrete wireframe/shell via vertex displacement (`y' = y - scale * delta(x)`) without recreating `BufferGeometry` during active slider dragging.
3. Clamp visual deflection exaggeration automatically so max plotted displacement stays between `4%` and `12%` of member span for readable inspection.

## Same-case and same-section contract

Identify one solved state by revision, enabled load-case ID and station ID (include left/right side at discontinuities). Pass the selected sample, unrounded and signed, to the 3D cut plane, schematic, BMD/SFD/AFD cursor, workings and print. Let picking a new section in either view dispatch the same station ID. A display selector is not a new envelope calculation. Clear views when a result is missing, stale, non-finite or for another case. A result from an old saved file must not remain behind a warning.

State the sign convention used by the solver. Plot positive sagging toward the lower tension face; the SVG pixel axis points downward, whereas world +Y points upward. Separate moment (kN·m), shear/axial force (kN), station (m) and displacement units. The sample's physical x is measured from the reference end; for a centered world frame use x − L/2 for placement only. Render capacity envelopes, support sections and heatmaps only for quantities actually assessed, identifying both case and limit. Avoid 3D network requests on mobile before activation; prefer a vector schematic for first paint and A4. 60 FPS and draw-call counts are performance targets, not measured results.
