import { createDefaultBeamLoadCases, HK_BEAM_PRESETS } from '../engine/beamSolver';
import { HK_COLUMN_PRESETS } from '../engine/columnSolver';
import { HK_SLAB_PRESETS } from '../store/useSlabStore';
import { DEFAULT_WALL, type WallInputs } from '../engine/wallSolver';
import { DEFAULT_WALL_BARS, type WallBars } from '../engine/wallDetailing';
import { DEFAULT_STAIR, type StairInputs } from '../engine/stairSolver';
import { DEFAULT_PAD_FOOTING_INPUTS, type PadFootingInputs } from '../engine/padFootingSolver';
import { DEFAULT_PILE_CAP_INPUTS, type PileCapInputs } from '../engine/pileCapSolver';
import type { ActiveElement, BeamInputs, ColumnInputs } from '../types/structural';
import type { SlabInputs } from '../types/slab';
import { version as PACKAGE_VERSION } from '../../package.json';

export const WORKED_EXAMPLES_SCHEMA_VERSION = '1.0.0';
export const WORKED_EXAMPLES_REVISION = 'rev-2026.12';
export const WORKED_EXAMPLES_SOLVER_VERSION = PACKAGE_VERSION;

export interface IndependentRefMeta {
  metric: string;
  formula: string;
  unit: string;
  toleranceDesc: string;
  applicability: string;
}

export interface SingleParamExercise {
  field: string;
  fromValue: string;
  toValue: string;
  noteZh: string;
  noteEn: string;
}

export interface WorkedExampleBase<E extends ActiveElement, P> {
  id: string;
  revision: string;
  solverVersion: string;
  schemaVersion: string;
  element: E;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  stationHint: string;
  payload: P;
  independentRef: IndependentRefMeta;
  singleParamExercise?: SingleParamExercise;
}

export type BeamWorkedExample = WorkedExampleBase<'beam', { inputs: BeamInputs; stationM: number }>;
export type ColumnWorkedExample = WorkedExampleBase<'column', { inputs: ColumnInputs }>;
export type SlabWorkedExample = WorkedExampleBase<'slab', { inputs: SlabInputs }>;
export type WallWorkedExample = WorkedExampleBase<
  'wall',
  { inputs: WallInputs; bars: WallBars; stationM: number }
>;
export type StairWorkedExample = WorkedExampleBase<
  'staircase',
  { inputs: StairInputs; stationRatio: number }
>;
export type PadFootingWorkedExample = WorkedExampleBase<
  'pad-footing',
  { inputs: PadFootingInputs }
>;
export type PileCapWorkedExample = WorkedExampleBase<
  'pile-cap',
  { inputs: PileCapInputs }
>;

export type AnyWorkedExample =
  | BeamWorkedExample
  | ColumnWorkedExample
  | SlabWorkedExample
  | WallWorkedExample
  | StairWorkedExample
  | PadFootingWorkedExample
  | PileCapWorkedExample;

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

// ======================== 1. BEAM (BM1–BM5) ========================

const bm1Inputs: BeamInputs = {
  ...clone(HK_BEAM_PRESETS.residential.inputs),
  tdlGkPeak: 0,
  tdlQkPeak: 0,
  pointLoadGk: 0,
  pointLoadQk: 0,
};
const bm2Inputs: BeamInputs = clone(HK_BEAM_PRESETS.officeContinuous.inputs);
const bm3Inputs: BeamInputs = clone(HK_BEAM_PRESETS.cantileverBalcony.inputs);
const bm4Inputs: BeamInputs = {
  ...clone(HK_BEAM_PRESETS.transferC80.inputs),
  widthMm: 350,
  depthMm: 650,
};
const bm5Inputs: BeamInputs = {
  ...clone(HK_BEAM_PRESETS.residential.inputs),
  supportType: 'simply-supported',
  spanCount: 2,
  spanM: 5.0,
  spanMode: 'equal',
  spanLengthsM: [5.0, 5.0],
  leftSupport: 'pinned',
  rightSupport: 'roller',
  sectionType: 'rectangular',
  widthMm: 300,
  depthMm: 750,
  coverMm: 35,
  fcu: 40,
  mainSteelGrade: '500B',
  linkSteelGrade: '500B',
  mainBarDia: 32,
  compBarDia: 16,
  linkDia: 10,
  asProvMode: 'auto',
  includeSelfWeight: true,
  gkExtra: 18,
  qk: 12,
  tdlShape: 'symmetric',
  tdlGkPeak: 0,
  tdlQkPeak: 0,
  pointLoadGk: 180,
  pointLoadQk: 120,
  pointLoadPosM: 1.5,
  axialNk: 0,
  redistributionPct: 0,
  loadCases: [
    {
      ...createDefaultBeamLoadCases(false)[0],
      id: 'LC1',
      name: 'LC1 重集中荷載 (1.4G+1.6Q)',
      enabled: true,
      gammaG: 1.4,
      gammaGMin: 1.0,
      gammaQ: 1.6,
      patternMode: 'all-spans',
      extraUdl_kNm: 0,
      extraPoint_kN: 0,
      axialScale: 1.4,
    },
  ],
  activeLoadCaseId: 'LC1',
};

export const BEAM_WORKED_EXAMPLES: BeamWorkedExample[] = [
  {
    id: 'BM1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'beam',
    titleZh: '住宅標準矩形簡支梁（純均布荷載）',
    titleEn: 'Residential Simply-Supported Rectangular Beam (Pure UDL)',
    summaryZh: '6.0 m 跨、300×600 mm、C35，核對自重、w_d、支座反力與跨中彎矩 w_d L²/8。',
    summaryEn: '6.0 m span, 300×600 mm, C35; checks self-weight, w_d, reactions, and midspan M = w_d L²/8.',
    stationHint: 'x = 3.00 m (Midspan)',
    payload: { inputs: bm1Inputs, stationM: 3.0 },
    independentRef: {
      metric: 'w_d, R_A, M_mid (LC1 1.4G+1.6Q)',
      formula: 'w_sw = 24.5 b h; w_d = 1.4(w_sw+g_k)+1.6 q_k; M_mid = w_d L²/8',
      unit: 'kN/m, kN, kN·m',
      toleranceDesc: 'Rel. err < 0.5% (analytical statics < 0.01%)',
      applicability: 'Simply supported (pinned–roller), rectangular section, CoP Concrete 2013 Cl. 6.1.2.4',
    },
  },
  {
    id: 'BM2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'beam',
    titleZh: '商廈不等跨 3 跨連續 T 形梁（活載棋盤工況包絡）',
    titleEn: '3-Span Unequal Continuous T-Beam (Pattern Load Envelope)',
    summaryZh: '5.5 / 7.5 / 6.0 m 不等跨 T 形梁，核對 Cl. 5.2.1.2 有效翼緣寬度與多工況正負彎矩及剪力各自控制工況。',
    summaryEn: '5.5 / 7.5 / 6.0 m unequal T-beam; verifies Cl. 5.2.1.2 b_eff and distinct governing cases for M+, M-, and V.',
    stationHint: 'x = 5.50 m (Int. Support B)',
    payload: { inputs: bm2Inputs, stationM: 5.5 },
    independentRef: {
      metric: 'b_eff (Cl. 5.2.1.2) & governing M+/M-/V case IDs',
      formula: 'b_eff = b_w + 2·min(0.2 b_i + 0.1 l_0, 0.2 l_0, b_i)',
      unit: 'mm, kN·m, kN',
      toleranceDesc: 'Rel. err < 0.5%; exact case IDs',
      applicability: '3-span continuous T-beam, CoP Concrete 2013 Cl. 5.2.1.2 Eq. 5.1–5.3',
    },
  },
  {
    id: 'BM3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'beam',
    titleZh: '外挑露台懸臂 L 形邊梁（固端－自由端）',
    titleEn: 'Cantilever Balcony L-Beam (Fixed–Free)',
    summaryZh: '2.5 m 懸臂 L 梁連端部點載，核對固端負彎矩與剪力靜力平衡。',
    summaryEn: '2.5 m cantilever L-beam with tip point load; checks fixed-end hogging moment and shear statics.',
    stationHint: 'x = 0.00 m (Fixed Root)',
    payload: { inputs: bm3Inputs, stationM: 0.0 },
    independentRef: {
      metric: 'Fixed-end V_0 & M_0 (LC1)',
      formula: 'V_0 = w_d L + P_d; M_0 = -(w_d L²/2 + P_d x_p)',
      unit: 'kN, kN·m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Cantilever Fixed–Free, CoP Concrete 2013 Cl. 6.1.2',
    },
  },
  {
    id: 'BM4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'beam',
    titleZh: '高強 C80 固端重載雙筋梁（高強分段 K′=0.094）',
    titleEn: 'High-Strength C80 Fixed–Fixed Doubly-Reinforced Beam',
    summaryZh: 'C80 混凝土（K′=0.094，禁止彎矩調幅，α_z=0.36）高彎矩觸發雙筋配置與 7.0 N/mm² 剪應力上限。',
    summaryEn: 'C80 tier (K′=0.094, no redistribution, α_z=0.36) triggering doubly-reinforced section and 7.0 MPa shear cap.',
    stationHint: 'x = 0.00 m (Fixed End)',
    payload: { inputs: bm4Inputs, stationM: 0.0 },
    independentRef: {
      metric: 'K′=0.094, α_z=0.36, v_max=7.0 MPa, doubly-reinforced branch',
      formula: 'f_cu > 70 ⇒ x/d ≤ 0.33, K′=0.094, v_max = min(0.8√f_cu, 7.0)',
      unit: '—, N/mm²',
      toleranceDesc: 'Exact branch & K′/v_max < 0.5%',
      applicability: 'HK CoP Concrete 2013 Cl. 6.1.2.4(b)–(c) & Cl. 6.1.2.5(a) Eq. 6.19',
    },
  },
  {
    id: 'BM5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'beam',
    titleZh: '偏置重集中荷載抗剪控制簡支梁（x_P = 1.50 m）',
    titleEn: 'Eccentric Heavy Point-Load Shear-Critical Beam (x_P = 1.50 m)',
    summaryZh: '5.0 m 簡支梁於 x = 1.50 m 施加 180/120 kN 集中力，核對左右反力、剪力跳幅 ΔV = P_d 與臨界截面彎矩。',
    summaryEn: '5.0 m simply-supported beam with 180/120 kN point load at x = 1.50 m; checks R_L, R_R, shear jump ΔV = P_d, and M(x_P).',
    stationHint: 'x = 1.50 m (Point Load)',
    payload: { inputs: bm5Inputs, stationM: 1.5 },
    independentRef: {
      metric: 'R_L, R_R, ΔV at x=1.50 m, M(1.50 m)',
      formula: 'P_d = 1.4(180)+1.6(120) = 444 kN; R_L = w_d L/2 + P_d(L-a)/L',
      unit: 'kN, kN·m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Simply supported beam with UDL + eccentric point load at a = 1.50 m',
    },
  },
];

