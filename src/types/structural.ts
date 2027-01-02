export type Language = 'zh-HK' | 'en';

export type ActiveElement =
  | 'beam'
  | 'column'
  | 'slab'
  | 'wall'
  | 'staircase'
  | 'pad-footing'
  | 'pile-cap'
  | 'project';

export type BeamSupportType = 'simply-supported' | 'cantilever' | 'continuous';

export type SpanCount = 2 | 3 | 4 | 5;

export type BeamSectionType = 'rectangular' | 't-beam' | 'l-beam';

export type BeamEndSupport = 'fixed' | 'pinned' | 'roller' | 'free';

export type BeamSpanMode = 'equal' | 'unequal';

export type BeamLoadPattern = 'all-spans' | 'odd-spans' | 'even-spans' | 'adj-pair-12';

export interface BeamLoadCase {
  id: string;
  name: string;
  enabled: boolean;
  /** Adverse dead load factor (e.g. 1.4 or 1.2) */
  gammaG: number;
  /** Beneficial dead load factor for unloaded spans in pattern loading (e.g. 1.0) */
  gammaGMin: number;
  /** Adverse imposed live load factor (e.g. 1.6, 1.2, or 0) */
  gammaQ: number;
  /** Multi-span live load pattern (Cl. 5.2.5 / Table 2.1) */
  patternMode: BeamLoadPattern;
  /** Case-specific extra factored UDL (kN/m, e.g. wind/accidental, +downward / -uplift) */
  extraUdl_kNm: number;
  /** Case-specific extra factored point load at x_P (kN) */
  extraPoint_kN: number;
  /** Axial load multiplier applied to axialNk (e.g. 1.4, 1.2, -1.4) */
  axialScale: number;
}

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
  pdfUrl?: string;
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
  /** Distinguish software models and geometry from numbered code equations. */
  formulaKind?: 'numerical' | 'geometry-load';
  /** Verified PRINTED pages in the BD Concrete 2013 (2020 edition) PDF. */
  sourcePages?: number[];
  substitutionLatex: string;
  /** Ordered solver-derived workings. Titles and notes are plain text; lines are KaTeX. */
  workingGroups?: { id: string; title: string; note?: string; lines: string[] }[];
  status: 'PASS' | 'FAIL' | 'WARN' | 'INFO' | 'NOT_ASSESSED' | 'BLOCKED';
  note?: string;
  noteEn?: string;
  copSource: CopSourceRef;
}

export interface TraceableResultLike {
  overallStatus: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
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
  spanMode?: BeamSpanMode;     // Equal or Unequal spans for continuous beams
  spanLengthsM?: number[];     // Individual span lengths [L1, L2, ...] when spanMode === 'unequal'
  leftSupport?: 'fixed' | 'pinned' | 'roller'; // Independent left end support
  rightSupport?: BeamEndSupport;               // Independent right end support (incl. 'free' for cantilever)
  sectionType?: BeamSectionType;               // Rectangular / T-Beam / L-Beam
  flangeWidthMode?: 'auto' | 'manual';         // Auto Cl. 5.2.1.2 Eq. 5.1-5.3 or manual beff
  flangeWidthMm?: number;                      // Manual effective flange width bf (mm)
  flangeThicknessMm?: number;                  // Flange thickness hf (mm)
  /** TOTAL physical/allocated flange strip width INCLUDING web, for self-weight only.
   * Undefined retains legacy b_eff as an explicit, unconfirmed provisional assumption.
   * Must be finite and >= widthMm; invalid imports also use the warned fallback. */
  selfWeightFlangeWidthMm?: number;
  slabClearDistMm?: number;                    // Clear distance bi to adjacent beam/rib (mm)
  widthMm: number;             // Web breadth bw (or b for rectangular) (mm)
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
  // Multi-Load-Case Envelope
  loadCases?: BeamLoadCase[];
  activeLoadCaseId?: 'envelope' | string;
  // Transfer Beam (HK BD CoP 2013 Cl. 5.5, Cl. 6.1.2.5(g), Apr 2024 Amend. Cl. 6.9)
  isTransferBeam?: boolean;
  transferColWidthMm?: number;          // Upper discontinued column width cx along beam span (mm)
  transferColDepthMm?: number;          // Upper discontinued column depth cy across beam width (mm)
  supportColWidthMm?: number;           // Lower supporting podium column width ws along span (mm)
  transferWebBarDia?: HkBarDia;         // Orthogonal side-face web skin bar diameter (Cl. 6.9.3.5)
  transferWebSpacingMm?: number;        // Orthogonal web skin bar spacing (mm)
  transferStoreyHeightBelowM?: number;  // Storey height Hs below transfer beam for Cl. 5.5(g) Hs/700
  // Durability, Bond/Lap & Direct Crack Width (HKCP Table 4.1-4.2, Cl. 8.4/8.7, Cl. 7.2 Eq. 7.1)
  exposureCondition?: 1 | 2 | 3 | 4 | 5 | 'water-retaining';
  lapCondition?: 'standard' | 'top' | 'corner' | 'top-and-corner';
}

