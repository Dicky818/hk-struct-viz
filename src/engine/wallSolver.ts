export interface WallInputs {
  heightM: number;
  lengthM: number;
  thicknessMm: number;
  topHkN: number;
  udlKNm: number;
  topNkN: number;
  includeSelfWeight: boolean;
  gammaG: number;
}

/** Full section actions; z above base, +N compression. Top is just BELOW applied loads. */
export interface WallStation { zM: number; nKN: number; vKN: number; mKNm: number; }
export interface WallMomentCandidate {
  kind: 'BASE' | 'TOP' | 'INTERIOR_V_ZERO';
  caseId: 'LC-1';
  station: WallStation;
}
export interface WallMomentEnvelope {
  /** Analytic candidates, never inferred from just endpoints or plotting-grid maxima. */
  candidates: WallMomentCandidate[];
  maxAbsMomentKNm: number;
  governing: WallMomentCandidate[];
  /** For this no-tip-moment model, constant M is possible only when P=q=0. */
  allHeights: boolean;
  tieToleranceKNm: number;
}
export interface WallCopSource {
  codeId: string; codeTitle: string; section: string; clause: string;
  printedPage: number; pdfPage: number; applicabilityGuard: string;
}
export interface WallGeometryCheck {
  lengthThicknessRatio: number | null;
  minimumExclusive: 4;
  status: 'APPLICABLE' | 'NOT_WALL' | 'INVALID_GEOMETRY';
  copSource: WallCopSource;
  note: string;
}
export interface WallTraceableStep {
  stepId: string; title: string; symbol: string; value: number | string; unit: string;
  formulaLatex: string; substitutionLatex: string; status: 'INFO' | 'WARN';
  sourceKind: 'INPUT' | 'MECHANICS' | 'COP'; copSource?: WallCopSource; note: string;
}
export interface WallResult {
  valid: boolean; errors: string[]; stations: WallStation[];
  base: WallStation | null; top: WallStation | null;
  momentEnvelope: WallMomentEnvelope | null;
  areaM2: number; weightKNm: number;
  geometryCheck: WallGeometryCheck;
  steps: WallTraceableStep[];
  scope: string[];
}

export const DEFAULT_WALL: WallInputs = {
  heightM: 6, lengthM: 3, thicknessMm: 250, topHkN: 120,
  udlKNm: 10, topNkN: 600, includeSelfWeight: true, gammaG: 1.4,
};

// Primary source: BD Concrete CoP 2013 (2020 Edition). Independently checked against
// February 2022, June 2023 and April 2024 amendments: these clauses unchanged.
// February 2022 adds 6.2.3 plain concrete linings, NOT a clause 6.2.2.4.
const source = (section: string, clause: string, printedPage: number, applicabilityGuard: string): WallCopSource => ({
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition; 2022/2023/2024 amendments reviewed)',
  section, clause, printedPage, pdfPage: printedPage + 14, applicabilityGuard,
});
const WALL_DEFINITION = source('Section 1: General', '1.4.4', 3, 'Vertical wall member with length strictly greater than four times thickness.');
const IN_PLANE_STATICS = source('Section 6: Ultimate limit states', '6.2.2.2(d)', 86, 'Single isolated wall; prescribed horizontal actions; in-plane first-order moments only.');
const GLOBAL_ALLOCATION = source('Section 5: Structural analysis', '5.4', 43, 'Structural shear-wall loads require global allocation before using this isolated-wall engine.');
const DENSITY_KNM3 = 24.5; // User-specified characteristic gravity density, NOT a stiffness/material-strength parameter.
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const scope = (): string[] => [
  'Fixed-base, free-top, solid rectangular isolated prismatic wall; full-section in-plane first-order actions only.',
  'Signed top horizontal/axial actions and lateral UDL are already factored; gammaG applies once only to characteristic self-weight. No floor actions.',
  'Cl.5.4: building shear-wall loads require global analysis of eccentricity, wall interaction and asymmetry. Supplied loads must already be allocated to this wall.',
  'No global capacity PASS: axial-flexure/shear capacity, full reinforcement design, transverse stability, second-order effects, foundation restraint and sway are not checked.',
  'Cl.6.2.2.3(r) is a plain-wall shear-check exemption, not an RC wall capacity limit; concrete grade and plain-wall applicability are missing, so it is not evaluated.',
];