// ======================== 2. COLUMN (CL1–CL5) ========================

const cl1Inputs: ColumnInputs = clone(HK_COLUMN_PRESETS.residential_rect.inputs);
const cl2Inputs: ColumnInputs = {
  ...clone(HK_COLUMN_PRESETS.slender_lobby.inputs),
  clearHeightM: 7.5,
};
const cl3Inputs: ColumnInputs = clone(HK_COLUMN_PRESETS.highrise_c80.inputs);
const cl4Inputs: ColumnInputs = clone(HK_COLUMN_PRESETS.circular_pier.inputs);
const cl5Inputs: ColumnInputs = {
  ...clone(HK_COLUMN_PRESETS.residential_rect.inputs),
  widthMm: 500,
  depthMm: 500,
  clearHeightM: 4.2,
  fcu: 45,
  bracing: 'unbraced',
  endCondTopX: 4,
  endCondBotX: 1,
  endCondTopY: 4,
  endCondBotY: 1,
  loadCases: [
    {
      id: 'LC1',
      name: 'LC1 懸臂重力＋風載 (Cantilever Gravity + Wind)',
      enabled: true,
      N_kN: 1200,
      MxTop_kNm: 0,
      MxBot_kNm: 180,
      MyTop_kNm: 0,
      MyBot_kNm: 60,
      Vx_kN: 65,
      Vy_kN: 25,
    },
  ],
  activeLoadCaseId: 'LC1',
};

export const COLUMN_WORKED_EXAMPLES: ColumnWorkedExample[] = [
  {
    id: 'CL1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'column',
    titleZh: '住宅標準短支撐矩形柱（Cond. 1/1，4 工況包絡）',
    titleEn: 'Residential Short Braced Rectangular Column (Cond. 1/1)',
    summaryZh: '500×500 mm、L_0=3.15 m、C45、有側向支撐，核對 Table 6.11 β=0.75、短柱分類與多工況作用組。',
    summaryEn: '500×500 mm, L_0=3.15 m, C45, braced; checks Table 6.11 β=0.75, short classification, and multi-case actions.',
    stationHint: 'Critical End (LC2 Governing)',
    payload: { inputs: cl1Inputs },
    independentRef: {
      metric: 'β=0.75, l_e=2.3625 m, l_e/h=4.725 ≤ 15 (Short), M_add=0',
      formula: 'Table 6.11 (Braced Cond. 1/1): β=0.75; l_e = β L_0; Short if l_e/h < 15',
      unit: '—, m, kN·m',
      toleranceDesc: 'Rel. err < 0.5%; exact short/slender branch',
      applicability: 'HK CoP Concrete 2013 Cl. 6.2.1.1(c)–(e) & Table 6.11; 3D N-M-M capacity via strain-compatibility solver',
    },
  },
  {
    id: 'CL2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'column',
    titleZh: '大堂雙層高長細支撐柱（P–Δ 附加彎矩 M_add）',
    titleEn: 'Double-Height Slender Braced Lobby Column (P–Δ M_add)',
    summaryZh: '400×400 mm、L_0=7.50 m、Cond. 2/2（β=0.85），觸發長細柱分類與 Cl. 6.2.1.3 附加彎矩。',
    summaryEn: '400×400 mm, L_0=7.50 m, Cond. 2/2 (β=0.85); triggers slender classification and Cl. 6.2.1.3 M_add.',
    stationHint: 'Mid-Height Slender Section',
    payload: { inputs: cl2Inputs },
    independentRef: {
      metric: 'β=0.85, l_e=6.375 m, l_e/h=15.9375 > 15 (Slender), β_a & M_add > 0',
      formula: 'Table 6.11 (2/2): β=0.85; β_a = (1/2000)(l_e/b′)²; a_u = β_a K h',
      unit: '—, m, kN·m',
      toleranceDesc: 'Rel. err < 0.5%; exact slender branch',
      applicability: 'HK CoP Concrete 2013 Cl. 6.2.1.3 Eq. 6.48–6.51',
    },
  },
  {
    id: 'CL3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'column',
    titleZh: '高層塔樓 C80 雙向偏壓四角加大筋柱',
    titleEn: 'High-Rise C80 Biaxial Column with Enlarged Corner Bars',
    summaryZh: '600×800 mm、C80 高強混凝土、四角 T40 加大筋，核對不同長短軸長細比與軸壓比檢核。',
    summaryEn: '600×800 mm, C80 high-strength concrete, enlarged T40 corners; checks dual-axis slenderness and axial ratio.',
    stationHint: 'Governing Biaxial Case (LC2)',
    payload: { inputs: cl3Inputs },
    independentRef: {
      metric: 'β=0.75, l_ex/h=3.281, l_ey/b=4.375, N/(f_cu A_c) for LC1',
      formula: 'A_c = 600×800 = 480,000 mm²; N/(f_cu A_c) = 16200×10³/(80×480000) = 0.4219',
      unit: '—, mm²',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'HK CoP Concrete 2013 Cl. 6.2.1 & Cl. 9.9.2.1 ductility axial ratio',
    },
  },
  {
    id: 'CL4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'column',
    titleZh: '圓形螺旋箍筋柱（Cl. 6.2.1.4 Eq. 6.58a/c）',
    titleEn: 'Circular Ø600 Spiral Column (Cl. 6.2.1.4 Eq. 6.58a/c)',
    summaryZh: '直徑 600 mm 圓形螺旋柱，核對有效寬度與圓柱抗剪面積、長細比及鋼筋配筋率。',
    summaryEn: 'Ø600 mm circular spiral column; verifies circular area, steel ratio ρ, and slenderness.',
    stationHint: 'Circular Section (Governing LC)',
    payload: { inputs: cl4Inputs },
    independentRef: {
      metric: 'A_c = πD²/4, A_sc, ρ%',
      formula: 'A_c = π(600)²/4 = 282,743 mm²; ρ = 100·A_sc / A_c',
      unit: 'mm², %',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'HK CoP Concrete 2013 Cl. 6.2.1.4(e)(iii) Eq. 6.58a–c',
    },
  },
  {
    id: 'CL5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'column',
    titleZh: '無側向支撐懸臂柱（頂部 Condition 4 自由端，β = 2.2）',
    titleEn: 'Unbraced Cantilever Column (Top Cond. 4 Free End, β = 2.2)',
    summaryZh: '500×500 mm、L_0=4.20 m、無側向支撐（Unbraced）頂端 Condition 4 / 底端 Condition 1，Table 6.12 β=2.20，長細比 18.48 > 10。',
    summaryEn: '500×500 mm, L_0=4.20 m, unbraced Top Cond. 4 / Bot Cond. 1; Table 6.12 β=2.20, l_e/h=18.48 > 10 (Slender).',
    stationHint: 'Base Section (Fixed Root)',
    payload: { inputs: cl5Inputs },
    independentRef: {
      metric: 'β=2.20, l_e=9.24 m, l_e/h=18.48 > 10 (Unbraced Slender)',
      formula: 'Table 6.12 (Unbraced Cond. 1 & 4): β=2.2; l_e/h = 2.2×4.2/0.5 = 18.48 > 10',
      unit: '—, m',
      toleranceDesc: 'Rel. err < 0.5%; exact unbraced slender branch',
      applicability: 'HK CoP Concrete 2013 Cl. 6.2.1.1(e)(ii) Table 6.12 (end rotational restraint ≠ sway bracing)',
    },
  },
];

