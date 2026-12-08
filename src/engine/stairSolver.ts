/**
 * v0.7.0: one straight longitudinal RC waist flight, without stringers/landings.
 * Bottom pin and TOP VERTICAL-REACTION roller (free horizontal translation).
 * x is horizontal distance from the LEFT EFFECTIVE analytical support, in metres.
 * All actions are per 1 m width. No overall design/capacity approval is returned.
 */
export type StairInputs = {
  /** Number of identical rise/going modules BETWEEN support centre-lines. */
  steps: number;
  riseMm: number;
  goingMm: number;
  widthM: number;
  /** Minimum waist thickness NORMAL to the inclined soffit. */
  waistMm: number;
  /** Support widths in horizontal plan. */
  supportLeftMm: number;
  supportRightMm: number;
  coverMm: number;
  barDiaMm: number;
  /** Longitudinal bottom bars spaced transversely, centre-to-centre. */
  barSpacingMm: number;
  fcu: number;
  /** Characteristic vertical loads on HORIZONTAL PLAN, kN/m². */
  finishesKPa: number;
  imposedKPa: number;
  includeSelfWeight: boolean;
};

export const DEFAULT_STAIR: StairInputs = {
  steps: 12, riseMm: 150, goingMm: 300, widthM: 1.2, waistMm: 200,
  supportLeftMm: 150, supportRightMm: 150, coverMm: 25, barDiaMm: 12,
  barSpacingMm: 150, fcu: 35, finishesKPa: 1, imposedKPa: 4, includeSelfWeight: true,
};

type NumericField = Exclude<keyof StairInputs, 'includeSelfWeight'>;
/** Numerical scope limits, NOT architectural/occupancy/code-certified ranges. */
export const STAIR_FIELD_RANGES: Record<NumericField, { min: number; max: number; step: number }> = {
  steps: { min: 2, max: 40, step: 1 },
  riseMm: { min: 50, max: 300, step: 5 },
  goingMm: { min: 150, max: 600, step: 10 },
  widthM: { min: 0.5, max: 6, step: 0.1 },
  waistMm: { min: 80, max: 500, step: 5 },
  supportLeftMm: { min: 50, max: 1500, step: 10 },
  supportRightMm: { min: 50, max: 1500, step: 10 },
  coverMm: { min: 10, max: 100, step: 5 },
  barDiaMm: { min: 6, max: 50, step: 2 },
  barSpacingMm: { min: 40, max: 500, step: 10 },
  fcu: { min: 30, max: 100, step: 5 },
  finishesKPa: { min: 0, max: 10, step: 0.5 },
  imposedKPa: { min: 0, max: 20, step: 0.5 },
};

export type StairFlexureStatus = 'CONDITIONAL_PASS' | 'FAIL' | 'NOT_ASSESSED';
export interface StairSource {
  codeId: string; codeTitle: string; section: string; clause: string;
  printedPage: number; pdfPage: number; url: string; applicabilityGuard: string;
  equationNo?: string; tableOrFigure?: string;
}
export interface StairStep {
  id: string; title: string; formula: string; value: string; derivation: string;
  source: string; url?: string;
  /** Additional machine-readable provenance; mechanics/input are not CoP equations. */
  sourceKind: 'INPUT' | 'MECHANICS' | 'MODEL' | 'COP';
  copSource?: StairSource;
  status: 'INFO' | 'WARN' | 'PASS' | 'FAIL';
}
export interface StairStation { xM: number; mKNm: number; vKN: number; nKN: number; verticalKN: number }
export interface StairResult {
  valid: boolean; errors: string[]; warnings: string[];
  spanM: number; cos: number; sin: number; runM: number; offsetM: number; riseM: number;
  clearSpanM: number; slopeLengthM: number; effectiveSlopeLengthM: number;
  widthM: number; dMm: number;
  /** APPLIED plan self-weight components: all zero when includeSelfWeight=false. */
  selfWeightKPa: number; waistWeightKPa: number;
  stepWeightKPa: number; gKPa: number; qKPa: number; wULS: number;
  /** Each vertical reaction in EFFECTIVE-SPAN 1 m strip model, kN/m width. */
  reactionKN: number;
  /** Each effective-span whole-width reaction, kN; NOT full flight support design. */
  wholeReactionKN: number;
  /** Full centre-line run UDL equilibrium comparison only, NOT support design. */
  fullRunReactionComparisonKN: number;
  maxMoment: number; maxLocalShearKN: number; maxLocalAxialKN: number;
  K: number | null; Klimit: number | null; zMm: number | null;
  neutralAxisMm: number | null; asReqMm2: number | null; asMinMm2: number | null;
  asDesignMm2: number | null; asProvMm2: number | null;
  flexureStatus: StairFlexureStatus; flexureNote: string;
  /** Eligibility only: the permissible ratio itself/deflection is NOT checked. */
  deflectionBonusEligible: boolean; deflectionStatus: 'NOT_ASSESSED';
  sources: StairSource[]; steps: StairStep[]; scope: string[];
}