function validate(inputs: WallInputs): { errors: string[]; geometryCheck: WallGeometryCheck; areaM2: number; weightKNm: number } {
  const errors: string[] = [];
  const i = inputs ?? ({} as WallInputs);
  const geometryKeys = ['heightM', 'lengthM', 'thicknessMm'] as const;
  for (const key of geometryKeys) if (!finite(i[key]) || i[key] <= 0) errors.push(`${key} must be finite and greater than zero.`);
  for (const key of ['topHkN', 'udlKNm', 'topNkN'] as const) if (!finite(i[key])) errors.push(`${key} must be explicitly provided as a finite signed number.`);
  if (!finite(i.gammaG) || i.gammaG < 0) errors.push('gammaG must be finite and non-negative.');
  if (typeof i.includeSelfWeight !== 'boolean') errors.push('includeSelfWeight must be explicitly true or false.');
  const geometryValid = geometryKeys.every(key => finite(i[key]) && i[key] > 0);
  const ratio = geometryValid ? i.lengthM / (i.thicknessMm / 1000) : null;
  const area = geometryValid ? i.lengthM * (i.thicknessMm / 1000) : 0;
  const weight = DENSITY_KNM3 * area;
  const usable = ratio !== null && finite(ratio) && finite(area) && finite(weight) && area > 0 && weight > 0;
  const geometryCheck: WallGeometryCheck = {
    lengthThicknessRatio: usable ? ratio : null, minimumExclusive: 4,
    status: !usable ? 'INVALID_GEOMETRY' : ratio > 4 ? 'APPLICABLE' : 'NOT_WALL',
    copSource: { ...WALL_DEFINITION },
    note: 'Cl.1.4.4 (p.3/PDF17) and 5.2.1.1(e) (p.36/PDF50): L/t > 4. At 4, column analysis boundary. Cl.9.6.1 detailing says 4 or more but does not replace this strict analysis definition; reinforcement suitability is not assessed.',
  };
  if (geometryValid && !usable) errors.push('Geometry-derived area, density line weight or L/t is outside finite positive numerical range.');
  if (geometryCheck.status === 'NOT_WALL') errors.push('Not a wall under Cl.1.4.4 / 5.2.1.1(e): length/thickness must be strictly greater than 4.');
  return { errors, geometryCheck, areaM2: usable ? area : 0, weightKNm: usable ? weight : 0 };
}

function calculate(i: WallInputs, zM: number, weightKNm: number): WallStation {
  const x = i.heightM - zM;
  return {
    zM,
    nKN: i.topNkN + (i.includeSelfWeight ? i.gammaG * weightKNm * x : 0),
    vKN: i.topHkN + i.udlKNm * x,
    mKNm: i.topHkN * x + (i.udlKNm * x) * x / 2,
  };
}
const finiteStation = (s: WallStation): boolean => Object.values(s).every(finite);

/** No silent defaults/clamping: invalid/non-wall input or out-of-domain station throws. */
export function wallStation(inputs: WallInputs, zM: number): WallStation {
  const checked = validate(inputs);
  if (checked.errors.length) throw new RangeError(checked.errors.join(' '));
  if (!finite(zM) || zM < 0 || zM > inputs.heightM) throw new RangeError('zM must be finite and within [0, heightM].');
  const s = calculate(inputs, zM, checked.weightKNm);
  if (!finiteStation(s)) throw new RangeError('Wall station actions exceed finite numerical range.');
  return s;
}