// ======================== 3. SLAB (SL1–SL5) ========================

const sl1Inputs: SlabInputs = {
  ...clone(HK_SLAB_PRESETS.balcony_one_way.inputs),
  slabType: 'one-way',
  oneWaySupport: 'simply-supported',
  lxM: 4.0,
  lyM: 9.0,
  thicknessMm: 175,
  coverMm: 25,
  fcu: 35,
  includeSelfWeight: true,
  gkFinishesKPa: 1.5,
  qkImposedKPa: 3.0,
  barDiaX: 12,
  barSpacingXmm: 150,
  barDiaY: 10,
  barSpacingYmm: 200,
};
const sl2Inputs: SlabInputs = {
  ...clone(HK_SLAB_PRESETS.residential_two_way.inputs),
  slabType: 'two-way',
  lxM: 5.0,
  lyM: 6.0,
  thicknessMm: 175,
  coverMm: 25,
  fcu: 35,
  includeSelfWeight: true,
  gkFinishesKPa: 1.5,
  qkImposedKPa: 2.5,
  barDiaX: 12,
  barSpacingXmm: 150,
  barDiaY: 10,
  barSpacingYmm: 175,
};
const sl3Inputs: SlabInputs = {
  ...clone(HK_SLAB_PRESETS.balcony_one_way.inputs),
  slabType: 'one-way',
  oneWaySupport: 'cantilever',
  lxM: 2.0,
  lyM: 5.0,
  thicknessMm: 200,
  coverMm: 30,
  fcu: 40,
  includeSelfWeight: true,
  gkFinishesKPa: 2.0,
  qkImposedKPa: 4.0,
  barDiaX: 16,
  barSpacingXmm: 150,
  barDiaY: 10,
  barSpacingYmm: 200,
};
const sl4Inputs: SlabInputs = clone(HK_SLAB_PRESETS.commercial_flat_slab.inputs);
const sl5Inputs: SlabInputs = clone(HK_SLAB_PRESETS.carpark_waffle.inputs);

export const SLAB_WORKED_EXAMPLES: SlabWorkedExample[] = [
  {
    id: 'SL1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'slab',
    titleZh: '單向簡支寫字樓樓板（面荷載 → 1 m 板帶與自重切換）',
    titleEn: 'One-Way Simply-Supported Office Slab (Area → 1 m Strip & SW Toggle)',
    summaryZh: '4.0×9.0 m、h=175 mm、C35，核對自重 4.2875 kPa、設計面荷載 n=12.9025 kPa 及簡支跨中彎矩 n L_x²/8。',
    summaryEn: '4.0×9.0 m, h=175 mm, C35; checks SW=4.2875 kPa, n=12.9025 kPa, and midspan M = n L_x²/8.',
    stationHint: 'x = 2.00 m (1 m Strip Midspan)',
    payload: { inputs: sl1Inputs },
    independentRef: {
      metric: 'SW (kPa), n_ULS (kPa), M_mid (kN·m/m), Δn when SW OFF',
      formula: 'g_sw = 24.5×0.175 = 4.2875 kPa; n = 1.4(4.2875+1.5)+1.6(3.0) = 12.9025 kPa; M = n·4²/8 = 25.805 kN·m/m',
      unit: 'kPa, kN·m/m',
      toleranceDesc: 'Rel. err < 0.5% (exact < 0.01%)',
      applicability: 'One-way simply supported slab, CoP Concrete 2013 Cl. 6.1.3',
    },
    singleParamExercise: {
      field: 'includeSelfWeight',
      fromValue: 'true (SW ON)',
      toValue: 'false (SW OFF)',
      noteZh: '關閉自重後 n_ULS 減少 1.4×4.2875 = 6.0025 kPa（由 12.9025 → 6.9000 kPa），跨中彎矩減至 13.800 kN·m/m。',
      noteEn: 'Toggling self-weight OFF reduces n_ULS by 1.4×4.2875 = 6.0025 kPa (12.9025 → 6.9000 kPa); M_mid drops to 13.800 kN·m/m.',
    },
  },
  {
    id: 'SL2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'slab',
    titleZh: '雙向受約束住宅樓板（Table 6.6 Case 4，l_y/l_x = 1.20）',
    titleEn: 'Two-Way Restrained Residential Slab (Table 6.6 Case 4, l_y/l_x = 1.20)',
    summaryZh: '5.0×6.0 m、h=175 mm、Case 4（兩鄰邊不連續），採用 Table 6.6 雙向板係數（不套用單向板公式）。',
    summaryEn: '5.0×6.0 m, h=175 mm, Case 4 (2 adj. discontinuous); uses Table 6.6 two-way coefficients directly.',
    stationHint: 'Short-Span Support Strip (Table 6.6)',
    payload: { inputs: sl2Inputs },
    independentRef: {
      metric: 'n_ULS = 12.1025 kPa; Table 6.6 Case 4 (l_y/l_x=1.2) β_sx⁻ = 0.063 → M = 19.061 kN·m/m',
      formula: 'n = 1.4(4.2875+1.5)+1.6(2.5) = 12.1025 kPa; m_sx⁻ = 0.063 × n × 5.0²',
      unit: 'kPa, kN·m/m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Two-way restrained slab, CoP Concrete 2013 Table 6.6 Case 4',
    },
  },
  {
    id: 'SL3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'slab',
    titleZh: '外挑懸臂露台樓板（單向懸臂 L_x = 2.00 m）',
    titleEn: 'One-Way Cantilever Balcony Slab (L_x = 2.00 m)',
    summaryZh: '2.0 m 懸臂板、h=200 mm、C40，核對根部負彎矩 n L_x²/2 與單向抗剪 V = n L_x。',
    summaryEn: '2.0 m cantilever slab, h=200 mm, C40; checks root hogging moment n L_x²/2 and shear V = n L_x.',
    stationHint: 'x = 0.00 m (Cantilever Root)',
    payload: { inputs: sl3Inputs },
    independentRef: {
      metric: 'g_sw=4.90 kPa, n_ULS=16.06 kPa, M_root = n L²/2 = 32.12 kN·m/m',
      formula: 'g_sw = 24.5×0.2 = 4.90 kPa; n = 1.4(6.90)+1.6(4.0) = 16.06 kPa; M = 16.06×2²/2 = 32.12 kN·m/m',
      unit: 'kPa, kN·m/m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Cantilever solid slab, CoP Concrete 2013 Cl. 6.1.3 & Cl. 9.4',
    },
  },
  {
    id: 'SL4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'slab',
    titleZh: '商廈無梁樓蓋連柱帽落板與開孔沖切（Cl. 6.1.5.7）',
    titleEn: 'Commercial Flat Slab with Drop Panel & Opening Punching (Cl. 6.1.5.7)',
    summaryZh: '8.0×8.0 m、h=275 mm 連 125 mm Drop Panel 及 400×400 開孔，核對柱周界 Eq. 6.42 剪應力與多圈沖切。',
    summaryEn: '8.0×8.0 m, h=275 mm with 125 mm drop & 400×400 opening; checks column-face Eq. 6.42 and punching rings.',
    stationHint: 'Column Face u_0 & 1.5d Ring',
    payload: { inputs: sl4Inputs },
    independentRef: {
      metric: 'SW=6.7375 kPa, n_ULS=19.3325 kPa, Punching applicable = true',
      formula: 'g_sw = 24.5×0.275 = 6.7375 kPa; n = 1.4(6.7375+2.5)+1.6(4.0) = 19.3325 kPa',
      unit: 'kPa',
      toleranceDesc: 'Rel. err < 0.5%; punching applicable exact',
      applicability: 'Flat slab with drop panel & opening, CoP Concrete 2013 Cl. 6.1.5.6–6.1.5.7 Fig. 6.14',
    },
  },
  {
    id: 'SL5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'slab',
    titleZh: '停車場大跨度井字／密肋樓板（Cl. 6.1.4 Waffle Slab）',
    titleEn: 'Carpark Long-Span Waffle / Ribbed Slab (Cl. 6.1.4)',
    summaryZh: '9.6×9.6 m、總厚 450 mm（100 mm 翼緣 + 175 mm 肋寬 @ 900 mm），核對等效自重與肋部單向抗剪。',
    summaryEn: '9.6×9.6 m, h=450 mm (100 mm topping + 175 mm ribs @ 900 mm); checks waffle equivalent self-weight and rib shear.',
    stationHint: 'Solid Head Perimeter & Rib',
    payload: { inputs: sl5Inputs },
    independentRef: {
      metric: 'Waffle equivalent thickness & n_ULS (Cl. 6.1.4)',
      formula: 'h_eq = t_top + (h - t_top)·(2 s b_w - b_w²)/s² = 0.1 + 0.35×(2·0.9·0.175 - 0.175²)/0.9² = 0.2229 m',
      unit: 'kPa',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Two-way waffle slab, CoP Concrete 2013 Cl. 6.1.4',
    },
  },
];

