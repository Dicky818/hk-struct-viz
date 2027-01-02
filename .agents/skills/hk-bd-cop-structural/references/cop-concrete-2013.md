# CoP for Structural Use of Concrete 2013 (2020 Edition + 2022/2023/2024 Amendments)

Use official Hong Kong Buildings Department publications as the primary source. Bare `p.` / `pp.` locators in this reference are **printed page labels**, not PDF page indices. The wall locators below explicitly distinguish both and were checked against the official English 2020 Edition PDF on 2026-12-08; do not enter a bare printed page as `CopSourceRef.pdfPage`.

## Section 2: Basis of Design, Load Combinations & Partial Safety Factors

- **ULS Load Combinations (Cl. 2.3.2.1, Table 2.1, p. 11)**:
  - Combination 1 (Dead + Imposed): Adverse `1.4 Gk + 1.6 Qk`; Beneficial dead `1.0 Gk`, beneficial imposed `0`.
  - Combination 2 (Dead + Wind): Adverse `1.4 Gk + 1.4 Wk`; Beneficial dead `1.0 Gk`.
  - Combination 3 (Dead + Imposed + Wind): `1.2 Gk + 1.2 Qk + 1.2 Wk` (beneficial dead `1.0 Gk`, beneficial imposed `0`).
- **Material Partial Safety Factors `gamma_m` (Cl. 2.4.3.2, Table 2.3, p. 13)**:
  - Reinforcement (including prestressing steel): ULS `1.15`, FLS `1.00`.
  - Concrete in flexure or axial load: ULS `1.50`, FLS `1.10`.
  - Concrete shear strength without shear reinforcement: ULS `1.25`, FLS `1.10`.
  - Bond strength: ULS `1.40`, FLS `1.10`.
  - SLS (`Cl. 2.4.3.3`): `gamma_m = 1.0`.

## Section 3 & 4: Materials, Durability & Cover

- **Concrete Grades (Cl. 3.1.3, Table 3.1, p. 15)**: C20 to C100 (`f_cu` in N/mm²).
- **Elastic Modulus `E_c` (Cl. 3.1.5, Table 3.2, p. 16)**: `E_c,28 = 3.46 * sqrt(f_cu) + 3.21` (in kN/mm²; e.g., C30: 22.2, C35: 23.7, C40: 25.1, C45: 26.4, C50: 27.7, C60: 30.0).
- **Reinforcement Grades (Cl. 3.2.3, Table 3.3, p. 21)**: Grade 250 (`f_y = 250`), Grade 500B / 500C (`f_y = 500 N/mm²`, `E_s = 200 kN/mm²`).
- **Exposure & Nominal Cover (Cl. 4.2.3–4.2.4, Table 4.1–4.2, pp. 28–29)**: Exposure conditions 1 (mild) to 5 (abrasive/severe); minimum nominal cover typically 25–50 mm depending on exposure and concrete grade.

## Section 6.1.2: Beams (pp. 45–51)

- **Simplified Continuous Beam Coefficients (Cl. 6.1.2.3, Table 6.1, p. 45)** (3+ approx. equal spans, `Q_k <= G_k`, UDL):
  - Outer support: M = `0`, V = `0.45 F`
  - Near middle of end span: M = `0.09 Fl`
  - First interior support: M = `-0.11 Fl`, V = `0.6 F` (outer) / `0.55 F` (inner)
  - Middle of interior spans: M = `0.07 Fl`
  - Interior supports: M = `-0.08 Fl`, V = `0.55 F`