export type BeamStationSide = 'left' | 'right' | 'sample' | 'unavailable';

export interface StationResult {
  /** Physical side from the analytical evaluator; omitted legacy metadata is unavailable. */
  side?: BeamStationSide;
  x: number;                   // Position along total beam length (m)
  M: number;                   // Design ULS bending moment (kNm), + sagging, - hogging
  V: number;                   // Design ULS shear force (kN)
  N: number;                   // Design ULS axial force (kN)
  M_envMax: number;            // Envelope max sagging (+kNm) across all enabled cases
  M_envMin: number;            // Envelope max hogging (-kNm) across all enabled cases
  V_envMax: number;            // Envelope max positive shear (+kN)
  V_envMin: number;            // Envelope min negative shear (-kN)
  N_envMax: number;            // Envelope max axial force (kN)
  N_envMin: number;            // Envelope min axial force (kN)
  deltaMm: number;             // Estimated SLS elastic deflection (mm), + downward
  utilFlexure: number;         // |M| / Mu
  utilShear: number;           // v / v_max
}

export interface BeamLoadCaseSummary {
  id: string;
  name: string;
  maxSagging_kNm: number;
  maxHogging_kNm: number;
  maxShear_kN: number;
  maxDeflection_mm: number;
  Nd_kN: number;
  reactions_kN: number[];
  /** Actual applied loads and analytical signed extrema; independent of the UI selector. */
  ulsTrace?: BeamUlsCaseTrace;
  stations: { x: number; M: number; V: number; N: number; deltaMm: number; side?: BeamStationSide }[];
}

export interface BeamUlsSpanTrace {
  spanIndex: number;
  startXM: number;
  lengthM: number;
  patternLoaded: boolean;
  gammaG: number;
  gammaQ: number;
  /** Direct characteristic permanent UDL: included self-weight + input extra G, before factoring. */
  characteristicGk_kNm: number;
  characteristicSelfWeight_kNm: number;
  characteristicExtraPermanent_kNm: number;
  selfWeightIncluded: boolean;
  /** Case-option source; pattern exclusion is not the same as a case-option gammaQ of zero. */
  gammaGSource: 'gammaG' | 'gammaGMin';
  gammaQSource: 'gammaQ' | 'pattern-excluded';
  /** Unfactored imposed UDL input, retained even when its applied factor is zero. */
  characteristicQk_kNm: number;
  appliedSelfWeight_kNm: number;
  extraPermanent_kNm: number;
  imposed_kNm: number;
  extraFactoredUdl_kNm: number;
  totalUdl_kNm: number;
  tdlPeak_kNm: number;
  tdlShape: TdlShape;
  point_kN: number;
  pointLocalXM: number | null;
  totalVerticalLoad_kN: number;
  endMomentLeft_kNm: number;
  endMomentRight_kNm: number;
  reactionLeft_kN: number;
  reactionRight_kN: number;
}

export interface BeamUlsExtremum {
  caseId: string;
  caseName: string;
  value: number;
  absoluteValue: number;
  unit: 'kNm' | 'kN';
  xM: number;
  localXM: number;
  spanIndex: number;
  side: 'left' | 'right' | 'interior';
}

export interface BeamUlsCaseTrace {
  spans: BeamUlsSpanTrace[];
  extrema: {
    sagging: BeamUlsExtremum | null;
    hogging: BeamUlsExtremum | null;
    shear: BeamUlsExtremum | null;
  };
  steps: TraceableStep[];
}