// ======================== 4. WALL (WL1–WL5) ========================

const wl1Inputs: WallInputs = {
  ...DEFAULT_WALL,
  heightM: 6,
  lengthM: 3,
  thicknessMm: 250,
  topHkN: 120,
  udlKNm: 20,
  topNkN: 800,
  includeSelfWeight: true,
  gammaG: 1.4,
};
const wl2Inputs: WallInputs = {
  ...DEFAULT_WALL,
  heightM: 6,
  lengthM: 3,
  thicknessMm: 250,
  topHkN: -30,
  udlKNm: 10,
  topNkN: 600,
  includeSelfWeight: true,
  gammaG: 1.4,
};
const wl3Inputs: WallInputs = { ...wl1Inputs, includeSelfWeight: false };
const wl4Inputs: WallInputs = {
  ...DEFAULT_WALL,
  heightM: 4,
  lengthM: 1,
  thicknessMm: 250,
  topHkN: 50,
  udlKNm: 10,
  topNkN: 400,
  includeSelfWeight: true,
  gammaG: 1.4,
};
const wl5Inputs: WallInputs = {
  ...DEFAULT_WALL,
  heightM: 8,
  lengthM: 4,
  thicknessMm: 300,
  topHkN: 150,
  udlKNm: 25,
  topNkN: 1200,
  includeSelfWeight: true,
  gammaG: 1.4,
};

export const WALL_WORKED_EXAMPLES: WallWorkedExample[] = [
  {
    id: 'WL1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'wall',
    titleZh: '標準 6 m 懸臂剪力牆（底部控制彎矩與同截面 N/V/M）',
    titleEn: 'Standard 6 m Cantilever Shear Wall (Base-Governing N/V/M)',
    summaryZh: 'H=6 m、L=3 m、t=250 mm，核對底部 z=0 m 帶符號全牆內力 N=954.35 kN、V=240 kN、M=1080 kN·m 及每米豎筋。',
    summaryEn: 'H=6 m, L=3 m, t=250 mm; checks base z=0 signed full-wall N=954.35 kN, V=240 kN, M=1080 kN·m and per-m bars.',
    stationHint: 'z = 0.00 m (Wall Base)',
    payload: { inputs: wl1Inputs, bars: { ...DEFAULT_WALL_BARS }, stationM: 0 },
    independentRef: {
      metric: 'z=0: N=954.35 kN, V=240.00 kN, M=1080.00 kN·m (First-Order Only)',
      formula: 'w_d = 1.4×24.5×3×0.25 = 25.725 kN/m; N(0)=800+6×25.725; V(0)=120+20×6; M(0)=120×6+20×6²/2',
      unit: 'kN, kN·m',
      toleranceDesc: 'Rel. err < 0.5% (exact < 0.01%)',
      applicability: 'Cantilever wall L/t=12 > 4; first-order actions only (no full-wall capacity verdict)',
    },
    singleParamExercise: {
      field: 'includeSelfWeight',
      fromValue: 'true',
      toValue: 'false',
      noteZh: '關閉自重後僅 N(0) 由 954.35 減至 800.00 kN；水平剪力 V=240 kN 與彎矩 M=1080 kN·m 完全不變（見 WL3）。',
      noteEn: 'Switching self-weight OFF changes only N(0) from 954.35 to 800.00 kN; V=240 kN and M=1080 kN·m stay identical (see WL3).',
    },
  },
  {
    id: 'WL2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'wall',
    titleZh: '反向頂部水平力 — 牆身內部 V = 0 控制極值截面',
    titleEn: 'Reversing Tip Lateral Force — Interior V = 0 Moment Extremum',
    summaryZh: 'P=-30 kN 與 q=+10 kN/m 反向作用，於牆身內部 z=3.00 m 出現剪力過零點 V=0 與最大負彎矩 M=-45.00 kN·m。',
    summaryEn: 'Opposing P=-30 kN & q=+10 kN/m produces an interior V=0 stationary point at z=3.00 m with M=-45.00 kN·m.',
    stationHint: 'z = 3.00 m (Interior V = 0)',
    payload: { inputs: wl2Inputs, bars: { ...DEFAULT_WALL_BARS }, stationM: 3.0 },
    independentRef: {
      metric: 'z* = H + P/q = 3.00 m: V(3)=0 kN, M(3)=-45.00 kN·m (Governing |M|)',
      formula: 'V(z) = -30 + 10(6-z) = 0 ⇒ z=3.0 m; M(3) = -30×3 + 10×3²/2 = -45.0 kN·m',
      unit: 'm, kN, kN·m',
      toleranceDesc: '|V(3)| < 0.001 kN; M rel. err < 0.5%',
      applicability: 'Interior moment extremum discovery under reversing lateral loads',
    },
  },
  {
    id: 'WL3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'wall',
    titleZh: '關閉自重對照算例 — 驗證 V / M 嚴格不變',
    titleEn: 'Self-Weight OFF Reference — Verifying V & M Invariance',
    summaryZh: '與 WL1 同幾何及水平荷載但關閉自重，核對 N(0)=800.00 kN、V(0)=240.00 kN、M(0)=1080.00 kN·m。',
    summaryEn: 'Same geometry & lateral loads as WL1 with self-weight OFF; verifies N(0)=800 kN while V and M remain unchanged.',
    stationHint: 'z = 0.00 m (Wall Base)',
    payload: { inputs: wl3Inputs, bars: { ...DEFAULT_WALL_BARS }, stationM: 0 },
    independentRef: {
      metric: 'z=0: N=800.00 kN (SW=0), V=240.00 kN, M=1080.00 kN·m',
      formula: 'w_d = 0 ⇒ N(0) = N_t = 800 kN; V(0), M(0) identical to WL1',
      unit: 'kN, kN·m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Self-weight isolation check',
    },
  },
  {
    id: 'WL4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'wall',
    titleZh: '牆長厚比門檻 L/t = 4.00 — 阻斷牆體分析（Cl. 1.4.4）',
    titleEn: 'Wall Aspect Gate L/t = 4.00 — Wall Analysis Blocked (Cl. 1.4.4)',
    summaryZh: 'L=1.0 m、t=250 mm（L/t = 4.0 ≤ 4），依 Cl. 1.4.4 歸類為柱而非牆，觸發 Fail-Closed 阻斷內力圖並隱藏牆身結果。',
    summaryEn: 'L=1.0 m, t=250 mm (L/t = 4.0 ≤ 4); classified as column per Cl. 1.4.4, triggering fail-closed wall analysis gate.',
    stationHint: 'Blocked (L/t = 4.00 ≤ 4)',
    payload: { inputs: wl4Inputs, bars: { ...DEFAULT_WALL_BARS }, stationM: 0 },
    independentRef: {
      metric: 'valid = false, L/t = 4.00 ≤ 4 (Blocked per CoP Cl. 1.4.4)',
      formula: 'L/t = 1000 / 250 = 4.00 ≤ 4 ⇒ Column classification, wall analysis blocked',
      unit: '—',
      toleranceDesc: 'Exact fail-closed block & hidden actions',
      applicability: 'HK CoP Concrete 2013 Cl. 1.4.4 (Wall requires L/t > 4)',
    },
  },
  {
    id: 'WL5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'wall',
    titleZh: '高牆每米豎筋面積不足與超間距局部不符（Cl. 9.6.2）',
    titleEn: 'Tall Wall Local Vertical Bar Area & Spacing Fail (Cl. 9.6.2)',
    summaryZh: 'H=8 m、L=4 m、t=300 mm 配 T10@450 EF，實配 349 mm²/m < 最小 1200 mm²/m 且 450 > 400 mm，觸發 LOCAL FAIL。',
    summaryEn: 'H=8 m, L=4 m, t=300 mm with T10@450 EF; 349 < 1200 mm²/m and s=450 > 400 mm triggers LOCAL FAIL.',
    stationHint: 'z = 0.00 m (Local Bar Check)',
    payload: { inputs: wl5Inputs, bars: { verticalDiaMm: 10, verticalSpacingMm: 450 }, stationM: 0 },
    independentRef: {
      metric: 'A_s,prov = 349.07 mm²/m < A_s,min = 1200 mm²/m (0.4%); s = 450 > 400 mm ⇒ FAIL',
      formula: 'A_s = 2×(π·10²/4)×(1000/450) = 349.07 mm²/m; A_min = 0.004×300×1000 = 1200 mm²/m',
      unit: 'mm²/m, mm',
      toleranceDesc: 'Rel. err < 0.5%; exact LOCAL FAIL status',
      applicability: 'HK CoP Concrete 2013 Cl. 9.6.2 & Table 9.1 (local vertical bar check only)',
    },
  },
];

