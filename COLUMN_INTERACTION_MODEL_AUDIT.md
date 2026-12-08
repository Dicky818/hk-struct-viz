# Column interaction capacity: verified provenance and implemented model

The implementation is a numerical strain-compatible section model using the optional uniform rectangular concrete stress block. It is not an exact continuum solution or a nonlinear concrete fibre model. No single interaction-integration or directional demand/capacity equation is prescribed on printed page 83. The model's equilibrium expression is an implementation formula grounded in the assumptions below. [1]

## Exact official sources

The reference is the official *Code of Practice for Structural Use of Concrete 2013, 2020 Edition*. Its SHA-256 is `2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664`. Printed pages differ from PDF viewer pages by 14 in the relevant portion: printed 21, 45, 46, 83 and 84 are PDF pages 35, 59, 60, 97 and 98. Figure 6.1 was also visually inspected. [1]

Clause 6.2.1.4(a), printed p.83 / PDF p.97, adopts the beam section-analysis assumptions of Cl. 6.1.2.4(a). Clause 6.1.2.4(a)(i), printed p.45 / PDF p.59, requires plane sections to remain plane. Items (ii)–(iv), printed p.46 / PDF p.60, permit either the Fig. 3.8 concrete design stress-strain curve with gamma_m=1.5 or the simplified Fig. 6.1 block, ignore concrete tensile strength, and use the Fig. 3.9 reinforcement curve with gamma_m=1.15. Clause 3.2.4 and Cl. 3.2.6 with Fig. 3.9, printed p.21 / PDF p.35, give Es=200 kN/mm² and the steel design curve. Figure 3.8 and Cl. 3.1.10 are on printed p.20 / PDF p.34, but this implementation does not integrate that nonlinear concrete curve. [1]

Figure 6.1 on printed p.46 / PDF p.60 supplies block intensity 0.67*fcu/gamma_m, block depth 0.90x for fcu<=45, 0.80x for 45<fcu<=70 and 0.72x for 70<fcu<=100. Its ultimate concrete strain is 0.0035 through C60 and 0.0035-0.00006*sqrt(fcu-60) above C60. These existing material constants were verified and retained. [1]

Clause 6.2.1.4(d), printed p.83 / PDF p.97, explicitly offers Eq. 6.57–6.58 for symmetrically reinforced rectangular sections **in the absence of more rigorous calculations** under Cl. 6.1.2.4(a). Table 6.14 and Fig. 6.18 are on printed p.84 / PDF p.98. This simplified option is distinct from the numerical model; the application's uniaxial capacities used with it are themselves supplied by the numerical block model. It is not an independently verified benchmark of the model and does not apply to circular sections. [1]

The official amendments of February 2022, June 2023 and April 2024 were downloaded and read in full. None revises Cl. 6.2.1.4(a)/(d), Cl. 6.1.2.4(a), Fig. 6.1, Cl. 3.2.4 or the Fig. 3.9 reinforcement constitutive curve. The February 2022 addition of Cl. 6.2.3 and Fig. 6.18b concerns **plain concrete linings**, not this reinforced-column interaction model. June 2023 changes mechanical couplers and beam ductility links. April 2024 adds Fig. 3.9a for mechanical-coupler permanent elongation, not a replacement Fig. 3.9 steel stress-strain curve; it also adds strut-and-tie provisions and transverse column reinforcement details. Those provisions must not be misrepresented as amendments to the interaction constitutive algorithm. [2] [3] [4]

## Implemented section calculation

`buildSectionPolygon` represents a rectangle exactly and a circle by an area-preserving regular 48-gon. `evalSectionState` projects the polygon on u=[sin(alpha),cos(alpha)], locates its extreme compression fibre and defines a uniform block of depth min(lambda*x,H). Half-plane clipping and the polygon shoelace area/centroid integrate that selected uniform stress block. Polygon area integration is analytic within the polygon geometry, but that does not make the engineering model exact.