- **Flexural Design (Cl. 6.1.2.4, Figure 6.1, Eq. 6.1–6.16, pp. 45–47)**:
  - Neutral axis limits (redistribution <= 10%):
    - Eq. 6.1: `x <= 0.5d` (`f_cu <= 45`)
    - Eq. 6.2: `x <= 0.4d` (`45 < f_cu <= 70`)
    - Eq. 6.3: `x <= 0.33d` (`70 < f_cu <= 100`, no redistribution)
  - Neutral axis limits (redistribution > 10%, `beta_b = M_after / M_before`, Eq. 6.6):
    - Eq. 6.4: `x <= (beta_b - 0.4)d` (`f_cu <= 45`)
    - Eq. 6.5: `x <= (beta_b - 0.5)d` (`45 < f_cu <= 70`)
  - Eq. 6.7: `K = M / (b d^2 f_cu)`
  - Eq. 6.8 (redistribution <= 10%): `K' = 0.156` (`f_cu <= 45`), `0.120` (`45 < f_cu <= 70`), `0.094` (`70 < f_cu <= 100`)
  - Eq. 6.9 (redistribution > 10%): `K' = 0.402(beta_b - 0.4) - 0.18(beta_b - 0.4)^2` (`f_cu <= 45`); `0.357(beta_b - 0.5) - 0.143(beta_b - 0.5)^2` (`45 < f_cu <= 70`)
  - If `K <= K'` (singly reinforced):
    - Eq. 6.10: `z = d * (0.5 + sqrt(0.25 - K / 0.9)) <= 0.95d`
    - Eq. 6.11: `x = (d - z) / alpha_z` where `alpha_z = 0.45` (`f_cu <= 45`), `0.40` (`45 < f_cu <= 70`), `0.36` (`70 < f_cu <= 100`)
    - Eq. 6.12: `A_s = M / (0.87 f_y z)`
  - If `K > K'` (doubly reinforced):
    - Eq. 6.13: `z = d * (0.5 + sqrt(0.25 - K' / 0.9))`
    - Eq. 6.14: `x = (d - z) / alpha_z`
    - Eq. 6.15: `A_s' = (K - K') f_cu b d^2 / (0.87 f_y (d - d'))` (adjust steel stress if `d'/x` exceeds yield limit)
    - Eq. 6.16: `A_s = K' f_cu b d^2 / (0.87 f_y z) + A_s'`
  - **Note on Neutral Axis Factors `0.45 / 0.40 / 0.36`**: Explicitly tabulated in **Cl. 6.1.2.4(c) Eq. 6.11 & Eq. 6.14 (p. 47)**, derived from **Figure 6.1 (p. 46)** simplified rectangular stress block depth `s = 0.9x` (`fcu <= 45`), `0.8x` (`45 < fcu <= 70`), `0.72x` (`70 < fcu <= 100`) whose resultant acts at `0.5s = 0.45x / 0.40x / 0.36x`.
- **Flanged Beams (Cl. 5.2.1.2(a) Eq. 5.1–5.3 p. 37 & Cl. 6.1.2.4(d) Eq. 6.17–6.18 pp. 47–48)**:
  - Effective flange width: `b_eff = sum(b_eff,i) + b_w` (Eq. 5.1), `b_eff,i = min(0.2 b_i + 0.1 l_pi, 0.2 l_pi, b_i)` (Eq. 5.2–5.3).
  - Neutral axis below flange (`s > h_f`):
    - Eq. 6.18: `beta_f = 0.45 (h_f / d) (1 - b_w / b) (1 - h_f / (2d)) + K' (b_w / b)`
    - Eq. 6.17 (when `M <= beta_f f_cu b d^2`, redist `<= 10%`, `k_2 d > h_f`): `A_s = (M + k_1 f_cu b_w d (k_2 d - h_f)) / (0.87 f_y (d - 0.5 h_f))` where `(k_1, k_2) = (0.10, 0.45)` for `f_cu <= 45`, `(0.072, 0.32)` for `45 < f_cu <= 70`, `(0.054, 0.24)` for `70 < f_cu <= 100`.
- **Shear Design (Cl. 6.1.2.5, Eq. 6.19, Table 6.2 & Table 6.3, pp. 48–49)**:
  - Eq. 6.19: `v = V / (b_v d) <= min(0.8 * sqrt(f_cu), 7.0 N/mm²)`
  - Table 6.3 formula for `v_c`: `v_c = (0.79 / 1.25) * (100 A_s / (b_v d))^(1/3) * (400 / d)^(1/4) * (f_cu / 25)^(1/3)` where:
    - Note 1: `gamma_m = 1.25`. Note 2 limits `100 A_s / (b_v d)` to at most 3.0. The first tabulated row is labelled `≤ 0.15`; distinguish using this row from evaluating the expression. Use longitudinal tension steel continuing at least `d` beyond the section, subject to the support anchorage provisions of Cl. 6.1.2.5(c).
    - Note 2: `(400 / d)^(1/4)` (d in mm) is at least 0.67 without shear reinforcement; use a floor of 1.0 only with minimum links in accordance with Table 6.2 Note 2. Verify the provision before crediting it.
    - Note 3: above 25 N/mm² the table values may be multiplied by `(min(f_cu,80) / 25)^(1/3)`. Otherwise use the base table (no high-strength increase). The cap is **80**, not 40 N/mm². [BD original, printed p.49 / PDF p.63](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63).
  - Table 6.2 shear links (`v_r = 0.4` for `f_cu <= 40`; `v_r = 0.4 * (min(f_cu, 80) / 40)^(2/3)` for `f_cu > 40`):
    - `v < 0.5 v_c`: nominal links may be omitted in minor members (provide min links in structural beams)
    - `0.5 v_c <= v < v_c + v_r`: minimum links `A_sv / s_v >= v_r b_v / (0.87 f_yv)`
    - `v_c + v_r <= v <= min(0.8 sqrt(f_cu), 7.0)`: design links `A_sv / s_v >= b_v (v - v_c) / (0.87 f_yv)`
  - Max link spacing along beam: `0.75 d` (Cl. 6.1.2.5(d)).