const CONCRETE_URL = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';
const LOAD_URL = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf';
const reference = (load: boolean, clause: string, page: number, guard: string, equationNo?: string, tableOrFigure?: string): StairSource => ({
  codeId: load ? 'BD_CoP_DIL_2011_2021Ed' : 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: load ? '屋宇署恒載及外加荷載規範 / BD Dead and Imposed Loads 2011 (2021 Edition)' : '屋宇署混凝土規範 / BD Structural Use of Concrete 2013 (2020 Edition)',
  section: load ? '恒載及外加荷載 / Dead and imposed loads' : '混凝土結構 / Concrete structures',
  clause, printedPage: page, pdfPage: page + (load ? 4 : 14),
  url: `${load ? LOAD_URL : CONCRETE_URL}#page=${page + (load ? 4 : 14)}`,
  applicabilityGuard: guard, equationNo, tableOrFigure,
});
const STAIR = reference(false, '6.6.1.1–6.6.2.1', 96, '無梯梁簡支直梯段 / Simply supported straight flight without stringers or landings');
const ULS = reference(false, '2.3.2.1', 11, '恒載與外加荷載均不利 / Adverse dead and imposed loads', undefined, 'Table 2.1');
const FLEXURE = reference(false, '6.6.2; 6.1.2.4(b)–(c)', 47, '跨中 N=0；矩形單筋；無重分布 / Midspan N=0; rectangular singly reinforced; no redistribution', '6.7, 6.8, 6.10–6.12');
const MINIMUM = reference(false, '9.3.1.1(a)', 139, '縱向受拉鋼筋；橫向鋼筋另設計 / Longitudinal tension steel only; transverse steel separately designed');
const TABLE91 = reference(false, '9.2.1.1; Table 9.1 Note 2', 136, '最低配筋修改係數的交叉參考；本梯段採板條文9.3.1.1 / Minimum steel modification factor cross-reference; this flight uses slab Cl.9.3.1.1', undefined, 'Table 9.1 Note 2');
const DENSITY = reference(true, '2.2.1.1; Appendix A', 20, '普通重量鋼筋混凝土 / Normal-weight reinforced concrete', undefined, 'Appendix A');
const IMPOSED = reference(true, '3.5; Table 3.9 continued', 13, '按所服務樓面並受 3–5 kPa 界限；Qk=4.5 kN 另驗 / Served-floor load with 3–5 kPa limits; Qk=4.5 kN separately checked', undefined, 'Table 3.9');
const FLOOR_USE = reference(true, '3.1.3–3.1.6; 3.2', 4, '使用分類須另核實；UDL 與集中荷載分開 / Verify intended use separately; UDL and concentrated load separate', undefined, 'Table 3.2 (printed pp.5–7 / PDF pp.9–11)');
const PROPORTIONS = reference(false, '5.2.1.1(a)–(b)', 36, '正常比例的一向板梯段 / Normal-proportion one-way slab flight');
const SOURCES = [STAIR, ULS, FLEXURE, MINIMUM, DENSITY, IMPOSED, FLOOR_USE, PROPORTIONS, TABLE91];
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const f = (v: number, digits = 4): string => v.toFixed(digits);
const provenance = (r: StairSource): string => `${r.codeTitle}；條文 / Cl.${r.clause}；印刷 / printed p.${r.printedPage}；PDF p.${r.pdfPage}`;
const scope = (): string[] => [
  '單一直線縱向腰板梯段，無梯梁、無平台；下端鉸支，上端只提供垂直反力的滾支。 / One straight longitudinal waist flight, no stringers/landings; bottom pin and top vertical-reaction roller, no horizontal reaction.',
  '內力為每米寬板帶；總寬反力另列。正彎矩為下緣受拉；局部剪力按左段自由體，N 正為壓力。 / Actions per 1 m width; whole-width reactions separate. Positive M is sagging; local V follows left-segment free body; positive N is compression.',
  '只驗跨中 N=0 的縱向單筋彎曲及最低鋼筋面積；不是全梯段合格。 / Conditional midspan N=0 singly reinforced longitudinal flexure/minimum area only; no global stair PASS.',
  '未驗剪力承載力、其他截面 N–M、錨固、支承承壓、橫向鋼筋、裂縫、撓度、耐久保護層、火災、振動、建築及走火幾何。 / Shear capacity, other-section N–M, anchorage, bearing, transverse steel, cracks, deflection, durability cover, fire, vibration, architectural/escape geometry not assessed.',
  '2022/2023/2024 修訂已核對：本模組梯段、荷載、彎曲及板最低鋼筋條文未改；2024 非彎曲支承區可需 6.9 拉壓桿模型，本模組未驗。 / 2022/2023/2024 amendments reviewed: implemented stair/load/flexure/slab-minimum clauses unchanged; 2024 Cl.6.9 non-flexural support regions may require strut-and-tie design, not assessed here.',
];

