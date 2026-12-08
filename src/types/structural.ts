export type Language = 'zh-HK' | 'en';

export type ActiveElement = 'beam' | 'column' | 'slab';

export type BeamSupportType = 'simply-supported' | 'cantilever' | 'continuous';

export type SpanCount = 2 | 3 | 4 | 5;

export type ViewMode3D = 'rebar' | 'deformed' | 'heatmap';

export type ConcreteGrade = 30 | 35 | 40 | 45 | 50 | 60 | 70 | 80 | 90 | 100;

export type SteelGrade = '250' | '500B' | '500C';

/**
 * Full Hong Kong CS2:2012 / HKCP-2020 (CoP Concrete 2013, 2020 Ed., Cl. 3.2.1)
 * nominal reinforcing bar diameters (mm).
 */
export type HkBarDia = 6 | 8 | 10 | 12 | 16 | 20 | 25 | 32 | 40 | 50;

export type TdlShape = 'symmetric' | 'ascending' | 'descending';

export interface CopSourceRef {
  codeId: string;
  codeTitle: string;
  amendmentStatus: string;
  section: string;
  clause: string;
  equationNo?: string;
  tableOrFigure?: string;
  pdfPage: number;
  applicabilityGuard?: string;
}

export interface TraceableStep {
  stepId: string;
  category: 'LOAD' | 'FLEXURE' | 'SHEAR' | 'AXIAL' | 'SLS' | 'DETAILING';
  title: string;
  titleEn: string;
  symbol: string;
  value: number | string;
  unit: string;
  formulaLatex: string;
  substitutionLatex: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'INFO';
  note?: string;
  noteEn?: string;
  copSource: CopSourceRef;
}

export interface TraceableResultLike {
  overallStatus: 'PASS' | 'WARN' | 'FAIL';
  warnings: string[];
  warningsEn: string[];
  steps: TraceableStep[];
}

// ============================================================
// BEAM TYPES (v0.1.0 - v0.2.0)
// ============================================================

export interface BeamInputs {
  supportType: BeamSupportType;
  spanCount: SpanCount;        // Active when supportType === 'continuous' (2 to 5 spans)
  spanM: number;               // Length per span (m)
  widthMm: number;             // b (mm)
  depthMm: number;             // h (mm)
  coverMm: number;             // Nominal cover (mm)
  fcu: ConcreteGrade;          // Concrete grade (N/mm2)
  mainSteelGrade: SteelGrade;  // HKCP-2020 Table 3.3: 250 / 500B / 500C
  linkSteelGrade: SteelGrade;  // HKCP-2020 Table 3.3: 250 / 500B / 500C
  mainBarDia: HkBarDia;        // Main tension bar nominal size (mm)
  compBarDia: HkBarDia;        // Compression / hanger bar nominal size (mm)
  linkDia: HkBarDia;           // Shear link nominal size (mm)
  asProvMode: 'auto' | 'manual';
  mainBarCount: number;        // Used when asProvMode === 'manual'
  compBarCount: number;        // Used when asProvMode === 'manual'
  includeSelfWeight: boolean;
  // UDL (Uniformly Distributed Load)
  gkExtra: number;             // Additional UDL dead load (kN/m)
  qk: number;                  // UDL imposed load (kN/m)
  // TDL (Triangular Distributed Load per span)
  tdlShape: TdlShape;          // symmetric (0->peak->0), ascending (0->peak), descending (peak->0)
  tdlGkPeak: number;           // Peak TDL dead load (kN/m)
  tdlQkPeak: number;           // Peak TDL imposed load (kN/m)
  // Movable Point Load
  pointLoadGk: number;         // Point dead load (kN)
  pointLoadQk: number;         // Point imposed load (kN)
  pointLoadPosM: number;       // Distance from left end of beam (m)
  // Axial & Redistribution
  axialNk: number;             // Service axial load (+ compression, - tension) (kN)
  redistributionPct: number;   // Moment redistribution % (0 - 30)
}