## Section 6.1.3 & 6.1.5: Slabs (pp. 52–75)

- **One-way Continuous Slabs (Cl. 6.1.3.2(c)–(d), Table 6.4, pp. 52–53)**: Single-load-case conditions: bay area > 30 m², `Q_k / G_k <= 1.25`, `Q_k <= 5 kN/m²` (excl. partitions).
- **Two-way Simply Supported Slabs (Cl. 6.1.3.2(e), Eq. 6.26–6.27, Table 6.5, p. 54)**:
  - `alpha_sx = (l_y/l_x)^4 / (8 * (1 + (l_y/l_x)^4))`; `alpha_sy = (l_y/l_x)^2 / (8 * (1 + (l_y/l_x)^4))`
- **Two-way Restrained Slabs with Torsion at Corners (Cl. 6.1.3.2(f), Eq. 6.28–6.29, Table 6.6–6.7, pp. 55–59)**:
  - Eq. 6.28: `m_sx = beta_sx n l_x^2`; Eq. 6.29: `m_sy = beta_sy n l_x^2`
- **Solid Slab Shear**: Table 6.8 (p. 60). **Flat Slabs**: Cl. 6.1.5, Table 6.10 (p. 68).

## Section 6.2.1: Columns (pp. 76–85)

- **Short vs Slender (Cl. 6.2.1.1(b), p. 76)**: Short if both `l_ex/h` and `l_ey/b` are `< 15` (braced) or `< 10` (unbraced).
- **Effective Height (Cl. 6.2.1.1(e), Eq. 6.46, Table 6.11 braced & Table 6.12 unbraced, p. 77)**: `l_e = beta l_o`.
- **Slenderness Limit (Cl. 6.2.1.1(f)–(g), Eq. 6.47, p. 77)**: `l_o <= 60 b`; cantilever/unbraced `l_o <= min(100 b^2 / h, 60 b)`.
- **Minimum Eccentricity (Cl. 6.2.1.2(d), p. 78)**: `e_min = min(0.05 h, 20 mm)`.
- **Slender Column Additional Moment (Cl. 6.2.1.3, Eq. 6.48–6.53, Table 6.13, pp. 78–79)**:
  - Eq. 6.48: `a_u = beta_a K h`
  - Eq. 6.49: `K = (N_uz - N) / (N_uz - N_bal) <= 1.0`, `N_bal = 0.25 f_cu b d`
  - Eq. 6.50: `N_uz = 0.45 f_cu A_nc + 0.87 f_y A_sc`
  - Eq. 6.51: `beta_a = (1 / 2000) * (l_e / b)^2`
  - Eq. 6.52: `M_add = N a_u`
  - Eq. 6.53: `M_i = max(0.4 M_1 + 0.6 M_2, 0.4 M_2)`
  - Design moment = `max(M_2, M_i + M_add, M_1 + M_add / 2, e_min * N)`.
- **Short Column Axial & Biaxial Bending (Cl. 6.2.1.4, Eq. 6.55–6.58, Table 6.14, pp. 82–84)**:
  - Eq. 6.55 (axial only): `N = 0.4 f_cu A_c + 0.75 A_sc f_y`
  - Eq. 6.56 (symmetrical beams <= 15% span diff): `N = 0.35 f_cu A_c + 0.67 A_sc f_y`
  - Eq. 6.57–6.58 (biaxial): `M_x' = M_x + beta (h'/b') M_y` when `M_x/h' >= M_y/b'`, else `M_y' = M_y + beta (b'/h') M_x`, `beta` from Table 6.14.
- **Circular Column Shear (Cl. 6.2.1.4(e)(iii)-(iv), Eq. 6.58a–6.58c, pp. 84–85)**.

## Section 6.2.2: Walls — verified primary module locators

Use the [official BD 2020 Edition PDF](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf) and check the [live BD index and amendment links](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html). The inspected base PDF has 212 pages; the body locators below have a +14 PDF offset. Section 6.2.2 extends to **printed p.90 / PDF p.104**, not only pp.86–89.