// ======================== 5. STAIRCASE (ST1–ST5) ========================

const st1Inputs: StairInputs = { ...DEFAULT_STAIR }; // finishesKPa = 1.0, imposedKPa = 4.0 (Fixed Errata Baseline!)
const st2Inputs: StairInputs = {
  ...DEFAULT_STAIR,
  steps: 14,
  riseMm: 160,
  goingMm: 280,
  widthM: 1.8,
  waistMm: 225,
  fcu: 40,
  barDiaMm: 16,
  barSpacingMm: 150,
  finishesKPa: 1.0,
  imposedKPa: 5.0,
};
const st3Inputs: StairInputs = {
  ...DEFAULT_STAIR,
  supportLeftMm: 300,
  supportRightMm: 300,
};
const st4Inputs: StairInputs = {
  ...DEFAULT_STAIR,
  steps: 15,
  riseMm: 165,
  goingMm: 275,
  waistMm: 150,
  barDiaMm: 10,
  barSpacingMm: 250,
  finishesKPa: 1.0,
  imposedKPa: 4.0,
};
const st5Inputs: StairInputs = {
  ...DEFAULT_STAIR,
  widthM: 0.8,
  includeSelfWeight: false,
};

export const STAIR_WORKED_EXAMPLES: StairWorkedExample[] = [
  {
    id: 'ST1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'staircase',
    titleZh: '標準 12 級直線梯段（基準算例 · 面層 1.0 kPa）',
    titleEn: 'Standard 12-Step Straight Flight (Baseline · Finishes 1.0 kPa)',
    summaryZh: '12 級 r=150/g=300 mm、t=200 mm、B=1.2 m、面層 1.0 kPa、活載 4.0 kPa；核對水平投影自重 7.316 kPa、w_ULS=18.042 kN/m、M_max=29.228 kN·m/m 與斜面局部 V/N。',
    summaryEn: '12 steps r=150/g=300 mm, t=200 mm, B=1.2 m, finishes 1.0 kPa, Q_k 4.0 kPa; checks plan SW=7.316 kPa, w_ULS=18.042 kN/m, M_max=29.228 kN·m/m, and inclined V/N.',
    stationHint: 'x/L = 0.25 (x = 0.90 m)',
    payload: { inputs: st1Inputs, stationRatio: 0.25 },
    independentRef: {
      metric: 'SW=7.3159 kPa, w_ULS=18.0422 kN/m, M_max=29.2284 kN·m/m, R_strip=32.476 kN/m, R_total=38.971 kN',
      formula: 'cosθ=0.30/√(0.30²+0.15²); g_sw=24.5(0.20/cosθ+0.075)=7.31587 kPa; w_u=1.4(g_sw+1.0)+1.6(4.0)=18.0422 kN/m',
      unit: 'kPa, kN/m, kN·m/m, kN',
      toleranceDesc: 'Rel. err < 0.5% (exact < 0.01%)',
      applicability: 'Simply-supported straight flight, CoP Concrete 2013 Cl. 6.6.1–6.6.2 (finishes=1.0 kPa baseline)',
    },
    singleParamExercise: {
      field: 'finishesKPa',
      fromValue: '1.0 kPa',
      toValue: '1.5 kPa',
      noteZh: '只把面層恆載由 1.0 改為 1.5 kPa（跨度與坡度不變）：w_ULS 由 18.0422 增至 18.7422 kN/m（+0.700 kN/m），跨中彎矩增至 30.3624 kN·m/m。',
      noteEn: 'Changing ONLY finishes from 1.0 to 1.5 kPa (span & slope unchanged): w_ULS increases from 18.0422 to 18.7422 kN/m (+0.700 kN/m); M_max becomes 30.3624 kN·m/m.',
    },
  },
  {
    id: 'ST2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'staircase',
    titleZh: '商廈高人流寬梯段（Q_k = 5.0 kPa · B = 1.80 m）',
    titleEn: 'High-Occupancy Commercial Flight (Q_k = 5.0 kPa · B = 1.80 m)',
    summaryZh: '14 級 r=160/g=280 mm、t=225 mm、B=1.80 m、C40、T16@150，核對每米板帶反力與全梯寬 1.8 m 總反力分列。',
    summaryEn: '14 steps r=160/g=280 mm, t=225 mm, B=1.80 m, C40, T16@150; separates per-m strip reaction from full 1.8 m flight reaction.',
    stationHint: 'x/L = 0.50 (Midspan)',
    payload: { inputs: st2Inputs, stationRatio: 0.5 },
    independentRef: {
      metric: 'w_ULS, M_max, R_strip vs R_full = B × R_strip',
      formula: 'cosθ=0.28/√(0.28²+0.16²); L_eff = min(L_clear+s_avg, L_clear+d); R_full = 1.8 × R_strip',
      unit: 'kN/m, kN·m/m, kN',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'CoP Concrete 2013 Cl. 6.6.1.3 & DIL 2011 Class 8 Table 3.9',
    },
  },
  {
    id: 'ST3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'staircase',
    titleZh: '寬支承墊塊有效跨度控制（淨跨 + 有效深度 d 控制）',
    titleEn: 'Wide Bearing Effective Span Control (Clear Span + d Governs)',
    summaryZh: '上下支承寬各 300 mm（中心距 3.600 m、淨跨 3.300 m），令「淨跨 + d = 3.469 m」小於「中心距 3.600 m」，觸發 Cl. 6.6.1.3 較小值分支。',
    summaryEn: '300 mm lower/upper bearings (3.600 m c/c, 3.300 m clear) make clear span + d (3.469 m) < 3.600 m c/c, governing Cl. 6.6.1.3.',
    stationHint: 'x/L = 0.25 (Inclined Cut)',
    payload: { inputs: st3Inputs, stationRatio: 0.25 },
    independentRef: {
      metric: 'L_eff = min(3.600, 3.300+0.169) = 3.469 m (Clear+d governs)',
      formula: 'd = 200 - 25 - 12/2 = 169 mm; L_clear = 3.600 - 0.300 = 3.300 m; L_eff = min(3.600, 3.469) = 3.469 m',
      unit: 'm',
      toleranceDesc: 'Rel. err < 0.5%; exact governing branch',
      applicability: 'HK CoP Concrete 2013 Cl. 6.6.1.3 effective span',
    },
  },
  {
    id: 'ST4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'staircase',
    titleZh: '薄腰板疏配筋觸發局部彎曲不足（LOCAL FAIL）',
    titleEn: 'Thin Waist Under-Reinforced Flight (LOCAL FAIL)',
    summaryZh: '15 級、腰板僅 150 mm、T10@250（314 mm²/m），跨中彎曲需求超越實配鋼筋，核對條件式 LOCAL FAIL 不被誤判。',
    summaryEn: '15 steps, 150 mm waist, T10@250 (314 mm²/m); flexural demand exceeds provided steel, asserting conditional LOCAL FAIL.',
    stationHint: 'x/L = 0.50 (Midspan FAIL)',
    payload: { inputs: st4Inputs, stationRatio: 0.5 },
    independentRef: {
      metric: 'A_s,prov = 314.16 mm²/m < A_s,req ⇒ flexureStatus = fail',
      formula: 'A_s,prov = (π·10²/4)×(1000/250) = 314.16 mm²/m < A_s,req',
      unit: 'mm²/m',
      toleranceDesc: 'Exact fail status (never rounded to pass)',
      applicability: 'Conditional midspan flexure failure verification',
    },
  },
  {
    id: 'ST5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'staircase',
    titleZh: '窄梯寬 B = 0.80 m 寬度邊界與關閉自重敏感度',
    titleEn: 'Narrow Flight B = 0.80 m & Self-Weight OFF Sensitivity',
    summaryZh: 'B=0.80 m < 1.0 m 且關閉自重，核對每米設計荷載降至 1.4×1.0+1.6×4.0 = 7.80 kN/m 與全梯寬反力 0.80×R_strip。',
    summaryEn: 'B=0.80 m < 1.0 m with self-weight OFF; verifies w_ULS = 7.80 kN/m and full-flight reaction = 0.80 × R_strip.',
    stationHint: 'x/L = 0.25 (SW OFF)',
    payload: { inputs: st5Inputs, stationRatio: 0.25 },
    independentRef: {
      metric: 'w_ULS = 7.800 kN/m, M_max = 12.636 kN·m/m, R_full = 0.80 × R_strip',
      formula: 'SW OFF ⇒ w_u = 1.4(1.0)+1.6(4.0) = 7.80 kN/m; M_max = 7.80×3.6²/8 = 12.636 kN·m/m',
      unit: 'kN/m, kN·m/m',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Self-weight OFF isolation & narrow-width Cl. 6.6.1.1 / strip scaling check',
    },
  },
];