export interface StationResult {
  x: number;                   // Position along total beam length (m)
  M: number;                   // Design ULS bending moment (kNm), + sagging, - hogging
  V: number;                   // Design ULS shear force (kN)
  N: number;                   // Design ULS axial force (kN)
  deltaMm: number;             // Estimated SLS elastic deflection (mm), + downward
  utilFlexure: number;         // |M| / Mu
  utilShear: number;           // v / v_max
}

export interface FlexureDesignOutput {
  M_kNm: number;
  K: number;
  K_prime: number;
  beta_b: number;
  z_mm: number;
  x_mm: number;
  x_over_d: number;
  As_req_mm2: number;
  As_prime_req_mm2: number;
  As_min_mm2: number;
  mode: 'singly_reinforced' | 'doubly_reinforced';
  barCount: number;
  compBarCount: number;
  As_prov_mm2: number;
  As_prime_prov_mm2: number;
  asProvOk: boolean;
  asPrimeProvOk: boolean;
  asProvRatio: number;
  mainBarLabel: string;
  compBarLabel: string;
  Mu_cap_kNm: number;
  compSteelYieldOk: boolean;
}

export interface ShearDesignOutput {
  V_max_kN: number;
  V_crit_kN: number;
  v_MPa: number;
  v_max_MPa: number;
  vc_MPa: number;
  vr_MPa: number;
  Asv_over_sv: number | null;
  sv_mm: number;
  linkLabel: string;
  status: 'NOMINAL_OR_NONE' | 'MIN_LINKS' | 'DESIGN_LINKS' | 'FAIL_WEB_CRUSHING';
}

export interface DeflectionCheckOutput {
  basicRatio: number;
  tensionMF: number;
  compMF: number;
  longSpanFactor: number;
  allowableRatio: number;
  actualRatio: number;
  fs_MPa: number;
  pass: boolean;
}

export interface BeamAnalysisResult extends TraceableResultLike {
  spanCount: number;
  totalLengthM: number;
  supportPositionsM: number[];
  pointLoadPosClampedM: number;
  d_mm: number;
  d_prime_mm: number;
  Ec_kNmm2: number;
  effectiveFy: 500 | 250;
  effectiveFyv: 500 | 250;
  selfWeight_kNm: number;
  wd_kNm: number;
  tdlPeakWd_kNm: number;
  Pd_kN: number;
  Nd_kN: number;
  reactions_kN: number[];
  maxSagging_kNm: number;
  maxHogging_kNm: number;
  maxShear_kN: number;
  maxDeflection_mm: number;
  governingMoment_kNm: number;
  axialIgnoreLimit_kN: number;
  axialIgnoredOk: boolean;
  stations: StationResult[];
  flexure: FlexureDesignOutput;
  shear: ShearDesignOutput;
  deflection: DeflectionCheckOutput;
}

// ============================================================
// COLUMN TYPES (v0.3.0 — HKCP-2020 Section 6.2.1 & 9.5 / 9.9.2)
// ============================================================

export type ColumnShape = 'rectangular' | 'circular';
export type ColumnBracing = 'braced' | 'unbraced';
export type ColumnEndCondition = 1 | 2 | 3 | 4;
export type CircularLinkType = 'circular-links' | 'spiral';
export type ColumnDiagramTab = 'nm-2d' | 'mxmy-slice' | 'surface-3d' | 'forces';

export interface ColumnLoadCase {
  id: string;
  name: string;
  enabled: boolean;
  /** Design ultimate axial force N (kN, + compression, - tension) */
  N_kN: number;
  /** Top initial ULS moment about X-axis (kNm, bending in h plane) */
  MxTop_kNm: number;
  /** Bottom initial ULS moment about X-axis (kNm; same sign = double curvature for braced) */
  MxBot_kNm: number;
  /** Top initial ULS moment about Y-axis (kNm, bending in b plane) */
  MyTop_kNm: number;
  /** Bottom initial ULS moment about Y-axis (kNm) */
  MyBot_kNm: number;
  /** Applied design ULS shear force in Y-plane (parallel to h, associated with Mx) (kN) */
  Vy_kN: number;
  /** Applied design ULS shear force in X-plane (parallel to b, associated with My) (kN) */
  Vx_kN: number;
}