export interface FlexureDesignOutput {
  M_kNm: number;
  K: number;
  K_prime: number;
  beta_b: number;
  alpha_z: number;             // 0.45 / 0.40 / 0.36 (Eq. 6.11 & 6.14, Fig. 6.1)
  stressBlockFactor: number;   // 0.90 / 0.80 / 0.72 (Fig. 6.1)
  z_mm: number;
  x_mm: number;
  x_over_d: number;
  sectionType: BeamSectionType;
  bComp_mm: number;            // Effective compression width used (beff or bw)
  bw_mm: number;
  hf_mm: number;
  flangeCondition: 'rectangular' | 'na-in-flange' | 'na-in-web-singly' | 'na-in-web-doubly' | 'flange-in-tension';
  beta_f: number | null;       // Eq. 6.18 flanged capacity factor
  Mf_lim_kNm: number | null;   // beta_f * fcu * beff * d^2 (kNm)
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

export interface TransferBeamResult {
  applicable: boolean;
  regime: 'DEEP_BEAM_STM' | 'FLEXURAL_TRANSFER';
  clearSpanMm: number;
  spanOverH: number;                    // Full effective span L / h (Cl. 5.2.1.1(a))
  l0OverH: number;
  deepBeamLimit: number;                // 2.0 (simply supported) or 2.5 (continuous), Cl. 5.2.1.1(a)
  isDeepBeam: boolean;
  isDeepBeamCl5211: boolean;            // Strict Cl. 5.2.1.1(a): span < 2h (SS) or < 2.5h (continuous)
  avLeftMm: number;
  avRightMm: number;
  avMinMm: number;
  avOverD: number;
  // Cl. 6.9 Strut-and-Tie Model (Apr 2024 Amendment)
  zStmMm: number;
  thetaLeftDeg: number;
  thetaRightDeg: number;
  thetaGoverningDeg: number;
  thetaWithin25To60: boolean;           // Cl. 6.9.2: 25 deg <= theta <= 60 deg
  Pd_col_kN: number;                    // Transferred upper column ULS load
  R_left_kN: number;
  R_right_kN: number;
  Cs_left_kN: number;                   // Diagonal compression strut force (left)
  Cs_right_kN: number;                  // Diagonal compression strut force (right)
  Cs_max_kN: number;
  T_tie_kN: number;                     // Bottom tension tie demand
  As_tie_req_mm2: number;               // Cl. 6.9.3.4 Eq. 6.81: T_tie / (0.87 * fy)
  As_tie_prov_mm2: number;
  tieUtilRatio: number;
  // Concrete Strut & Node Stresses (Eq. 6.74 - 6.79)
  confinementFactorM: number;           // m = sqrt(A2/A1) <= 2.0 (conservative m = 1.0 in web)
  wStrutMm: number;
  wStrutLeftMm: number;
  wStrutRightMm: number;
  sigmaStrutMPa: number;
  sigmaStrutLeftMPa: number;
  sigmaStrutRightMPa: number;
  fceStrutMPa: number;                  // Eq. 6.74: 0.32 * m * fcu
  strutUtilRatio: number;
  strutUtilLeft: number;
  strutUtilRight: number;
  governingStrutSide: 'left' | 'right';
  sigmaNodeTopCCC_MPa: number;          // Bearing/CCC node under upper transferred column
  fceNodeCCC_MPa: number;               // Eq. 6.75: 0.45 * m * fcu
  fcbBedded_MPa: number;                // Eq. 6.79: 0.40 * m * fcu (monolithic bearing)
  topBearingUtilRatio: number;
  sigmaNodeSupCCT_MPa: number;          // CCT node over supporting podium column
  fceNodeCCT_MPa: number;               // Eq. 6.76: 0.40 * m * fcu
  supBearingUtilRatio: number;
  // Multi-load-case coexistent envelope traceability
  governingCaseIds: {
    topBearing: string;
    strut: string;
    supBearing: string;
    tie: string;
    shear: string;
  };
  caseResults: {
    caseId: string;
    Pd_kN: number;
    wd_kNm: number;
    R_left_kN: number;
    R_right_kN: number;
    Cs_left_kN: number;
    Cs_right_kN: number;
    sigmaStrutLeftMPa: number;
    sigmaStrutRightMPa: number;
    sigmaStrutMPa: number;
    governingStrutSide: 'left' | 'right';
    sigmaTopMPa: number;
    sigmaSupMPa: number;
    T_tie_kN: number;
    As_tie_req_mm2: number;
    tieUtilRatio: number;
    vSupportMPa: number;
    upliftBlocked: boolean;
  }[];
  // Cl. 6.1.2.5(g) Enhanced Shear Near Supports
  shortShearSpanApplicable: boolean;    // av < 2d
  vcBaseMPa: number;
  vcEnhancedMPa: number;                // vc * 2d / av (capped by Eq. 6.19)
  vSupportMPa: number;
  vMaxEq619MPa: number;                 // min(0.8 * sqrt(fcu), 7.0)
  // Cl. 6.9.3.5 Minimum Orthogonal Web Steel & Cl. 9.9.1.3(b) Ductility
  webRhoProvidedPct: number;            // Both faces combined orthogonal ratio (%)
  webRhoMinPct: number;                 // 0.25% (Cl. 6.9.3.5)
  webSteelOk: boolean;
  ductilityMaxLinkSpacingMm: number;    // min(150 mm, 8 * db) per Cl. 9.9.1.3(b)
  lateralDriftLimitMm: number;          // Hs / 700 per Cl. 5.5(g)
  // Scoped local vs global honesty (P0)
  localCheckStatus: 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED';
  globalVerdict: 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
  unassessedItems: string[];
  unassessedItemsEn: string[];
  status: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED' | 'BLOCKED';
}

export interface BeamAnalysisResult extends TraceableResultLike {
  spanCount: number;
  spanLengthsM: number[];
  leftSupport: 'fixed' | 'pinned' | 'roller';
  rightSupport: BeamEndSupport;
  sectionType: BeamSectionType;
  effectiveFlangeWidthMm: number;
  flangeThicknessMm: number;
  /** Existing effective DESIGN area for axial threshold/stiffness; not weight area. */
  grossAreaMm2: number;
  /** Resolved TOTAL width used for weight geometry (bw for rectangular). */
  selfWeightFlangeWidthMm: number;
  /** Resolved weight geometry area, retained even when self-weight is excluded. */
  selfWeightAreaMm2: number;
  selfWeightWidthAssumed: boolean;
  selfWeightWidthSource: 'rectangular' | 'explicit' | 'legacy-effective-width' | 'invalid-effective-width-fallback';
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
  governingFlexureZone: 'sagging' | 'hogging';
  governingCaseSagging: string;
  governingCaseHogging: string;
  governingCaseShear: string;
  activeLoadCaseId: 'envelope' | string;
  loadCaseResults: BeamLoadCaseSummary[];
  axialIgnoreLimit_kN: number;
  axialIgnoredOk: boolean;
  stations: StationResult[];
  flexure: FlexureDesignOutput;
  saggingFlexure: FlexureDesignOutput;
  hoggingFlexure: FlexureDesignOutput;
  shear: ShearDesignOutput;
  deflection: DeflectionCheckOutput;
  transferBeam?: TransferBeamResult;
}

// ============================================================
// COLUMN TYPES (v0.3.0 — HKCP-2020 Section 6.2.1 & 9.5 / 9.9.2)
// ============================================================

export type ColumnShape = 'rectangular' | 'circular';
export type ColumnBracing = 'braced' | 'unbraced';
/** Condition 4 is a free top (no lateral or rotational restraint), Table 6.12 only. */
export type ColumnEndCondition = 1 | 2 | 3 | 4;
export type ColumnBottomEndCondition = 1 | 2 | 3;
export type CircularLinkType = 'circular-links' | 'spiral';
export type ColumnDiagramTab = 'nm-2d' | 'mxmy-slice' | 'surface-3d' | 'forces';

/** Optional user-verified, co-located factored ULS actions; blanks are never zero. */
export interface ColumnSameSectionShearInput {
  enabled: boolean;
  verified?: boolean;
  /** Durable engineering station identity; absent in legacy inputs. */
  sectionId?: string;
  sectionLabel?: string;
  reuseCaseN?: boolean;
  N_kN?: number | null;
  Mx_kNm?: number | null;
  My_kNm?: number | null;
  Vx_kN?: number | null;
  Vy_kN?: number | null;
}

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
  /** Absent/disabled in legacy JSON, presets and new cases. Additional check only. */
  sameSectionShear?: ColumnSameSectionShearInput;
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
  endCondBotX: ColumnBottomEndCondition;
  endCondTopY: ColumnEndCondition;
  endCondBotY: ColumnBottomEndCondition;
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
  /** Signed input snapshots, never the independent-axis design envelope. */
  actionSets?: ColumnActionSet[];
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
  sameSectionShear?: {
    status: 'PASS' | 'WARN' | 'FAIL';
    validationError?: string;
    check?: ColumnShearCheckResult;
    steps: TraceableStep[];
  };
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

export interface ColumnActionSet {
  caseId: string;
  caseLabel: string;
  caseEnabled: boolean;
  sectionId: string;
  sectionLabel: string;
  origin: 'engineer-section-input' | 'end-input-uniform-N';
  state: 'VERIFIED' | 'MODELLED' | 'INCOMPLETE' | 'UNVERIFIED' | 'DISABLED';
  N_kN: number | null;
  Mx_kNm: number | null;
  My_kNm: number | null;
  missing: string[];
  note: string;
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
  governingFlexureCaseResult?: ColumnLoadCaseResult;
  governingShearCaseResult?: ColumnLoadCaseResult;
  noEnabledCases?: boolean;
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