export const PAD_FOOTING_WORKED_EXAMPLES: PadFootingWorkedExample[] = [
  {
    id: 'PF1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pad-footing',
    titleZh: '純軸心方形獨立基礎基準（2.4×2.4×0.55 m，全項手算校核）',
    titleEn: 'Concentric Square RC Pad Footing Baseline (2.4×2.4×0.55 m)',
    summaryZh: 'C35、450×450 柱、qa=250 kPa (Gross)、N_SLS=900 kN、N_ULS=1320 kN、T16@150 雙向底筋；均布地基反力、柱面抗彎、1.0d 單向剪及 1.5d 沖切全項手算對照。',
    summaryEn: 'C35, 450×450 col, qa=250 kPa (gross), N_SLS=900 kN, N_ULS=1320 kN, T16@150 both ways; uniform bearing, flexure, 1.0d shear & 1.5d punching baseline.',
    stationHint: 'Column Face & 1.0d / 1.5d Perimeters',
    payload: { inputs: { ...DEFAULT_PAD_FOOTING_INPUTS } },
    independentRef: {
      metric: 'q_gross=176.925 kPa, M_ux=M_uy=261.422 kNm, all RC checks PASS',
      formula: 'q = 900/5.76 + 24.5(0.55) + 18(0.4) = 176.925 kPa; M = 2.4×(1320/5.76)×0.975²/2 = 261.422 kNm',
      unit: 'kPa, kNm',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'BD Foundation Code 2017 Cl. 4.2 & Concrete CoP 2013 Cl. 6.7.1–6.7.2',
    },
  },
  {
    id: 'PF2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pad-footing',
    titleZh: '單向偏心全基底受壓梯形反力（核內 e < L/6）',
    titleEn: 'Uniaxial Eccentric Full-Contact Trapezoidal Bearing (e < L/6)',
    summaryZh: '2.8×2.4×0.60 m 矩形基礎承受 N_SLS=1000 kN、Mx_SLS=280 kNm（核比 < 1.0），驗算梯形積分平衡、不對稱懸挑彎矩與偏心沖切警示。',
    summaryEn: '2.8×2.4×0.60 m rectangular footing under N_SLS=1000 kN, Mx_SLS=280 kNm (kern < 1.0); checks trapezoidal bearing equilibrium and eccentric punching warning.',
    stationHint: 'Max Pressure Edge (+Lx/2) & Column Face',
    payload: {
      inputs: {
        ...DEFAULT_PAD_FOOTING_INPUTS,
        soilBearingKPa: 300,
        soilProvenanceNote: 'BD CoP Foundations 2017 Table 2.1 Cat. 3(a) Very Dense CDG (300 kPa, GI Verified)',
        lxM: 2.8,
        lyM: 2.4,
        thicknessMm: 600,
        nSlsKN: 1000,
        mxSlsKNm: 280,
        mySlsKNm: 0,
        nUlsKN: 1450,
        mxUlsKNm: 400,
        myUlsKNm: 0,
        barDiaX: 20,
        barSpacingXMm: 150,
      },
    },
    independentRef: {
      metric: 'q_max=259.91 / q_min=81.61 kPa (Gross) → adjust qa=300 kPa; exact integral residual = 0',
      formula: 'q = N_tot/A ± 6Mx/(Ly Lx²); M_ux = Ly·a²·(p_face/6 + p_edge/3)',
      unit: 'kPa, kNm',
      toleranceDesc: 'Rel. err < 0.5%',
      applicability: 'Linear trapezoidal soil reaction inside middle-third',
    },
  },
  {
    id: 'PF3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pad-footing',
    titleZh: '中三分之一核心邊界（q_min = 0.00 kPa 零拉臨界警告）',
    titleEn: 'Exact Middle-Third Boundary (q_min = 0.00 kPa Zero-Tension Warning)',
    summaryZh: '精準設定 N_tot=1000.00 kN、Mx_SLS=400.00 kNm（e_x = 0.40 m = Lx/6），使最小基底壓應力恰好為 0.00 kPa，核對系統發出 WARN 而非誤報脫空或靜默通過。',
    summaryEn: 'Exact N_tot=1000.00 kN, Mx_SLS=400.00 kNm (e_x = 0.40 m = Lx/6) gives q_min = 0.00 kPa exactly, triggering WARN at the zero-tension boundary.',
    stationHint: 'Zero-Pressure Edge (-Lx/2)',
    payload: {
      inputs: {
        ...DEFAULT_PAD_FOOTING_INPUTS,
        soilBearingKPa: 380,
        nSlsKN: 880.912,
        mxSlsKNm: 400,
        mySlsKNm: 0,
        nUlsKN: 1320,
        mxUlsKNm: 500,
        myUlsKNm: 0,
        barDiaX: 20,
        barSpacingXMm: 150,
      },
    },
    independentRef: {
      metric: 'q_min = 0.000 kPa (exact boundary), q_max = 347.222 kPa <= 380 kPa ⇒ WARN',
      formula: 'e_x = 400 / 1000 = 0.400 m = L_x / 6 ⇒ 6e_x/L_x = 1.000, q_min = 0',
      unit: 'kPa',
      toleranceDesc: 'Exact boundary detection (±0.0001 kPa)',
      applicability: 'Middle-third zero-tension boundary guard',
    },
  },
  {
    id: 'PF4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pad-footing',
    titleZh: '雙向偏心部分脫空 Fail-Closed 封鎖（q_min < 0，絕不歸零）',
    titleEn: 'Biaxial Partial Uplift Fail-Closed Block (q_min < 0, Unclamped)',
    summaryZh: '大雙向彎矩（Mx_SLS=420, My_SLS=180 kNm）令角點出現負壓脫空（核比 > 1.0），驗證系統以紅斜線標示脫空區、拒絕將負壓歸零，並同步封鎖承載力與 RC 通過結論。',
    summaryEn: 'Large biaxial moments (Mx_SLS=420, My_SLS=180 kNm) cause corner tension (kern > 1.0), triggering Fail-Closed BLOCKED with hatched uplift zone and no zero-clamping.',
    stationHint: 'Uplift Corner (-Lx/2, -Ly/2)',
    payload: {
      inputs: {
        ...DEFAULT_PAD_FOOTING_INPUTS,
        nSlsKN: 700,
        mxSlsKNm: 420,
        mySlsKNm: 180,
        nUlsKN: 1000,
        mxUlsKNm: 600,
        myUlsKNm: 260,
      },
    },
    independentRef: {
      metric: 'q_min = -118.29 kPa < 0 ⇒ BLOCKED (fail-closed, never clamped to 0)',
      formula: 'q_min = N_tot/A - 6(|Mx|+|My|)/L³ < 0 ⇒ SLS & ULS BLOCKED',
      unit: 'kPa',
      toleranceDesc: 'Exact fail-closed blocked state',
      applicability: 'Partial uplift beyond linear full-contact theory',
    },
  },
  {
    id: 'PF5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pad-footing',
    titleZh: '薄板沖切剪力超限對比（h=350 mm FAIL → 改厚 550 mm PASS）',
    titleEn: 'Punching-Shear-Governing Thin Pad (h=350 mm FAIL vs 550 mm PASS)',
    summaryZh: '2.6×2.6×0.35 m 薄獨立基礎受 N_ULS=1650 kN（400×400 柱），1.5d 沖切剪應力超越 Table 6.3 vc 觸發 FAIL；只將厚度由 350 mm 增至 550 mm 即恢復 PASS。',
    summaryEn: '2.6×2.6×0.35 m thin pad under N_ULS=1650 kN (400×400 col) fails 1.5d punching (v1 > vc); thickening h from 350 mm to 550 mm recovers PASS.',
    stationHint: '1.5d Punching Perimeter',
    payload: {
      inputs: {
        ...DEFAULT_PAD_FOOTING_INPUTS,
        lxM: 2.6,
        lyM: 2.6,
        thicknessMm: 350,
        colCxMm: 400,
        colCyMm: 400,
        nSlsKN: 1100,
        nUlsKN: 1650,
        barDiaX: 20,
        barSpacingXMm: 150,
        barDiaY: 20,
        barSpacingYMm: 150,
      },
    },
    independentRef: {
      metric: 'h=350 mm: v1 > vc (FAIL); single-param h=550 mm: v1 < vc (PASS)',
      formula: 'v1 = (N_ULS - p_avg·A_in)/(u1·d_avg) vs Table 6.3 vc',
      unit: 'MPa',
      toleranceDesc: 'Rel. err < 0.5%; exact FAIL → PASS transition',
      applicability: 'CoP Concrete 2013 Cl. 6.7.2.4(b) punching shear thickness control',
    },
    singleParamExercise: {
      field: 'thicknessMm',
      fromValue: '350 mm',
      toValue: '550 mm',
      noteZh: '只改一項練習：將底板厚 h 由 350 mm 增至 550 mm，1.5d 沖切剪應力即降至 vc 以下轉為 PASS。',
      noteEn: 'Single-parameter exercise: thicken h from 350 mm to 550 mm to drop punching shear v1 below vc (PASS).',
    },
  },
];

