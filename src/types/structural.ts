export type BeamSupportType = 'simply-supported' | 'cantilever' | 'two-span-continuous';

export type ViewMode3D = 'rebar' | 'deformed' | 'heatmap';

export type ConcreteGrade = 30 | 35 | 40 | 45 | 50 | 60 | 70 | 80 | 90 | 100;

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
  symbol: string;
  value: number | string;
  unit: string;
  formulaLatex: string;
  substitutionLatex: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'INFO';
  note?: string;
  copSource: CopSourceRef;
}

export interface BeamInputs {
  supportType: BeamSupportType;
  spanM: number;           // Span length per span (m)
  widthMm: number;         // b (mm)
  depthMm: number;         // h (mm)
  coverMm: number;         // Nominal cover (mm)
  fcu: ConcreteGrade;      // Concrete grade (N/mm2)
  fy: 500 | 250;           // Main steel characteristic strength (N/mm2)
  fyv: 500 | 250;          // Link steel characteristic strength (N/mm2)
  includeSelfWeight: boolean;
  gkExtra: number;         // Additional UDL dead load (kN/m)
  qk: number;              // UDL imposed load (kN/m)
  pointLoadGk: number;     // Point dead load at mid-span / tip (kN)
  pointLoadQk: number;     // Point imposed load at mid-span / tip (kN)
  axialNk: number;         // Service axial load (+ compression, - tension) (kN)
  redistributionPct: number; // Moment redistribution % (0 - 30)
  mainBarDia: 16 | 20 | 25 | 32;
  linkDia: 8 | 10 | 12;
}

export interface StationResult {
  x: number;               // Position along total beam length (m)
  M: number;               // Design ULS bending moment (kNm), + sagging, - hogging
  V: number;               // Design ULS shear force (kN)
  N: number;               // Design ULS axial force (kN)
  deltaMm: number;         // Estimated SLS elastic deflection (mm), + downward
  utilFlexure: number;     // |M| / Mu
  utilShear: number;       // v / v_max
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
  Mu_cap_kNm: number;
  compSteelYieldOk: boolean;
}

export interface ShearDesignOutput {
  V_max_kN: number;
  V_crit_kN: number;       // Shear at distance d from support
  v_MPa: number;
  v_max_MPa: number;
  vc_MPa: number;
  vr_MPa: number;
  Asv_over_sv: number | null;
  sv_mm: number;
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
  totalLengthM: number;
  d_mm: number;
  d_prime_mm: number;
  Ec_kNmm2: number;
  selfWeight_kNm: number;
  wd_kNm: number;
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
