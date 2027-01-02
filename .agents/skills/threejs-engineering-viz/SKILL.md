---
name: threejs-engineering-viz
description: Unified Three.js / React Three Fiber 3D structural visualization and interactive SVG engineering diagram standard (BMD, SFD, AFD, N-M interaction). Use whenever building, styling, or optimizing 3D structural models (Beam, Column, Slab, Wall, Staircase), rebar cages, deformed shapes, stress heatmaps, or synchronized internal force diagrams in a Webapp.
---

# Three.js & Engineering Diagram Visualization Standard

Maintain visual consistency, engineering sign conventions, and 60 FPS slider responsiveness across all five structural element modules (Beam, Column, Slab, Wall, Staircase). Load `references/viz-tokens-and-conventions.md` for exact color tokens, coordinate axes, and rendering rules.

## Mandatory Visualization Rules

1. **Unified Coordinate System**: Use right-handed Three.js axes (`X` = primary span/length, `Y` = vertical height/depth with `+Y` up, `Z` = transverse width). Center element horizontally along `X` so OrbitControls pivot stays stable when span changes.
2. **Synchronized Hover Section Plane**: Share a single hovered position `hoverX` (`0` to `L`) in Zustand state. Hovering any point on BMD, SFD, or AFD MUST move a translucent cyan cutting plane (`#38BDF8`) to the exact matching `X` position on the 3D model and display local `M(x)`, `V(x)`, `N(x)`, and `delta(x)`.
3. **Standard Engineering Sign Conventions**:
   - **BMD**: Draw on tension face (positive sagging downward, negative hogging upward). Overlay capacity envelope `±Mu` as a dashed line.
   - **SFD**: Mark critical sections at distance `d` from supports and shade design zones (`v_c`, `v_c + v_r`, `v_max`).
   - **AFD**: Clearly label compression vs tension and overlay threshold lines (e.g. `0.1 f_cu A_c` for beams).
4. **60 FPS Performance Discipline**:
   - Use `THREE.InstancedMesh` for repeating shear links/stirrups and rebar segments.
   - Keep concrete shell translucent (`opacity ~ 0.25–0.32`) with crisp edge wireframes so internal 3D reinforcement cages (red tension main bars, blue compression bars, green stirrups) remain legible from every angle.
   - Support view mode toggles: `Rebar + Concrete`, `Deformed Shape`, and `Utilization Heatmap`.

## Bundled References

- `references/viz-tokens-and-conventions.md`: Hex palette, coordinate mapping, SVG diagram rules, and InstancedMesh performance targets.