// ======================== 7. PILE CAP (PC1–PC5) ========================

const pc1Inputs: PileCapInputs = clone(DEFAULT_PILE_CAP_INPUTS);

const pc2Inputs: PileCapInputs = {
  ...clone(DEFAULT_PILE_CAP_INPUTS),
  pileCount: 2,
  pileDiaMm: 600,
  pileSpacingXMm: 1800,
  pileSpacingYMm: 1800,
  edgeClearanceMm: 150,
  thicknessMm: 850,
  colCxMm: 450,
  colCyMm: 450,
  coverMm: 75,
  fcu: 40,
  steelGrade: '500B',
  barDiaXMm: 25,
  barCountX: 8,
  barDiaYMm: 12,
  barCountY: 8,
  gkKN: 1600,
  qkKN: 900,
  mxSlsKNm: 150,
  mySlsKNm: 0,
  mxUlsKNm: 210,
  myUlsKNm: 0,
  includeCapSelfWeight: true,
  pileAllowableLoadKN: 1600,
  pileProvenanceNote: 'BD CoP Foundations 2017 Ch. 5 · Ø600 Driven H/Bored Pile Static Load Test (P_allow=1600 kN)',
};

const pc3Inputs: PileCapInputs = {
  ...clone(DEFAULT_PILE_CAP_INPUTS),
  pileCount: 3,
  pileDiaMm: 600,
  pileSpacingXMm: 1800,
  pileSpacingYMm: 1800,
  edgeClearanceMm: 150,
  thicknessMm: 1200,
  colCxMm: 500,
  colCyMm: 500,
  coverMm: 75,
  fcu: 40,
  steelGrade: '500B',
  barDiaXMm: 25,
  barCountX: 7,
  barDiaYMm: 25,
  barCountY: 7,
  gkKN: 1600,
  qkKN: 800,
  mxSlsKNm: 0,
  mySlsKNm: 0,
  mxUlsKNm: 0,
  myUlsKNm: 0,
  includeCapSelfWeight: true,
  pileAllowableLoadKN: 1000,
  pileProvenanceNote: 'BD CoP Foundations 2017 Ch. 5 · Ø600 Equilateral 3-Pile Group (P_allow=1000 kN)',
};

const pc4Inputs: PileCapInputs = {
  ...clone(DEFAULT_PILE_CAP_INPUTS),
  pileCount: 4,
  pileDiaMm: 400,
  pileSpacingXMm: 1800,
  pileSpacingYMm: 1800,
  edgeClearanceMm: 150,
  thicknessMm: 550,
  colCxMm: 400,
  colCyMm: 400,
  coverMm: 75,
  fcu: 35,
  steelGrade: '500B',
  barDiaXMm: 20,
  barCountX: 16,
  barDiaYMm: 20,
  barCountY: 16,
  concentrateBarsInPileBands: false,
  gkKN: 800,
  qkKN: 500,
  mxSlsKNm: 0,
  mySlsKNm: 0,
  mxUlsKNm: 0,
  myUlsKNm: 0,
  includeCapSelfWeight: false,
  pileAllowableLoadKN: 450,
  pileProvenanceNote: 'BD CoP Foundations 2017 Ch. 5 · Wide-Spacing Ø400 Group L/φ=4.50 (P_allow=450 kN)',
};

const pc5Inputs: PileCapInputs = {
  ...clone(DEFAULT_PILE_CAP_INPUTS),
  pileCount: 4,
  pileDiaMm: 500,
  pileSpacingXMm: 1500,
  pileSpacingYMm: 1500,
  edgeClearanceMm: 150,
  thicknessMm: 800,
  colCxMm: 450,
  colCyMm: 450,
  coverMm: 75,
  fcu: 40,
  steelGrade: '500B',
  barDiaXMm: 25,
  barCountX: 10,
  barDiaYMm: 25,
  barCountY: 10,
  gkKN: 600,
  qkKN: 200,
  mxSlsKNm: 1400,
  mySlsKNm: 0,
  mxUlsKNm: 1960,
  myUlsKNm: 0,
  includeCapSelfWeight: false,
  pileAllowableLoadKN: 1200,
  pileProvenanceNote: 'BD CoP Foundations 2017 Ch. 5 · Wind Overturning Uplift Gate Test (P_allow=1200 kN)',
};