/** Closed-form equilibrium, not a stiffness/FEA or section-capacity solver. */
export function analyzeWall(inputs: WallInputs): WallResult {
  const checked = validate(inputs);
  const result: WallResult = {
    valid: false, ...checked, stations: [], base: null, top: null, momentEnvelope: null, steps: [], scope: scope(),
  };
  result.steps.push({
    stepId: 'wall-applicability', title: 'Wall analysis geometry applicability', symbol: 'L/t',
    value: checked.geometryCheck.lengthThicknessRatio ?? 'invalid', unit: '—',
    formulaLatex: 'L/t > 4',
    substitutionLatex: `${inputs?.lengthM}/(${inputs?.thicknessMm}/1000) > 4`,
    status: checked.geometryCheck.status === 'APPLICABLE' ? 'INFO' : 'WARN',
    sourceKind: 'COP', copSource: { ...WALL_DEFINITION }, note: checked.geometryCheck.note,
  });
  if (checked.errors.length) return result;
  // Scope is a prerequisite, not a capacity conclusion appended after the arithmetic.
  result.steps.push({ stepId: 'wall-global-allocation', title: 'Prescribed wall demand is not global load allocation', symbol: 'scope', value: 'Not assessed', unit: '—', formulaLatex: '\\text{Global structural analysis required for allocation}', substitutionLatex: '\\text{Already-allocated input actions only}', status: 'WARN', sourceKind: 'COP', copSource: { ...GLOBAL_ALLOCATION }, note: result.scope[2] });
  const zs = new Set<number>(Array.from({ length: 41 }, (_, k) => inputs.heightM * (k / 40)));
  // Include interior V=0 (moment extremum) and M=0 to preserve signed cancellation.
  if (inputs.udlKNm !== 0) {
    for (const x of [-inputs.topHkN / inputs.udlKNm, -2 * (inputs.topHkN / inputs.udlKNm)]) {
      const z = inputs.heightM - x;
      if (finite(z) && z > 0 && z < inputs.heightM) zs.add(z);
    }
  }
  const stations = [...zs].sort((a, b) => a - b).map(z => calculate(inputs, z, checked.weightKNm));
  if (!stations.every(finiteStation)) {
    result.errors.push('Wall actions exceed finite numerical range.');
    return result;
  }
  result.valid = true;
  result.stations = stations;
  result.base = stations[0];
  result.top = stations[stations.length - 1];
  const candidates: WallMomentCandidate[] = [
    { kind: 'BASE', caseId: 'LC-1', station: result.base },
    { kind: 'TOP', caseId: 'LC-1', station: result.top },
  ];
  const criticalZM = inputs.udlKNm === 0 ? null : inputs.heightM + inputs.topHkN / inputs.udlKNm;
  if (criticalZM !== null && finite(criticalZM) && criticalZM > 0 && criticalZM < inputs.heightM) {
    candidates.push({ kind: 'INTERIOR_V_ZERO', caseId: 'LC-1', station: stations.find(s => s.zM === criticalZM)! });
  }
  const maxAbsMomentKNm = Math.max(...candidates.map(c => Math.abs(c.station.mKNm)));
  // Only numerical round-off ties: no display rounding or engineering demand tolerance.
  const tieToleranceKNm = 32 * Number.EPSILON * maxAbsMomentKNm;
  result.momentEnvelope = {
    candidates, maxAbsMomentKNm, tieToleranceKNm,
    governing: candidates.filter(c => maxAbsMomentKNm - Math.abs(c.station.mKNm) <= tieToleranceKNm),
    allHeights: inputs.topHkN === 0 && inputs.udlKNm === 0,
  };
  const base = result.base;
  const step = (stepId: string, title: string, symbol: string, value: number | string, unit: string, formulaLatex: string, substitutionLatex: string, note: string, copSource?: WallCopSource): WallTraceableStep => ({
    stepId, title, symbol, value, unit, formulaLatex, substitutionLatex, status: 'INFO', sourceKind: 'MECHANICS', note, copSource,
  });
  result.steps.push(
    step('wall-area', 'Full rectangular section area', 'A', checked.areaM2, 'm²', 'A=L(t/1000)', `${inputs.lengthM}(${inputs.thicknessMm}/1000)`, 'Input geometry; mm to m conversion.'),
    step('wall-weight', 'Characteristic gravity line weight (irrespective of toggle)', 'w_k', checked.weightKNm, 'kN/m', 'w_k=24.5A', `24.5(${checked.areaM2})`, '24.5 kN/m³ is the supplied characteristic gravity density only; not concrete grade or stiffness.'),
    step('wall-base-n', 'Base axial action (+compression)', 'N(0)', base.nKN, 'kN', 'N(z)=N_{top}+I_G\\gamma_G w_k(H-z)', `${inputs.topNkN}+${inputs.includeSelfWeight ? 1 : 0}(${inputs.gammaG})(${checked.weightKNm})(${inputs.heightM})`, 'Derived vertical equilibrium. Top N already factored; no floor actions; gravity factor applied once.'),
    step('wall-base-v', 'Base signed in-plane shear', 'V(0)', base.vKN, 'kN', 'V(z)=P+q(H-z)', `${inputs.topHkN}+${inputs.udlKNm}(${inputs.heightM})`, 'Derived horizontal equilibrium; signed project convention, not a capacity formula.'),
    step('wall-base-m', 'Base signed in-plane moment', 'M(0)', base.mKNm, 'kN·m', 'M(z)=P(H-z)+q(H-z)^2/2', `${inputs.topHkN}(${inputs.heightM})+${inputs.udlKNm}(${inputs.heightM})^2/2`, 'Derived moment equilibrium; Cl.6.2.2.2(d) permits statics for a single wall. No numbered CoP equation is claimed.', { ...IN_PLANE_STATICS }),
    step('wall-moment-candidates', 'Analytic moment candidates in LC-1', 'z_c', candidates.map(c => c.station.zM).join(', '), 'm', '\\frac{dM}{dz}=-V;\\quad z_c=H+P/q\\ (q\\ne0);\\quad 0<z_c<H', `H=${inputs.heightM};\\ P=${inputs.topHkN};\\ q=${inputs.udlKNm};\\ z_c=${criticalZM ?? '\\text{none: q=0}'}`, 'Evaluate BASE, TOP and an admissible interior V=0. Interior M=0 is retained for diagrams but cannot exceed a nonzero |M| maximum. Analytic equilibrium, not a new CoP equation.'),
    step('wall-governing-moment', 'Maximum absolute moment with signed coexistent actions', '|M|_{max}', maxAbsMomentKNm, 'kN·m', '|M|_{max}=\\max_{c}|M(z_c)|', `\\max(${candidates.map(c => Math.abs(c.station.mKNm)).join(',')})=${maxAbsMomentKNm}`, result.momentEnvelope.allHeights ? 'LC-1: P=q=0; M=0 at ALL heights. Endpoints are representative, not unique controlling sections.' : `LC-1 governing: ${result.momentEnvelope.governing.map(c => `${c.kind} z=${c.station.zM} m; N=${c.station.nKN} kN; V=${c.station.vKN} kN; M=${c.station.mKNm} kN·m`).join(' | ')}. Ties use only 32 epsilon relative numerical round-off; never rounded display values.`),
  );
  return result;
}
