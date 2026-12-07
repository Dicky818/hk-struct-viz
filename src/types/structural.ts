export type Language = 'zh-HK' | 'en';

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
  V_crit_kN: number;           // Shear at distance d from governing support
  v_MPa: number;
  v_max_MPa: number;
  vc_MPa: number;
  vr_MPa: number;
  Asv_over_sv: number | null;
  sv_mm: number;
  linkLabel: string;           // e.g. T10-150 (2L) or R10-125 (2L)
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

export interface BeamAnalysisResult {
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
  overallStatus: 'PASS' | 'WARN' | 'FAIL';
  warnings: string[];
  warningsEn: string[];
  steps: TraceableStep[];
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