export interface ColumnInputs {
  shape: ColumnShape;
  /** Rectangular width b along X-axis (mm) */
  widthMm: number;
  /** Rectangular depth h along Y-axis (mm) */
  depthMm: number;
  /** Circular diameter D (mm) */
  diameterMm: number;
  /** Clear height between restraints L0 (m) */
  clearHeightM: number;
  /** Nominal cover to links (mm) */
  coverMm: number;
  bracing: ColumnBracing;
  endCondTopX: ColumnEndCondition;
  endCondBotX: ColumnEndCondition;
  endCondTopY: ColumnEndCondition;
  endCondBotY: ColumnEndCondition;
  fcu: ConcreteGrade;
  mainSteelGrade: SteelGrade;
  linkSteelGrade: SteelGrade;
  // Rectangular reinforcement grid (nx along b, ny along h)
  nx: number;
  ny: number;
  mainBarDia: HkBarDia;
  useEnlargedCorners: boolean;
  cornerBarDia: HkBarDia;
  // Circular reinforcement
  circBarCount: number;
  circBarDia: HkBarDia;
  circLinkType: CircularLinkType;
  // Transverse links
  linkDia: HkBarDia;
  linkSpacingCritMm: number;
  linkSpacingGenMm: number;
  ductilityMode: boolean;
  iterateKFactor: boolean;
  // Multi-load-case envelope
  loadCases: ColumnLoadCase[];
  activeLoadCaseId: string;
}

export interface RebarPoint {
  id: number;
  /** X coordinate relative to centroid (mm), within [-b/2, +b/2] */
  x: number;
  /** Y coordinate relative to centroid (mm), within [-h/2, +h/2] */
  y: number;
  dia: HkBarDia;
  area: number;
  isCorner: boolean;
}

export interface InteractionPoint {
  N_kN: number;
  Mx_kNm: number;
  My_kNm: number;
  Mres_kNm: number;
  xOverH: number;
  epsSteelMin: number;
  thetaRad: number;
}

export interface BiaxialSlicePoint {
  angleDeg: number;
  Mx_kNm: number;
  My_kNm: number;
}

export interface Surface3DGrid {
  /** Rings ordered from pure tension (bottom) to pure compression (top) */
  rings: { N: number; Mx: number; My: number }[][];
}