- **Definitions (Cl.1.4.4, printed p.3 / PDF p.17)**: stocky if `l_e/h <= 15` (braced) or `<= 10` (unbraced), otherwise slender; `h` here is thickness. A reinforced wall must meet Cl.9.6.1–9.6.4 minimum reinforcement. Plain-wall reinforcement is ignored for strength. The definition of wall uses length **greater than** four times thickness; Cl.9.6.1 uses length/thickness **4 or more** for its detailing scope. Preserve this wording distinction rather than silently inventing one universal boundary.
- **Coexistent force cases (Cl.5.1.3.3, printed p.36 / PDF p.50)**: check max/min axial load with coexistent moment, max moment with coexistent axial load and any more critical coexistent case. Do not independently combine unrelated maxima.
- **Global effects (Cl.5.1.4, printed p.36 / PDF p.50; Cl.5.3 and Cl.5.4, printed p.43 / PDF p.57)**: imperfections, second-order effects and shear-wall global analysis. Cl.5.4 requires load eccentricity, shear-centre and wall interaction/asymmetry effects and combined axial/shear effects; a local section check is not a global stability check.
- **Structural stability (Cl.6.2.2.1(a)–(d), printed p.86 / PDF p.100)**: lateral-support force is the sum of static reactions to the applied design ultimate horizontal forces at the support and `2.5%` of the design ultimate vertical load carried there. Preserve Cl.6.2.2.1(a)'s exception for elements providing overall stability; do not add 2.5% blindly to global loads. Verify rotational restraint under (d).
- **Reinforced-wall axial force, effective height and moments (Cl.6.2.2.2(a)–(d), printed p.86 / PDF p.100)**: monolithic walls follow column effective-height procedure for out-of-plane bending; simply-supported construction follows plain-wall rules. Cl.(c) requires transverse eccentricity `>= min(h/20, 20 mm)` **except short braced walls loaded almost symmetrically**. Define in-plane/out-of-plane axes explicitly.
- **Tension and stocky walls (Cl.6.2.2.2(e)–(f), printed p.87 / PDF p.101)**: tension regions need two reinforcement layers with Cl.8.2/9.6 spacing. Eq.6.59 `n_w <= 0.35 f_cu A_c + 0.67 A_sc f_y` is restricted to stocky braced walls supporting approximately symmetrical slab arrangements, uniformly distributed imposed loading and adjacent spans differing by no more than 15%; it is not a generic combined N–M resistance. Cl.(f)(ii)–(iv) separately covers transverse, in-plane and significant combined moments, including pointwise checks under (iv).
- **Slender reinforced walls (Cl.6.2.2.2(g)(i)–(iii), printed pp.87–88 / PDF pp.101–102)**: combine in-plane/transverse effects and design each unit length as a slender column under the cited column procedure. Maximum `l_e/h` in Table 6.15 (printed p.88 / PDF p.102): braced with <1% steel 40, braced with >=1% 45, unbraced 30. Double additional moments only for **one central reinforcement layer** under (iii); do not double all moments.
- **Column procedure used by wall rules**: Cl.6.2.1.1(e), Eq.6.46, Tables 6.11–6.12 (printed p.77 / PDF p.91); Cl.6.2.1.3(a), Eqns 6.48–6.53 and Table 6.13 (printed pp.78–79 / PDF pp.92–93); Cl.6.2.1.4 begins at printed p.83 / PDF p.97, with Table 6.14 at printed p.84 / PDF p.98. Preserve end conditions, moment signs, axis dimensions and method guards.
- **Plain walls (Cl.6.2.2.3, printed pp.88–90 / PDF pp.102–104)**: keep separate from reinforced-wall design. Cl.(e) literally says transverse eccentricity “not less than h/20 or 20 mm”; it does **not** include the explicit “if less” qualification of reinforced-wall Cl.6.2.2.2(c). Do not assert the same `min` formula for both without a documented interpretation. Eqns 6.60–6.63 are at printed p.89 / PDF p.103. Plain-wall shear screening Cl.(r) is at printed p.90 / PDF p.104 and must not be used as a general reinforced-wall shear capacity.
- **General detailing applicability (Cl.9.1, printed p.135 / PDF p.149)**: Cl.9.9 need not apply to members not contributing to lateral resistance or walls for single-storey structures. Cl.9.6.1 (printed p.143 / PDF p.157) applies to reinforced walls of length/thickness >=4; predominantly out-of-plane bending follows slab detailing Cl.9.3.
- **Wall reinforcement (Cl.9.6.2–9.6.5, printed p.144 / PDF p.158)**: vertical minimum 0.4%, maximum 4% (doubled at laps), vertical spacing `<= min(3h, 400 mm)`. Where minimum vertical steel controls, locate half at each face. Apply horizontal steel and through-thickness link provisions with the precise compression-steel <=2% / >2% guards in Cl.9.6.3/9.6.4; do not substitute beam Table 9.1 minima. Cl.9.6.5 is for plain walls.
- **Wall ductility (Cl.9.9.3.1, printed p.152 / PDF p.166; Cl.9.9.3.2–9.9.3.5, printed p.153 / PDF p.167; Fig.9.11, printed p.154 / PDF p.168)**: verify critical-zone extent, boundary element geometry and reinforcement. Eq.9.8 is `N_cr = N/(0.45 f_cu A_c) <= 0.75` with **N=1.4G_k+1.6Q_k**, not an arbitrary wind combination. Select boundary type using 0.38/0.75 thresholds and zone/storey location only within its applicability scope.

