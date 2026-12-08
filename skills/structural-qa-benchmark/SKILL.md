---
name: structural-qa-benchmark
description: Engineering QA and regression benchmark validation protocol for Hong Kong structural calculation engines. Use whenever implementing, modifying, or verifying reinforced concrete calculation code (Beams, Columns, Slabs, Walls, Staircases) against HK BD CoP Concrete 2013, HKIE Explanatory Handbook, HKHA RC Manual, or commercial FEA benchmarks.
---

# Structural QA & Benchmark Validation Protocol

Enforce quantitative accuracy (`< 0.5%` relative error) and mandatory code-guardrail assertions before allowing any structural calculation change to be committed or released.

## Verification Workflow

1. **Load benchmark suite**: Read `references/benchmark-cases.json` (generated and mathematically verified by `scripts/verify_benchmarks.py`).
2. **Map every calculation module to Vitest assertions**:
   - Check primary outputs (`K`, `K'`, `z`, `x`, `As_req`, `As'_req`, `v`, `vc`, `vr`, `v_max`, `Asv/sv`, deflection ratios, axial/biaxial capacities) against expected benchmark values within `±0.5%` relative tolerance (or exact equality for discrete mode classifications).
3. **Assert critical HK BD guardrails**:
   - Concrete grade transition tiers: `f_cu <= 45` (`K'=0.156`), `45 < f_cu <= 70` (`K'=0.120`), `70 < f_cu <= 100` (`K'=0.094`, redistribution blocked).
   - HK-specific shear ceiling: `v_max = min(0.8 * sqrt(f_cu), 7.0 N/mm²)` (never BS 8110's `5.0 N/mm²`).
   - HK-specific high-strength `v_r` scaling: `0.4 * (min(f_cu, 80) / 40)^(2/3)` for `f_cu > 40`.
   - Lever arm cap: `z <= 0.95 d`.
   - Compression steel stress check when `d'/x > 0.38` (`f_cu <= 60`, `f_y = 500`).
   - Beam small axial force warning when `N > 0.1 f_cu A_c`.
   - Equilibrium check for numerical FEM / analytical solvers: sum of vertical reactions equals total applied vertical load within `1e-4` kN; shear force matches `-dM/dx` at interior nodes.
4. **Regenerate benchmarks via Python whenever adding new structural elements**:
   ```bash
   python3 /home/ubuntu/skills/structural-qa-benchmark/scripts/verify_benchmarks.py
   ```
   Never compute reference values mentally; always verify in Python.

## Bundled Resources

- `references/benchmark-cases.json`: Verified HK CoP Concrete 2013 benchmark test cases for Vitest regression suites.
- `scripts/verify_benchmarks.py`: Independent Python reference calculator that regenerates and verifies `benchmark-cases.json`.