export interface ColumnShearCheckResult {
  V_design_kN: number;
  v_MPa: number;
  v_max_MPa: number;
  vc_MPa: number;
  vcEnhanced_MPa: number;
  exemptRectCheck: boolean;
  /** Circular geometry terms (Eq. 6.58a) */
  bvd_mm2: number;
  d_eff_mm: number;
  alphaRad?: number;
  AsvReq_mm2: number;
  AsvProv_mm2: number;
  svReq_mm: number;
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface ColumnLoadCaseResult {
  caseId: string;
  caseName: string;
  enabled: boolean;
  N_kN: number;
  axialRatio: number; // N / (Ag * fcu)
  // Effective lengths & slenderness
  betaEffX: number;
  betaEffY: number;
  lexM: number;
  leyM: number;
  slenderRatioX: number; // lex / h (about X-axis, plane of h)
  slenderRatioY: number; // ley / b (about Y-axis, plane of b)
  slenderLimit: number;  // 15 braced / 10 unbraced
  isSlenderX: boolean;
  isSlenderY: boolean;
  isSlender: boolean;
  slendernessOverMax: boolean;
  // Additional moments (Eq. 6.48 - 6.53)
  betaAx: number;
  betaAy: number;
  Kx: number;
  Ky: number;
  auxMm: number;
  auyMm: number;
  MaddX_kNm: number;
  MaddY_kNm: number;
  // Design moments
  eminX_mm: number;
  eminY_mm: number;
  MiX_kNm: number;
  MiY_kNm: number;
  Mdx_kNm: number;
  Mdy_kNm: number;
  Mres_kNm: number;
  momentAngleDeg: number;
  forcedBiaxial: boolean;
  // Exact 3D Strain-Compatibility Capacity
  MuxCapAtN_kNm: number;
  MuyCapAtN_kNm: number;
  MresCapAtN_kNm: number;
  dcrExact: number;
  neutralAxisAngleRad: number;
  neutralAxisDepthMm: number;
  /** Signed compression depth c_max along NA normal for 2D section overlay */
  compressionAxisAngleRad: number;
  barStrains: number[]; // strain at each RebarPoint (+ comp, - tens)
  // HKCP-2020 Cl. 6.2.1.4(d) Simplified Biaxial Method (Rectangular)
  betaBiaxial: number;
  governingAxis: 'x' | 'y';
  Mprime_kNm: number;
  MuUniCap_kNm: number;
  dcrSimplified: number;
  // Shear & Critical Zone
  lcrMm: number;
  shear: ColumnShearCheckResult;
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface ColumnStationResult {
  z: number;           // Elevation from bottom (0 to L0, m)
  N: number;
  MxFirst: number;
  MxTotal: number;
  MyFirst: number;
  MyTotal: number;
  Vx: number;
  Vy: number;
  deflectX_mm: number;
  deflectY_mm: number;
}

export interface ColumnDetailingResult {
  rhoPct: number;
  rhoMinPct: number;
  rhoMaxPct: number;
  rhoOk: boolean;
  barCount: number;
  barCountMin: number;
  barDiaMinOk: boolean;
  barSizeRatioOk: boolean; // Cl. 9.9.2.1(a): d_min >= (2/3) * d_max
  linkDiaMinCritMm: number;
  linkDiaMinGenMm: number;
  linkDiaOk: boolean;
  linkSpacingMaxCritMm: number;
  linkSpacingMaxGenMm: number;
  linkSpacingCritOk: boolean;
  linkSpacingGenOk: boolean;
  lcrGoverningMm: number;
  axialRatioLimitOk: boolean;
  maxAxialRatio: number;
}

export interface ColumnAnalysisResult extends TraceableResultLike {
  shape: ColumnShape;
  Ag_mm2: number;
  Asc_mm2: number;
  rhoPct: number;
  hPrimeMm: number;
  bPrimeMm: number;
  Ec_kNmm2: number;
  effectiveFy: 500 | 250;
  effectiveFyv: 500 | 250;
  eps_cu: number;
  stressBlockFactor: number;
  bars: RebarPoint[];
  barSummaryLabel: string;
  linkSummaryLabel: string;
  // Characteristic axial/moment points
  Nuz_kN: number;
  NmaxShort_kN: number;   // Eq. 6.55: 0.40 fcu Ac + 0.75 Asc fy
  NmaxSym_kN: number;     // Eq. 6.56: 0.35 fcu Ac + 0.67 Asc fy
  NbalX_kN: number;
  MbalX_kNm: number;
  NbalY_kN: number;
  MbalY_kNm: number;
  M0X_kNm: number;
  M0Y_kNm: number;
  Nt_kN: number;
  // Interaction Curves & 3D Failure Surface
  curveNMx: InteractionPoint[];
  curveNMy: InteractionPoint[];
  curveNMOblique: InteractionPoint[];
  biaxialSliceExact: BiaxialSlicePoint[];
  biaxialSliceCode: BiaxialSlicePoint[];
  surface3D: Surface3DGrid;
  // Load cases
  caseResults: ColumnLoadCaseResult[];
  activeCaseResult: ColumnLoadCaseResult;
  governingCaseResult: ColumnLoadCaseResult;
  // Along-height stations for active load case
  stations: ColumnStationResult[];
  detailing: ColumnDetailingResult;
}

export interface ChangelogEntry {
  version: string;
  releaseDate: string;
  copBaseline: string;
  calculationImpact: boolean;
  summary: string;
  added: string[];
  changed: string[];
  fixed: string[];
  removed: string[];
}