function invalid(errors: string[]): StairResult {
  return {
    valid: false, errors, warnings: [], spanM: NaN, cos: NaN, sin: NaN, runM: NaN,
    offsetM: NaN, riseM: NaN, clearSpanM: NaN, slopeLengthM: NaN,
    effectiveSlopeLengthM: NaN, widthM: NaN, dMm: NaN, selfWeightKPa: NaN,
    waistWeightKPa: NaN, stepWeightKPa: NaN, gKPa: NaN, qKPa: NaN, wULS: NaN,
    reactionKN: NaN, wholeReactionKN: NaN, fullRunReactionComparisonKN: NaN,
    maxMoment: NaN, maxLocalShearKN: NaN, maxLocalAxialKN: NaN,
    K: null, Klimit: null, zMm: null, neutralAxisMm: null, asReqMm2: null,
    asMinMm2: null, asDesignMm2: null, asProvMm2: null,
    flexureStatus: 'NOT_ASSESSED', flexureNote: '無效輸入，未計算 / Invalid input; not calculated',
    deflectionBonusEligible: false, deflectionStatus: 'NOT_ASSESSED',
    sources: [...SOURCES], steps: [], scope: scope(),
  };
}

/** Never substitutes defaults, silently clamps, or manufactures valid-looking zero outputs. */
export function analyzeStair(input: StairInputs): StairResult {
  const i = input ?? ({} as StairInputs);
  const errors: string[] = [];
  for (const key of Object.keys(STAIR_FIELD_RANGES) as NumericField[]) {
    const range = STAIR_FIELD_RANGES[key];
    if (!finite(i[key]) || i[key] < range.min || i[key] > range.max) {
      errors.push(`${key}: 須為有限數並在數值範圍內 / must be finite within numerical scope [${range.min}, ${range.max}].`);
    }
  }
  if (finite(i.steps) && !Number.isInteger(i.steps)) errors.push('steps: 須為整數模組數 / must be an integer module count.');
  if (typeof i.includeSelfWeight !== 'boolean') errors.push('includeSelfWeight: 須明確 true 或 false / must be explicitly true or false.');
  if (finite(i.barDiaMm) && ![6, 8, 10, 12, 16, 20, 25, 32, 40, 50].includes(i.barDiaMm)) errors.push('barDiaMm: 只接受香港標稱鋼筋尺寸 / supported HK nominal bar diameters only.');
  if (finite(i.fcu) && ![30, 35, 40, 45, 50, 60, 70, 80, 90, 100].includes(i.fcu)) errors.push('fcu: 只接受支援的混凝土等級 / supported concrete grades only.');
  if (finite(i.barSpacingMm) && finite(i.barDiaMm) && i.barSpacingMm <= i.barDiaMm) errors.push('鋼筋間距須大於直徑 / bar spacing must exceed bar diameter.');
  if (errors.length) return invalid(errors);
  const rise = i.riseMm / 1000, going = i.goingMm / 1000, waist = i.waistMm / 1000;
  const runM = i.steps * going, riseM = i.steps * rise;
  const dMm = i.waistMm - i.coverMm - i.barDiaMm / 2;
  const clearSpanM = runM - (i.supportLeftMm + i.supportRightMm) / 2000;
  if (dMm <= 0) errors.push('d=t−c−φ/2 須大於零 / effective depth must be positive.');
  if (i.coverMm + i.barDiaMm >= i.waistMm) errors.push('整支鋼筋須位於腰板內 / entire bar must lie inside the waist thickness.');
  if (clearSpanM <= 0) errors.push('支承面間淨跨須大於零 / clear horizontal span between support faces must be positive.');
  if (errors.length) return invalid(errors);
  const slopeLengthM = Math.hypot(runM, riseM);
  const cos = runM / slopeLengthM, sin = riseM / slopeLengthM;
  const spanM = Math.min(runM, clearSpanM + dMm / 1000);
  // Proportional bearing insets: a positioning convention, NOT a CoP formula.
  const offsetM = (runM - spanM) * i.supportLeftMm / (i.supportLeftMm + i.supportRightMm);
  const waistWeightKPa = i.includeSelfWeight ? 24.5 * waist / cos : 0;
  const stepWeightKPa = i.includeSelfWeight ? 24.5 * rise / 2 : 0;
  const selfWeightKPa = waistWeightKPa + stepWeightKPa;
  const gKPa = selfWeightKPa + i.finishesKPa, qKPa = i.imposedKPa;
  const wULS = 1.4 * gKPa + 1.6 * qKPa; // kN per m horizontal run of a 1 m strip
  const reactionKN = wULS * spanM / 2, maxMoment = wULS * spanM ** 2 / 8;
  const K = maxMoment * 1e6 / (1000 * dMm ** 2 * i.fcu);
  const Klimit = i.fcu <= 45 ? 0.156 : i.fcu <= 70 ? 0.120 : 0.094;
  const alpha = i.fcu <= 45 ? 0.45 : i.fcu <= 70 ? 0.40 : 0.36;
  const asMinMm2 = 0.0013 * Math.max(40 * i.fcu ** (2 / 3) / 500, 1) * 1000 * i.waistMm;
  const asProvMm2 = Math.PI * i.barDiaMm ** 2 / 4 * 1000 / i.barSpacingMm;
  const warnings = [
    '外加荷載為使用者平面 UDL 輸入，不是用途認證；按 Table 3.2 核實所服務樓面，梯段採 Table 3.9 的 3–5 kPa 規則；4.5 kN 集中荷載獨立不利工況未驗。 / User plan UDL is not an occupancy certificate; verify served-floor use against Table 3.2 and stair Table 3.9 (3–5 kPa); separate adverse 4.5 kN point-load case NOT checked.',
    '平均梯級自重及垂直 UDL 均布於有效水平跨；包括截短端的平均荷載延用，是分析近似。 / Averaged step weight and vertical UDL extend uniformly over the effective horizontal span, including truncated-end averaging: an analytical approximation.',
    '有效跨反力只平衡 w×Le，不是整梯段實體支承設計；若 Le<C，省略端區荷載及局部支承作用須另驗。 / Effective-span reactions balance w×Le only, not physical full-flight support design; when Le<C, omitted end-zone loads and local support actions require separate assessment.',
    ...scope().slice(2),
  ];
  if (qKPa < 3) warnings.unshift('敏感度／非規範最低荷載：qk<3 kPa，低於 Table 3.9 梯段最低 UDL；不能作合規設計。 / SENSITIVITY / BELOW CODE MINIMUM: qk<3 kPa is below stair Table 3.9 minimum UDL; not a compliant load selection.');
  if (!i.includeSelfWeight) warnings.unshift('自重已停用：只供指定荷載／敏感度分析，並非完整恒載。 / Self-weight disabled: prescribed-load/sensitivity analysis only, not complete dead loading.');
  if (i.supportLeftMm !== i.supportRightMm) warnings.push('不等支承寬：總縮短量依支承寬比例分配，保持有效支承在各自承托範圍內；這是定位慣例，非條文公式。 / Unequal support widths: shortening allocated in proportion to bearing widths, keeping effective supports within their respective bearings; positioning convention, not a CoP formula.');
  const bounds: string[] = [];
  if (K > Klimit) bounds.push(`K=${f(K, 6)}>K′=${f(Klimit, 3)}：需雙筋或其他方法 / doubly reinforced or other method required`);
  // Conservative geometric applicability to this explicitly one-way slab module.
  if (Math.min(i.widthM, clearSpanM / cos) < 5 * waist) bounds.push('最小板尺寸 <5t，超出本一向板模組比例範圍（5.2.1.1(b)） / minimum panel dimension <5t, outside this one-way slab module scope');
  if (asProvMm2 > 0.04 * 1000 * i.waistMm) bounds.push('實配縱筋 >4% 腰板面積，超出所採正常配筋範圍 / provided longitudinal steel >4% waist area, outside adopted normal reinforcement scope (6.6.2 / 9.2.1.3)');
  let zMm: number | null = null, neutralAxisMm: number | null = null;
  let asReqMm2: number | null = null, asDesignMm2: number | null = null;
  let flexureStatus: StairFlexureStatus = 'NOT_ASSESSED';
  let flexureNote = bounds.join('；');
  if (!bounds.length) {
    zMm = Math.min(0.95 * dMm, dMm * (0.5 + Math.sqrt(0.25 - K / 0.9)));
    neutralAxisMm = (dMm - zMm) / alpha;
    asReqMm2 = maxMoment * 1e6 / (0.87 * 500 * zMm);
    asDesignMm2 = Math.max(asReqMm2, asMinMm2);
    flexureStatus = asProvMm2 >= asDesignMm2 ? 'CONDITIONAL_PASS' : 'FAIL';
    flexureNote = flexureStatus === 'CONDITIONAL_PASS'
      ? '僅跨中 N=0 縱向受拉鋼筋面積滿足；未代表全梯段合格。 / Midspan N=0 longitudinal tension steel area sufficient only; NOT a global stair pass.'
      : '跨中縱向實配鋼筋少於彎曲／最低面積要求。 / Midspan provided longitudinal steel below flexural/minimum area requirement.';
  } else warnings.push(`彎曲未評估 / FLEXURE NOT ASSESSED: ${flexureNote}`);

  const result: StairResult = {
    valid: true, errors: [], warnings, spanM, cos, sin, runM, offsetM, riseM, clearSpanM,
    slopeLengthM, effectiveSlopeLengthM: spanM / cos, widthM: i.widthM, dMm,
    selfWeightKPa, waistWeightKPa, stepWeightKPa, gKPa, qKPa, wULS, reactionKN,
    wholeReactionKN: reactionKN * i.widthM,
    fullRunReactionComparisonKN: wULS * runM / 2 * i.widthM,
    maxMoment, maxLocalShearKN: reactionKN * cos, maxLocalAxialKN: reactionKN * sin,
    K, Klimit, zMm, neutralAxisMm, asReqMm2, asMinMm2, asDesignMm2, asProvMm2,
    flexureStatus, flexureNote, deflectionBonusEligible: true, deflectionStatus: 'NOT_ASSESSED',
    sources: [...SOURCES], steps: [], scope: scope(),
  };
  const add = (id: string, title: string, formula: string, value: string, derivation: string, sourceKind: StairStep['sourceKind'], ref?: StairSource, status: StairStep['status'] = 'INFO') => {
    result.steps.push({ id, title, formula, value, derivation, sourceKind, status,
      source: ref ? provenance(ref) : '輸入／幾何及靜力推導，非規範原式 / Input / geometry and statics derivation, not a CoP equation',
      url: ref?.url, copSource: ref });
  };
  add('geometry', '模組與坡度 / Modules and slope', 'C=n g; H=n r; cosθ=C/√(C²+H²); sinθ=H/√(C²+H²)', `C=${f(runM)} m; H=${f(riseM)} m; cosθ=${f(cos, 6)}; sinθ=${f(sin, 6)}`, `中心線之間 ${i.steps} 個相同模組；g=${i.goingMm}/1000=${f(going)} m；r=${i.riseMm}/1000=${f(rise)} m。 / ${i.steps} identical modules between centre-lines; normal waist t=${i.waistMm} mm.`, 'MECHANICS');
  add('depth', '腰板有效深度 / Normal waist effective depth', 'd=t−cover−φ/2', `d=${f(dMm, 2)} mm`, `${i.waistMm}−${i.coverMm}−${i.barDiaMm}/2=${f(dMm, 2)} mm；深度垂直於底面，鋼筋沿梯段方向。 / Depth normal to soffit; bottom longitudinal bars parallel to flight; cover is input, not verified.`, 'COP', STAIR);
  add('effective-span', '簡支有效水平跨 / Simply supported effective horizontal span', 'Lclear=C−(bL+bR)/2; Le=min(C,Lclear+d/1000)', `Lclear=${f(clearSpanM)} m; Le=${f(spanM)} m; inset=${f(offsetM)} m`, `${f(runM)}−(${i.supportLeftMm}+${i.supportRightMm})/2000=${f(clearSpanM)} m；min(${f(runM)},${f(clearSpanM)}+${f(dMm / 1000)})=${f(spanM)} m；左端 offset=(C−Le)bL/(bL+bR)=${f(offsetM)} m；右端=${f(runM - spanM - offsetM)} m。 / Proportional insets are a separate analytical positioning convention; equal widths give symmetric (C−Le)/2; not monolithic Eq.6.70.`, 'COP', STAIR);
  add('self-weight', '平面平均自重 / Averaged self-weight on plan', 'Gsw=24.5[t/cosθ+r/2] (if enabled / 若啟用)', `Gwaist=${f(waistWeightKPa)}; Gsteps=${f(stepWeightKPa)}; Gsw=${f(selfWeightKPa)} kPa`, `ρ=24.5 kN/m³；t=${f(waist)} m；r/2=${f(rise / 2)} m；每模組梯級三角體積/平面面積=r/2，腰板斜長換算=t/cosθ。 / Each solid step triangular volume / plan area=r/2; waist volume / plan area=t/cosθ; averaged UDL extrapolated over Le including truncated ends. 自重 / self-weight enabled=${i.includeSelfWeight}.`, 'MODEL', DENSITY);
  add('plan-loads', '特徵平面荷載 / Characteristic plan loads', 'Gk=Gsw+finishes; qk=user plan UDL / 使用者平面均布荷載', `Gk=${f(gKPa)} kPa; qk=${f(qKPa)} kPa`, `${f(selfWeightKPa)}+${f(i.finishesKPa)}=${f(gKPa)} kPa；使用者 qk 不是用途認證。 / User qk is not an occupancy certificate. Finishes remain active when self-weight is disabled.`, 'INPUT', FLOOR_USE, 'WARN');
  add('imposed-scope', '梯段外加荷載適用範圍 / Stair imposed-load scope', 'Table 3.9: qk from served floors / 依所服務樓面, 3≤qk≤5 kPa; Qk=4.5 kN separately / 分開', `輸入 / input qk(UDL)=${f(qKPa)} kPa; 集中荷載 / point load NOT ASSESSED`, 'Table 3.2 確定樓面用途；Table 3.9 梯段列為所服務樓面值但不少於3、不多於5 kPa。4 kPa 是示例輸入，不是用途認證。4.5 kN 是集中荷載，沒有「每1m」；每1m只屬維修走道列。 / Verify floor-use class with Table 3.2; stair Table 3.9 row is served-floor value bounded 3–5 kPa. Illustrative 4 kPa is not a certificate. The 4.5 kN point load has no 1 m-centres qualifier; that belongs to maintenance catwalks. Below 3 kPa is sensitivity only; higher loads are not reduced.', 'COP', IMPOSED, 'WARN');
  add('uls', '極限荷載組合 / ULS load combination', 'wULS=(1.4Gk+1.6qk)×1 m strip / 米寬板帶', `wULS=${f(wULS)} kN/m horizontal / 水平`, `1.4×${f(gKPa)}+1.6×${f(qKPa)}=${f(wULS)} kPa；乘 1m 板帶寬。 / Multiply by 1 m strip width, NOT full stair width and NOT by cosθ again.`, 'COP', ULS);
  add('reactions', '有效模型反力 / Effective-model reactions', 'Rleft=Rright=wULS Le/2; Rwhole=R×width', `R=${f(reactionKN)} kN/m width / 寬; Rwhole=${f(result.wholeReactionKN)} kN`, `${f(wULS)}×${f(spanM)}/2=${f(reactionKN)}；總寬 / whole width ×${f(i.widthM)}。2R=wLe。完整 run 平衡比較 / full-run equilibrium comparison=${f(result.fullRunReactionComparisonKN)} kN each；不是整梯段支承設計，截短端區須另驗。 / Not physical support design; truncated end zones require separate assessment.`, 'MECHANICS', undefined, 'WARN');
  add('actions', '全局與局部內力 / Global and local actions', 'Vglobal=R−wx; M=w x(Le−x)/2; Vlocal=Vglobal cosθ; Nlocal=Vglobal sinθ', `Mmax=${f(maxMoment)} kN·m/m width; |Vlocal|max=${f(result.maxLocalShearKN)}; |Nlocal|max=${f(result.maxLocalAxialKN)} kN/m width`, `x 為有效左支承起水平座標；M 正為垂彎，下端 N 正壓、上端 N 負拉；跨中 x=Le/2，Vglobal=N=0。 / x measured horizontally from effective left support; positive sagging M; N compression at bottom and tension at top. dM/dx=Vglobal; dM/ds=Vlocal because dx/ds=cosθ. No horizontal support reaction.`, 'MECHANICS');
  add('flexure-K', '跨中單筋適用性 / Midspan singly reinforced applicability', 'K=Mmax×10⁶/(1000 d² fcu); K′=0.156 / 0.120 / 0.094', `K=${f(K, 6)}; K′=${f(Klimit, 3)}; fy=500 MPa`, `${f(maxMoment)}×10⁶/[1000×${f(dMm, 2)}²×${i.fcu}]=${f(K, 6)}；fcu≤45 / ≤70 / ≤100 分級；無重分布；跨中 N=0。 / Strength tiers and no redistribution; midspan N=0 only. ${bounds.length ? flexureNote : 'K≤K′；正常一向板比例 / normal one-way slab proportions.'}`, 'COP', FLEXURE, bounds.length ? 'WARN' : 'INFO');
  add('flexure-steel', '跨中槓桿臂與所需鋼筋 / Midspan lever arm and required steel', 'z=min[0.95d,d(0.5+√(0.25−K/0.9))]; Asreq=M×10⁶/(0.87fy z)', zMm === null ? '未評估 / NOT ASSESSED' : `z=${f(zMm)} mm; xNA=${f(neutralAxisMm!)} mm; Asreq=${f(asReqMm2!, 2)} mm²/m`, zMm === null ? flexureNote : `z=min(${f(0.95 * dMm)},${f(dMm * (0.5 + Math.sqrt(0.25 - K / 0.9)))})=${f(zMm)} mm；xNA=(d−z)/${alpha}=${f(neutralAxisMm!)} mm；${f(maxMoment)}×10⁶/(0.87×500×${f(zMm)})=${f(asReqMm2!, 2)} mm²/m。 / Rectangular 1000 mm strip; tension steel only, not other-section combined axial-flexure.`, 'COP', FLEXURE, zMm === null ? 'WARN' : 'INFO');
  add('minimum-steel', '最低與實配縱筋 / Minimum and provided longitudinal steel', 'αmin=max(40 fcu^(2/3)/500,1); Asmin=0.0013 αmin(1000t); Asprov=(πφ²/4)(1000/s)', `Asmin=${f(asMinMm2, 2)}; Asprov=${f(asProvMm2, 2)} mm²/m`, `αmin=${f(Math.max(40 * i.fcu ** (2 / 3) / 500, 1))}；Asmin=0.0013×αmin×1000×${i.waistMm}；Asprov=(π×${i.barDiaMm}²/4)×1000/${i.barSpacingMm}。 / Slab minimum based on normal gross waist thickness; αmin also in Table 9.1 Note 2 (printed p.136 / PDF p.150); transverse minimum/20% principal steel and spacing/crack detailing NOT assessed.`, 'COP', MINIMUM);
  add('conditional-status', '僅局部縱筋面積結果 / Local longitudinal steel-area result only', 'Asprov ≥ max(Asreq,Asmin), only if applicable / 僅適用時', `${flexureStatus}; Asdesign=${asDesignMm2 === null ? 'N/A' : f(asDesignMm2, 2)} mm²/m`, flexureNote + ' 使用荷載、點荷載、SLS、剪力及錨固仍須另驗。 / Load selection, point load, SLS, shear and anchorage still require separate checks.', 'MODEL', undefined, flexureStatus === 'FAIL' ? 'FAIL' : 'WARN');
  add('deflection-scope', '撓度 +15% 僅資格 / Deflection +15% eligibility only', 'flight/span≥0.60 ⇒ permissible l/d may ×1.15 / 可增15%', '全段為梯段：資格具備；撓度未評估 / Entire span is flight: eligible; deflection NOT ASSESSED', '無平台模型梯段佔有效跨100%，符合6.6.2.1資格；沒有計算7.3.4容許比、修正係數或實際撓度，不能表示SLS合格。 / No-landings model has 100% flight; Cl.6.6.2.1 eligibility only. Cl.7.3.4 permissible ratio, modification factors and actual deflection not calculated; no SLS pass.', 'COP', STAIR, 'WARN');
  return result;
}

/** No clamping/extrapolation: invalid model or horizontal station outside [0,Le] throws. */
export function stairStation(result: StairResult, xM: number): StairStation {
  if (!result.valid || ![result.spanM, result.wULS, result.reactionKN, result.cos, result.sin].every(finite) || result.spanM <= 0) throw new RangeError('無有效梯段結果 / A valid stair result is required.');
  if (!finite(xM) || xM < 0 || xM > result.spanM) throw new RangeError('xM 須在有效水平跨 [0,Le] / xM must lie within effective horizontal span [0,Le].');
  const verticalKN = result.reactionKN - result.wULS * xM;
  return { xM, mKNm: result.wULS * xM * (result.spanM - xM) / 2,
    vKN: verticalKN * result.cos, nKN: verticalKN * result.sin, verticalKN };
}