Each reinforcement bar is a point at its centre. Steel strain is eps_cu*(1-d_i/x), and stress is clipped to +/-fy/1.15 with Es=200000 MPa. Concrete displaced by a bar is deducted if its centre lies inside the block. Thus the actual implementation sums fcd*A_block + sum((fs_i-fcd*I_i)*As_i), with the same net forces used for centroidal moments. The previous displayed integration expression omitted this displaced-concrete deduction and has been corrected. Alpha is a compression-normal angle; it is not the neutral-axis line angle.

At target N, `solveAtTargetN` uses bisection. `solveBiaxialCapacityAtN` samples compression-normal angles and locally refines the normal until the computed resistance moment vector follows the demand ray. DCR is the demand/resultant-resistance ratio at the same axial load. Values beyond model axial endpoints are flagged as overloads. The application stores legacy identifiers such as `dcrExact` and `col.exact.biaxial`; these identifiers were retained to avoid unrelated API changes, but user-facing labels now say numerical section/block model.

N-M curves use finite neutral-axis-depth samples. The oblique N-M curve holds the compression-normal angle fixed; its resistance moment direction can vary with N. The surface uses 20 axial rings and 32 angular samples, while the active constant-N contour uses a higher angular sample count. They are visualization meshes, not exact failure surfaces. The viewport overlay shows the limiting resistance state at the current N and demand direction, not the strain distribution under the applied demand.

## Capacity-related corrections and limitations

A convergence defect returned a new bracket midpoint after recognizing that the previous evaluated midpoint had met the axial tolerance. This could return a different, unevaluated state away from the target N. It now returns the actual evaluated converged depth/state. An independent rectangular-block check reconstructs axial force from the returned steel strains and neutral-axis depth; sampled surface rings are also checked against their target N.

A circular outline with finitely many bars is not continuously isotropic. The former N-My curve was copied from N-Mx, and the circular secondary DCR used one fixed uniaxial meridian regardless of demand direction. Both claims were removed: N-My is calculated at its actual compression-normal angle, and the circular secondary check repeats the computed directional numerical capacity, with no attribution to rectangular Eq. 6.57–6.58. A six-bar circular regression verifies that its meridians need not match.

Remaining limitations are exposed in the provenance note: equal-area 48-gon circle approximation, point-bar stress-block membership, finite curve/surface sampling, no confinement-strength enhancement and no independent nonlinear member second-order analysis. Bar-centre membership introduces small force discontinuities when the compression-block boundary crosses a bar; bisection and the local angular bracket are not a general proof of convergence or uniqueness for every admissible input. Current tests cover selected states, not all geometries or loading regimes. The circular SVG overlay uses a true circle and is therefore labelled schematic rather than identical to the 48-gon computation.

The Nuz value from Eq. 6.50 uses rounded 0.45 and 0.87 coefficients; the numerical model's uniform-compression endpoint uses 0.67/1.5 and 1/1.15. These are not identical. Conditional short-column expressions Eq. 6.55 and Eq. 6.56 are reference options, not universal axial truncations of the numerical interaction surface. No blanket replacement of the valid optional Fig. 6.1 block by Fig. 3.8 nonlinear concrete integration was warranted within this scoped audit. Engineering acceptance requires independent verification appropriate to the actual section and loads, not merely a passing model DCR.

## Regression checks

`src/engine/__tests__/columnInteractionProvenance.test.ts` covers the absence of a prescribed numerical interaction equation, an independently evaluated rectangular-block resistance state (within 0.5%), equilibrium of sampled constant-axial-force rings, and directional behaviour of a six-bar circular section. These examples are not a validation of every section or load state.

## References

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "Official BD Concrete Code 2013, 2020 Edition"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf "Official February 2022 amendments"
[3]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf "Official June 2023 amendments"
[4]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "Official April 2024 amendments"
