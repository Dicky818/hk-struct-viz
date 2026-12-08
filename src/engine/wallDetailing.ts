import type { WallInputs } from './wallSolver';
import type { CopSourceRef, TraceableStep } from '../types/structural';
import { HKCP_BAR_SIZES } from './hkcpMaterials';

export type WallBars = { verticalDiaMm: number; verticalSpacingMm: number };
export const DEFAULT_WALL_BARS: WallBars = { verticalDiaMm: 12, verticalSpacingMm: 200 };

export interface WallBarsResult {
  /** Availability of the conditional arithmetic only, not verified RC applicability. */
  available: boolean;
  localStatus: 'SATISFIED' | 'NOT_SATISFIED' | 'UNAVAILABLE';
  lengthThicknessRatio: number | null;
  concreteAreaMm2PerM: number | null;
  providedMm2PerM: number | null;
  providedEachFaceMm2PerM: number | null;
  minimumMm2PerM: number | null;
  minimumEachFaceMm2PerM: number | null;
  maximumMm2PerM: number | null;
  rhoPct: number | null;
  spacingLimitMm: number | null;
  checks: { minimum: boolean | null; maximum: boolean | null; spacing: boolean | null; equalFaces: boolean | null };
  errors: string[];
  warnings: string[];
  steps: TraceableStep[];
}

const scope = 'Conditional RC wall detailing only: L/t ≥ 4; reinforcement taken into account in strength analysis; not predominantly out-of-plane bending; uniform equal-face vertical bars away from laps. RC strength applicability is not established by this action-only model.';
const source = (clause: string, pdfPage: number): CopSourceRef => ({
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Feb 2022 / Jun 2023 / Apr 2024 amendments crosschecked: Cl. 9.6.1–9.6.2 unchanged.',
  section: 'Section 9: Detailing', clause, pdfPage, applicabilityGuard: scope,
});
const warnings = [
  '條件式局部檢查，並非整牆 PASS 或承載力設計。/ Conditional local check, not whole-wall PASS or strength design.',
  '須由工程師確認鋼筋計入強度分析且不是以平面外彎曲為主；本內力模型未驗證此條件。/ Engineer must confirm reinforcement is included in strength analysis and bending is not predominantly out-of-plane; the action model does not verify this.',
  '保護層、淨距及兩面鋼筋實際可放置性未驗證；僅排除明顯幾何重疊。/ Cover, clear spacing and actual two-face bar fit are unverified; only obvious geometric overlap is rejected.',
  '水平筋、橫向拉結／箍筋、延性、邊界構件、搭接、錨固、開孔及裂縫控制未檢查。/ Horizontal bars, transverse links/ties, ductility, boundary elements, laps, anchorage, openings and crack control are not checked.',
  '每米均勻配筋量並非整牆截面的 N、V、M；未推算所需強度鋼筋。/ Uniform steel per metre is separate from full-wall N, V, M; required strength reinforcement is not calculated.',
];
const positive = (n: number) => Number.isFinite(n) && n > 0;