export const PILE_CAP_WORKED_EXAMPLES: PileCapWorkedExample[] = [
  {
    id: 'PC1',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pile-cap',
    titleZh: '標準四樁方形承台（IVE CH7 §7.2.4 基準算例）',
    titleEn: 'Standard 4-Pile Square Cap (IVE CON4339 CH7 §7.2.4 Benchmark)',
    summaryZh: '4 支 Ø450 基樁、L=1350 mm（L/φ=3.0）、承台 2.1×2.1×0.70 m、C35、11T20、Gk=1100 / Qk=600 kN（Fu=2500 kN），精確對標 CH7 桁架類比 T=FuL/8d 與 0.2φ 增強抗剪。',
    summaryEn: '4 × Ø450 piles at L=1350 mm (L/φ=3.0), 2.1×2.1×0.70 m cap, C35, 11T20, Fu=2500 kN; exact IVE CH7 §7.2.4 benchmark for T=FuL/8d & 0.2φ enhanced shear.',
    stationHint: '4-Pile Truss · av = 327.5 mm (0.2φ inside pile)',
    payload: { inputs: pc1Inputs },
    independentRef: {
      metric: 'd=595 mm, T=709.0 kN/chord, As,req=3260 mm², vmax=2.47 MPa, av=327.5 mm, vc=0.417 MPa, vc,enh=1.136 MPa, v=1.000 MPa (PASS)',
      formula: 'T=Fu·L/(8d); av=(L-c-φ)/2+0.2φ; vc,enh=vc·(1.5d/av)',
      unit: 'kN / mm² / MPa',
      toleranceDesc: '相對誤差 < 0.5%',
      applicability: 'HKCP-2013 Cl. 6.7.3.1–6.7.3.3, Fig. 6.19 & IVE CON4339 CH7 §7.2.4',
    },
    singleParamExercise: {
      field: 'gkKN / qkKN / pileDiaMm / barCountX',
      fromValue: '1100/600/450/11',
      toValue: '1200/750/460/13 (CH7 Q.3)',
      noteZh: 'IVE CH7 自測題 Q.3 練習：改為 Gk=1200、Qk=750 kN（Fu=2880 kN）、Ø460 樁與 13T20，As,req 升至 3755 mm²、vmax=2.85 MPa、av=324.5 mm、vc,enh=1.21 MPa，L/φ=2.93≤3 仍豁免沖切。',
      noteEn: 'IVE CH7 Self-Assessment Q.3 exercise: change to Gk=1200, Qk=750 kN (Fu=2880 kN), Ø460 pile & 13T20 -> As,req=3755 mm², vmax=2.85 MPa, av=324.5 mm, vc,enh=1.21 MPa.',
    },
  },
  {
    id: 'PC2',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pile-cap',
    titleZh: '兩樁深梁式承台（含單向偏心 Mx 與承台自重）',
    titleEn: '2-Pile Beam-Type Cap (Eccentric Mx & Cap Self-Weight)',
    summaryZh: '2 支 Ø600 基樁、L=1800 mm（L/φ=3.0）、承台 2.7×0.9×0.85 m、C40、8T25、計入自重 50.6 kN 與偏心 Mx（150 SLS / 210 ULS kN·m），驗證 2-Pile 桁架 T=Pmax·L/(2d) 與 2d/av 梁式短剪跨增強。',
    summaryEn: '2 × Ø600 piles at L=1800 mm, 2.7×0.9×0.85 m cap, C40, 8T25, incl. self-weight and eccentric Mx; verifies 2-pile T=Pmax·L/(2d) & 2d/av beam shear enhancement.',
    stationHint: '2-Pile Cap · Beam Shear Enhancement 2d/av',
    payload: { inputs: pc2Inputs },
    independentRef: {
      metric: 'P_SLS,max = 1358.6 kN ≤ 1600, d = 762.5 mm, T = 2079.9 kN, 2d/av enhancement PASS',
      formula: 'P_i = N/2 ± Mx/L; T = P_max·L/(2d); vc,enh = vc·(2d/av)',
      unit: 'kN / MPa',
      toleranceDesc: '相對誤差 < 0.5%',
      applicability: 'HKCP-2013 Cl. 6.7.3.2–6.7.3.3 & Cl. 6.1.2.5(g) (My = 0; ground tie beam required for My)',
    },
  },
  {
    id: 'PC3',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pile-cap',
    titleZh: '等邊三角形三樁承台（T = Fu·L / 9d 環帶拉力）',
    titleEn: 'Equilateral 3-Pile Triangular Cap (T = Fu·L / 9d Band Tie)',
    summaryZh: '3 支 Ø600 等邊三角形基樁（L=1800 mm, h=1200 mm = 2φ, C40, 每帶 7T25, Gk=1600 / Qk=800 kN 含自重），驗證等邊三樁形心平衡、環帶拉力 T=Pmax·L/(3d) 與切角三角形 0.2φ 抗剪全項 PASS。',
    summaryEn: '3 × Ø600 equilateral piles (L=1800 mm, h=1200 mm = 2φ, C40, 7T25/band, Gk=1600 / Qk=800 kN incl. cap SW); verifies centroidal symmetry, T=Pmax·L/(3d)=Fu·L/(9d), and truncated-triangle shear PASS.',
    stationHint: '3-Pile Equilateral · T = Fu·L / (9d)',
    payload: { inputs: pc3Inputs },
    independentRef: {
      metric: 'T_band = P_max·L/(3d) = Fu·L/(9d), truncated triangle area & cut width bv exact (PASS)',
      formula: 'T = Fu·L/(9d); av = L/√3 - c/2 - 0.3φ; bv = 2(2r_off + 0.3φ)/√3',
      unit: 'kN / mm² / MPa',
      toleranceDesc: '相對誤差 < 0.5%',
      applicability: 'HKCP-2013 Cl. 6.7.3.2–6.7.3.3 & IVE CON4339 CH7 Table 7.1',
    },
  },
  {
    id: 'PC4',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pile-cap',
    titleZh: '大樁距四樁承台（L/φ = 4.50 > 3 → 觸發 1.5d 沖切與 3φ 帶折減）',
    titleEn: 'Wide-Spacing 4-Pile Cap (L/φ = 4.50 > 3 → 1.5d Punching & 3φ Band)',
    summaryZh: '4 支 Ø400 基樁配 L=1800 mm（L/φ=4.50 > 3.0）及 h=550 mm（16T20 均布未集中、Fu=1920 kN），同步觸發 Cl. 6.7.3.1 1.5φ 拉力帶折減（76% 有效）、Cl. 6.7.3.3 3φ 剪力帶加權與柱周 1.5d 沖切檢核（V_p=1220 kN）。',
    summaryEn: '4 × Ø400 piles at L=1800 mm (L/φ=4.50 > 3.0) with h=550 mm (16T20 uniformly spaced, Fu=1920 kN); activates Cl. 6.7.3.1 1.5φ tie band reduction (76%), 3φ shear strip weighting, and active 1.5d punching (V_p=1220 kN).',
    stationHint: 'Wide Spacing L/φ = 4.50 > 3 · 1.5d Punching Active',
    payload: { inputs: pc4Inputs },
    independentRef: {
      metric: 'L/φ=4.50, bandWidth=1900/2500 mm (76%), vc_eff < vc_enh, V_punch=1220 kN, u1=6940 mm, v1=0.395 MPa',
      formula: 'L/φ = 4.50 > 3 -> 1.5φ tie band + 3φ strip shear weighting + 1.5d punching check',
      unit: 'kN / MPa',
      toleranceDesc: '相對誤差 < 0.5% 暨離散分支精確匹配',
      applicability: 'HKCP-2013 Cl. 6.7.3.1 & Cl. 6.7.3.3 (L > 3φ mandatory rules)',
    },
  },
  {
    id: 'PC5',
    revision: WORKED_EXAMPLES_REVISION,
    solverVersion: WORKED_EXAMPLES_SOLVER_VERSION,
    schemaVersion: WORKED_EXAMPLES_SCHEMA_VERSION,
    element: 'pile-cap',
    titleZh: '大偏心傾覆拉力樁（Fail-Closed 封鎖示範）',
    titleEn: 'High-Eccentricity Tension Pile Uplift (Fail-Closed BLOCKED)',
    summaryZh: '輕軸力（Gk=600, Qk=200 kN）疊加巨幅風傾覆彎矩（Mx_SLS=1400 kN·m）導致迎風側兩樁出現負反力受拉（P_min < 0），系統依安全閘直接封鎖受壓桁架結果（BLOCKED）。',
    summaryEn: 'Light axial load (800 kN SLS) with high overturning Mx=1400 kN·m puts windward piles into tension (P_min < 0), triggering Fail-Closed BLOCKED because compression-only truss analogy is invalid.',
    stationHint: 'Tension Pile Uplift Gate -> BLOCKED',
    payload: { inputs: pc5Inputs },
    independentRef: {
      metric: 'P_min,SLS = -266.7 kN < 0 -> tensionPileDetected = true, blocked = true',
      formula: 'P_min = N/4 - Mx·(L/2)/L² < 0 -> BLOCKED',
      unit: 'kN',
      toleranceDesc: '精確布林封鎖閘',
      applicability: 'CoP Foundations 2017 Ch. 5 & Concrete CoP Cl. 6.7.3 (compression-only truss guard)',
    },
  },
];

export const ALL_WORKED_EXAMPLES: AnyWorkedExample[] = [
  ...BEAM_WORKED_EXAMPLES,
  ...COLUMN_WORKED_EXAMPLES,
  ...SLAB_WORKED_EXAMPLES,
  ...WALL_WORKED_EXAMPLES,
  ...STAIR_WORKED_EXAMPLES,
  ...PAD_FOOTING_WORKED_EXAMPLES,
  ...PILE_CAP_WORKED_EXAMPLES,
];

export function findWorkedExampleById(id: string | null | undefined): AnyWorkedExample | undefined {
  if (!id) return undefined;
  const upper = id.trim().toUpperCase();
  return ALL_WORKED_EXAMPLES.find((ex) => ex.id.toUpperCase() === upper);
}

export function getWorkedExamplesByElement(element: ActiveElement): AnyWorkedExample[] {
  return ALL_WORKED_EXAMPLES.filter((ex) => ex.element === element);
}

/**
 * Shallow + 1-level diff helper to show human-readable modifications
 * relative to a loaded worked example baseline.
 */
export interface ExampleDiffItem {
  path: string;
  baseline: string;
  current: string;
}

function fmtVal(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'boolean') return v ? 'ON' : 'OFF';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : Number(v.toFixed(3)).toString();
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return `[${v.length} items]`;
  return JSON.stringify(v);
}

export function computeExampleDiff(
  baselineObj: Record<string, unknown>,
  currentObj: Record<string, unknown>,
  prefix = ''
): ExampleDiffItem[] {
  const diffs: ExampleDiffItem[] = [];
  const keys = new Set([...Object.keys(baselineObj), ...Object.keys(currentObj)]);
  for (const key of keys) {
    const b = baselineObj[key];
    const c = currentObj[key];
    if (JSON.stringify(b) === JSON.stringify(c)) continue;
    const p = prefix ? `${prefix}.${key}` : key;
    if (
      b &&
      c &&
      typeof b === 'object' &&
      typeof c === 'object' &&
      !Array.isArray(b) &&
      !Array.isArray(c)
    ) {
      diffs.push(
        ...computeExampleDiff(b as Record<string, unknown>, c as Record<string, unknown>, p)
      );
    } else {
      diffs.push({ path: p, baseline: fmtVal(b), current: fmtVal(c) });
    }
  }
  return diffs;
}