For explanatory wall examples and independently checked comparison cases, read `ha-rc-manual-2013.md`. The September 2013 manual is secondary; particularly its Appendix G analytical/modified-ACI shear methods must never be cited as BD wall shear equations.

## Section 6.3: Torsion (pp. 90–92) & Section 6.6: Staircases (p. 96) & Section 6.9: Strut-and-Tie (Apr 2024 Amend.)

- **Torsion (Cl. 6.3.3–6.3.6, Eq. 6.65–6.66, Table 6.17–6.18)**: `v_t = 2T / (h_min^2 * (h_max - h_min / 3))`; `v + v_t <= v_tu`.
- **Staircases (Cl. 6.6.1–6.6.2, Eq. 6.70, p. 96)**:
  - Eq. 6.70 (monolithic without stringer beams): `l_eff = l_a + 0.5 * (min(l_b1, 1.8) + min(l_b2, 1.8))` (metres).
  - **Simply supported**, without stringers (Cl. 6.6.1.3): horizontal effective span is the lesser of distance between support centre-lines and clear horizontal face-to-face distance plus effective depth. Do not apply monolithic Eq. 6.70 to this case. Under Cl. 6.6.1.1 distribute ultimate loads over plan; distinguish structural waist self-weight per sloping area from total weight per plan area. [Concrete Code, printed p.96 / PDF p.110](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=110).
  - Depth (Cl. 6.6.1.4): minimum waist thickness perpendicular to soffit.
  - Deflection bonus (Cl. 6.6.2.1): If flight occupies `>= 60%` of span, permissible span/effective depth ratio may be increased by `15%`.
- **Strut-and-Tie System (Cl. 6.9, Fig. 6.21–6.25)**: Added in **April 2024 Amendment**.

## Section 7: Serviceability Limit States (pp. 102–115) & Section 9: Detailing (pp. 135–155)

- **Crack Width (Cl. 7.2.3, Table 7.1, Eq. 7.1–7.2(a), pp. 103–105)**: `w = 3 a_cr eps_m / (1 + 2(a_cr - c_min)/(h - x))`.
- **Deflection Deemed-to-Satisfy (Cl. 7.3.4, Table 7.3–7.5, pp. 107–108)**:
  - Table 7.3 Basic `l/d`: Cantilever `7` (flanged `5.5`), Simply-supported `20` (`16`), Continuous `26` (`21`), End span `23` (`18.5`). Long span `> 10 m`: multiply by `10 / span` (Cl. 7.3.4.3).
  - Table 7.4 Tension modification factor: `MF_t = min(0.55 + (477 - f_s) / (120 * (0.9 + M / (b d^2))), 2.0)` where `f_s = (2/3) f_y (A_s,req / A_s,prov) (1 / beta_b)`.
  - Table 7.5 Compression modification factor: `MF_c = min(1 + (100 A_s',prov / (b d)) / (3 + 100 A_s',prov / (b d)), 1.5)`.
- **Minimum Steel Percentages (Cl. 9.2.1.1, Table 9.1, p. 136)**: Rectangular flexure (`f_y = 500`): `0.13 * alpha_min %` of `bh` where `alpha_min = max(40 f_cu^(2/3) / f_y, 1.0)`.
- **Ductility Amendments**: Beam links `Cl. 9.9.1.3(b)` Fig. 9.6a (**Jun 2023 Amend.**); Column confinement `Fig. 9.5(g)–(i)` (**Apr 2024 Amend.**).