/** Geometric density for a repeating 1 m strip, not an integer bar schedule. No material/strength assumptions. */
export function analyzeWallBars(wall: WallInputs, bars: WallBars): WallBarsResult {
  const t = wall?.thicknessMm;
  const lengthM = wall?.lengthM;
  const d = bars?.verticalDiaMm;
  const s = bars?.verticalSpacingMm;
  const errors: string[] = [];
  const geometryValid = positive(t) && positive(lengthM) && positive(wall?.heightM);
  const ratio = geometryValid ? lengthM * 1000 / t : null;
  if (!geometryValid || ratio === null || !Number.isFinite(ratio)) errors.push('尺寸必須為有限正數。/ Geometry must be finite and positive.');
  else if (ratio < 4) errors.push('L/t < 4，不適用 Cl. 9.6.1 牆配筋。/ L/t < 4: Cl. 9.6.1 wall detailing unavailable.');
  if (!positive(d) || !HKCP_BAR_SIZES.some(size => size === d)) errors.push('須使用香港標稱鋼筋直徑。/ Use an allowed HK nominal bar diameter.');
  if (!positive(s)) errors.push('鋼筋間距必須為有限正數。/ Bar spacing must be finite and positive.');
  if (positive(d) && positive(s) && s <= d) errors.push('間距不大於直徑，鄰筋重疊或無淨距。/ Spacing is no greater than diameter: bars overlap or have no clear gap.');
  if (positive(t) && positive(d) && t <= 2 * d) errors.push('厚度不足以容納兩面鋼筋及正淨距／保護層。/ Thickness cannot accommodate two faces with positive clear gap/cover.');
  const result: WallBarsResult = {
    available: false, localStatus: 'UNAVAILABLE', lengthThicknessRatio: ratio !== null && Number.isFinite(ratio) ? ratio : null,
    concreteAreaMm2PerM: null, providedMm2PerM: null, providedEachFaceMm2PerM: null,
    minimumMm2PerM: null, minimumEachFaceMm2PerM: null, maximumMm2PerM: null,
    rhoPct: null, spacingLimitMm: null,
    checks: { minimum: null, maximum: null, spacing: null, equalFaces: null },
    errors, warnings: [...warnings], steps: [],
  };
  if (errors.length) return result;
  const ac = 1000 * t;
  const provided = 2 * (Math.PI * d ** 2 / 4) * 1000 / s;
  const minimum = 0.004 * ac;
  const maximum = 0.04 * ac;
  const spacingLimit = Math.min(3 * t, 400);
  const rho = 100 * provided / ac;
  if (![ac, provided, minimum, maximum, rho, spacingLimit].every(positive)) {
    result.errors.push('計算溢出或精度不足，不能比較。/ Arithmetic overflow or underflow: comparisons unavailable.');
    return result;
  }
  const checks = { minimum: provided >= minimum, maximum: provided <= maximum, spacing: s <= spacingLimit, equalFaces: true };
  Object.assign(result, {
    available: true, localStatus: checks.minimum && checks.maximum && checks.spacing ? 'SATISFIED' : 'NOT_SATISFIED',
    concreteAreaMm2PerM: ac, providedMm2PerM: provided, providedEachFaceMm2PerM: provided / 2,
    minimumMm2PerM: minimum, minimumEachFaceMm2PerM: minimum / 2, maximumMm2PerM: maximum,
    rhoPct: rho, spacingLimitMm: spacingLimit, checks,
  });
  const step = (id: string, title: string, titleEn: string, symbol: string, value: number, unit: string, formula: string, substitution: string, status: TraceableStep['status'], note: string, geometry = false): TraceableStep => ({
    stepId: `wall-bars-${id}`, category: 'DETAILING', title, titleEn, symbol, value, unit,
    formulaLatex: formula, substitutionLatex: substitution, status,
    ...(geometry ? { formulaKind: 'geometry-load' as const } : {}),
    sourcePages: [144], copSource: source('Cl. 9.6.2', 158), note, noteEn: note,
  });
  result.steps = [
    { ...step('applicability', '牆配筋適用條件', 'Wall detailing applicability', 'L/t', ratio!, '—', 'L/t \\ge 4', `${lengthM}\\times1000/${t}=${ratio}`, 'WARN', scope, true), sourcePages: [143], copSource: source('Cl. 9.6.1', 157) },
    step('area', '每米混凝土面積', 'Concrete area per metre', 'A_c', ac, 'mm²/m', 'A_c=1000t', `1000\\times${t}=${ac}`, 'INFO', 'Derived geometry; 1000 mm strip, not whole-wall area.', true),
    step('provided', '兩面實配垂直筋', 'Provided vertical steel, both faces', 'A_{s,v}', provided, 'mm²/m', 'A_{s,v}=2\\frac{\\pi d_v^2}{4}\\frac{1000}{s_v}', `2\\times\\frac{\\pi\\times${d}^2}{4}\\times\\frac{1000}{${s}}=${provided}`, 'INFO', 'Derived uniform bar-area density, not a numbered CoP equation or integer bar count.', true),
    step('minimum', '最小垂直配筋', 'Minimum vertical steel', 'A_{s,min}', minimum, 'mm²/m', 'A_{s,min}=0.004A_c', `0.004\\times${ac}=${minimum};\\quad A_{s,v}=${provided}`, checks.minimum ? 'PASS' : 'FAIL', 'Local minimum only; 0.4% from Cl. 9.6.2. No strength demand checked.'),
    step('faces', '兩面各半', 'Half at each face', 'A_{s,face}', provided / 2, 'mm²/m', 'A_{s,face}=A_{s,v}/2;\\quad A_{s,min,face}=0.002A_c', `${provided}/2=${provided / 2};\\quad 0.002\\times${ac}=${minimum / 2}`, checks.minimum ? 'PASS' : 'FAIL', 'Equal faces are imposed by this model for all cases; code half-each-face condition applies when minimum controls. Whether minimum controls strength design is unverified.', true),
    step('maximum', '非搭接區最大垂直配筋', 'Maximum vertical steel away from laps', 'A_{s,max}', maximum, 'mm²/m', 'A_{s,max}=0.04A_c', `0.04\\times${ac}=${maximum};\\quad A_{s,v}=${provided}`, checks.maximum ? 'PASS' : 'FAIL', '4% away from laps. No lap-zone doubling is applied.'),
    step('spacing', '垂直筋最大間距', 'Maximum vertical bar spacing', 's_{max}', spacingLimit, 'mm', 's_v\\le\\min(3t,400)', `${s}\\le\\min(3\\times${t},400)=\\min(${3 * t},400)=${spacingLimit}`, checks.spacing ? 'PASS' : 'FAIL', 'Cl. 9.6.2 adjacent vertical bars; centre-to-centre spacing on each face.'),
    step('ratio', '垂直配筋百分比', 'Vertical steel percentage', '\\rho_v', rho, '%', '\\rho_v=100A_{s,v}/A_c', `100\\times${provided}/${ac}=${rho}`, 'INFO', 'Derived percentage, not a strength utilization.', true),
  ];
  return result;
}
