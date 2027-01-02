# HK BD CoP Dead & Imposed Loads 2011 (2021 Ed.) & CoP on Wind Effects 2019

## CoP for Dead and Imposed Loads 2011 (2021 Edition)

### Dead Loads (Section 2 & Appendix A)
- Reinforced / prestressed concrete unit weight: `24.5 kN/m³` (Appendix A, p. 20).
- Plain concrete (normal weight aggregate): `23.6 kN/m³`; Cement mortar: `23 kN/m³`.
- All values in the Code are characteristic (unfactored) loads (`Cl. 1.1.3`).

### Typical Imposed Floor Loads (Section 3.2, Tables 3.1 & 3.2); Stairs (Section 3.5, Table 3.9)
- **Stairs, landings and corridors** are Class 8, not a fixed Class 1/2 floor value. DIL 2011 (2021 Ed.) Cl. 3.5, [Table 3.9 (continued), printed p.13 / PDF p.17](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=17): distributed `qk` follows the floors served, not less than 3.0 or more than 5.0 kPa in this row; concentrated `Qk=4.5 kN`. The `1.0 at 1 m centres` entry belongs to maintenance catwalks, not stairs. Consider separately under Cl. 3.1.3–3.1.6 and govern by adverse effect; also account for intended use/higher anticipated actions under Cl. 3.1.1–3.1.2. Do not certify a UDL-only example as satisfying both load cases.
- **Class 1 (Domestic / Residential)**: Floors `2.0 kPa` (`Q_k = 2.0 kN`), Balconies `3.0 kPa`.
- **Class 2 (Office / General Commercial)**: General offices `3.0 kPa` (`Q_k = 4.5 kN`).
- **Class 3 (Assembly / Retail / Public)**: Retail shops `4.0 kPa`, Public assembly areas `4.0–5.0 kPa`.
- **Class 4–5 (Plant Rooms / Storage / Industrial)**: Plant rooms `7.5 kPa` (or actual equipment load), Light workshops `5.0 kPa`.
- **Partitions not indicated on plan (Cl. 3.6)**: Minimum `1.0 kPa` uniformly distributed for offices, or calculated per partition weight.
- **Reduction of Distributed Imposed Loads (Cl. 3.7, Tables 3.10–3.12)**: Reduction based on tributary area (beams) or number of storeys carried (columns/walls).
- **Protective Barriers (Cl. 3.8, Table 3.13)**: Horizontal line loads on parapets/balustrades (e.g. `0.75 kN/m` domestic, `1.5 kN/m` public/stairs, `3.0 kN/m` crowded assembly).

## CoP on Wind Effects in Hong Kong 2019 (incl. Dec 2023 Amendments)

- **Along-wind Load per Unit Height (Cl. 2.2.1, Equation 2-1)**:
  - `W_z = Q_z * C_f * S_(q,z) * B`
  - `Q_z`: Wind reference pressure adjusted for sheltering (`Cl. 3.3`), topography (`Cl. 3.4`), and directionality (`Cl. 3.1–3.2`).
  - `C_f`: Force coefficient (`Section 4.2`).
  - `S_(q,z)`: Size and dynamic factor (`Section 5.2`).
  - `B`: Breadth of building perpendicular to wind.
- **Variable Torsional Moment (Cl. 2.2.2)**: Offset `W_z` from geometric centre of area by horizontal eccentricity `e = ±0.05 B`.
- **Across-wind & Combined Load Cases**: Section 2.2.3–2.2.4; Cladding pressure coefficients Section 4.3.
