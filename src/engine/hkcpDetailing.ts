/**
 * HKStructViz Wave B (v0.21.0) — HK BD CoP Concrete 2013 (2020 Ed.)
 * Durability Cover (Table 4.1–4.2), Bond/Anchorage/Lap Lengths (Cl. 8.4.4, 8.7.3, Table 8.3–8.4),
 * and Direct Surface Crack Width (Cl. 7.2.1–7.2.3, Table 7.1, Eq. 7.1 & Eq. 7.2(a)).
 *
 * Verified against HK BD CoP Concrete 2013 (2020 Ed.) & PolyU CSE30310 Lectures 5 & 7.
 */

import type { ConcreteGrade, HkBarDia, SteelGrade, TraceableStep } from '../types/structural';
import { concreteElasticModulus, gradeToFy, makeCopRef } from './hkcpMaterials';

export type ExposureCondition = 1 | 2 | 3 | 4 | 5 | 'water-retaining';
export type MemberCoverClass = 'slab' | 'other';
export type LapPositionCondition = 'standard' | 'top' | 'corner' | 'top-and-corner';

export interface DurabilityCoverResult {
  exposure: ExposureCondition;
  exposureLabelZh: string;
  exposureLabelEn: string;
  memberClass: MemberCoverClass;
  fcu: number;
  providedCoverMm: number;
  minRequiredGrade: number | null;
  gradeAdequate: boolean;
  minDurabilityCoverMm: number | null;
  minBondCoverMm: number;
  governingMinCoverMm: number | null;
  maxFreeWCRatio: number;
  minCementitiousKgM3: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  summaryZh: string;
  summaryEn: string;
}

export interface BondAnchorageLapResult {
  fcu: number;
  fcuCapped: number;
  steelGrade: SteelGrade;
  fy: 250 | 500;
  barDiaMm: number;
  barTypeLabel: string;
  betaTension: number;
  betaCompression: number;
  fbuTensionMPa: number;
  fbuCompressionMPa: number;
  kATension: number;
  kACompression: number;
  tensionAnchorageMm: number;
  compressionAnchorageMm: number;
  lapCondition: LapPositionCondition;
  tensionLapFactor: 1.0 | 1.4 | 2.0;
  minLapFloorMm: number;
  tensionLapMm: number;
  compressionLapMm: number;
  simpleSupportEndAnchorageMm: number;
}

export interface DirectCrackWidthResult {
  valid: boolean;
  exposure: ExposureCondition;
  momentSlsKNm: number;
  ecEffGPa: number;
  modularRatioAe: number;
  neutralAxisXMm: number;
  steelStressFsMPa: number;
  steelStressLimitOk: boolean;
  cMinToMainBarMm: number;
  barClearSpacingMm: number;
  barCentreSpacingMm: number;
  acrCornerMm: number;
  acrMidBarMm: number;
  acrGoverningMm: number;
  eps1: number;
  epsM: number;
  crackWidthMm: number;
  crackLimitMm: number;
  utilization: number;
  status: 'PASS' | 'WARN' | 'FAIL' | 'NOT_ASSESSED';
  noteZh: string;
  noteEn: string;
}

export interface BeamDetailingServiceabilityBundle {
  cover: DurabilityCoverResult;
  anchorage: BondAnchorageLapResult;
  crack: DirectCrackWidthResult;
  steps: TraceableStep[];
}

const EXPOSURE_META: Record<ExposureCondition, { zh: string; en: string }> = {
  1: { zh: '第 1 級：輕微 (Mild — 室內／有保護室外)', en: 'Condition 1: Mild (internal / protected)' },
  2: { zh: '第 2 級：中等 (Moderate — 浴室／室外雨淋)', en: 'Condition 2: Moderate (humid / external rain)' },
  3: { zh: '第 3 級：嚴重 (Severe — 近海鹽霧／腐蝕氣體)', en: 'Condition 3: Severe (coastal spray / corrosive)' },
  4: { zh: '第 4 級：極嚴重 (Very Severe — 海水潮差／pH≤4.5)', en: 'Condition 4: Very Severe (tidal seawater / acidic)' },
  5: { zh: '第 5 級：磨耗 (Abrasive — 機械／車輪磨損)', en: 'Condition 5: Abrasive (wear + exposure allowance)' },
  'water-retaining': {
    zh: '儲水結構 (Water Retaining — 0.2 mm 裂縫限值)',
    en: 'Water-retaining structure (Table 7.1: 0.2 mm limit)',
  },
};

function table42GradeBucket(fcu: number): 'C30' | 'C35' | 'C40' | 'C45' | 'C50' | 'C55+' {
  if (fcu <= 30) return 'C30';
  if (fcu <= 35) return 'C35';
  if (fcu <= 40) return 'C40';
  if (fcu <= 45) return 'C45';
  if (fcu <= 50) return 'C50';
  return 'C55+';
}

// Verified directly against HK BD CoP Concrete 2013 Table 4.2 (printed p.29 / PDF p.43)
const TABLE_4_2_COVER: Record<
  'cond1-slab' | 'cond1-other' | 'cond2' | 'cond3' | 'cond4',
  Record<'C30' | 'C35' | 'C40' | 'C45' | 'C50' | 'C55+', number | null>
> = {
  'cond1-slab': { C30: 30, C35: 25, C40: 25, C45: 25, C50: 25, 'C55+': 25 },
  'cond1-other': { C30: 30, C35: 30, C40: 30, C45: 25, C50: 25, 'C55+': 25 },
  cond2: { C30: 40, C35: 35, C40: 35, C45: 30, C50: 30, 'C55+': 30 },
  cond3: { C30: null, C35: null, C40: 50, C45: 45, C50: 45, 'C55+': 45 },
  cond4: { C30: null, C35: null, C40: null, C45: null, C50: 55, 'C55+': 50 },
};

const TABLE_4_2_MIN_GRADE: Record<ExposureCondition, number | null> = {
  1: 30,
  2: 30,
  3: 40,
  4: 50,
  5: null,
  'water-retaining': 35,
};

const TABLE_4_2_MIX: Record<
  'C30' | 'C35' | 'C40' | 'C45' | 'C50' | 'C55+',
  { maxWC: number; minCement: number }
> = {
  C30: { maxWC: 0.65, minCement: 310 },
  C35: { maxWC: 0.6, minCement: 330 },
  C40: { maxWC: 0.55, minCement: 350 },
  C45: { maxWC: 0.45, minCement: 375 },
  C50: { maxWC: 0.4, minCement: 400 },
  'C55+': { maxWC: 0.35, minCement: 400 },
};

/**
 * HK BD CoP Concrete 2013 (2020 Ed.) Cl. 4.2.3.2 & Table 4.2 (pp. 27–29 / PDF pp. 41–43):
 * Nominal cover to all reinforcement (including links) and minimum concrete grade for durability.
 */
export function checkDurabilityCover(params: {
  exposure: ExposureCondition;
  memberClass: MemberCoverClass;
  fcu: ConcreteGrade;
  providedCoverMm: number;
  mainBarDiaMm: number;
  linkDiaMm?: number;
}): DurabilityCoverResult {
  const { exposure, memberClass, fcu, providedCoverMm, mainBarDiaMm, linkDiaMm = 0 } = params;
  const bucket = table42GradeBucket(fcu);
  const mix = TABLE_4_2_MIX[bucket];
  const meta = EXPOSURE_META[exposure];
  const minRequiredGrade = TABLE_4_2_MIN_GRADE[exposure];

  // Cl. 4.2.4.1(a): nominal cover to bar >= bar diameter for safe bond transmission
  const minBondCoverMm = Math.max(0, mainBarDiaMm - linkDiaMm);

  if (exposure === 5) {
    return {
      exposure,
      exposureLabelZh: meta.zh,
      exposureLabelEn: meta.en,
      memberClass,
      fcu,
      providedCoverMm,
      minRequiredGrade: null,
      gradeAdequate: true,
      minDurabilityCoverMm: null,
      minBondCoverMm,
      governingMinCoverMm: null,
      maxFreeWCRatio: mix.maxWC,
      minCementitiousKgM3: mix.minCement,
      status: 'WARN',
      summaryZh: 'Table 4.2 註 2：第 5 級磨耗環境須在對應暴露保護層之外另加磨損預留厚，請由工程師按工況指定。',
      summaryEn: 'Table 4.2 Note 2: Abrasive exposure (Cond. 5) requires environmental cover plus site-specific abrasion allowance.',
    };
  }

  const rowKey =
    exposure === 1
      ? memberClass === 'slab'
        ? 'cond1-slab'
        : 'cond1-other'
      : exposure === 2 || exposure === 'water-retaining'
      ? 'cond2'
      : exposure === 3
      ? 'cond3'
      : 'cond4';

  const minDurabilityCoverMm = TABLE_4_2_COVER[rowKey][bucket];
  const gradeAdequate = minDurabilityCoverMm !== null && (minRequiredGrade === null || fcu >= minRequiredGrade);
  const governingMinCoverMm =
    minDurabilityCoverMm !== null ? Math.max(minDurabilityCoverMm, minBondCoverMm) : null;

  let status: 'PASS' | 'WARN' | 'FAIL';
  let summaryZh: string;
  let summaryEn: string;

  if (!gradeAdequate || governingMinCoverMm === null) {
    status = 'FAIL';
    summaryZh = `混凝土等級 C${fcu} 低於 ${meta.zh} 最低要求（須 ≥ C${minRequiredGrade}，Table 4.2）。`;
    summaryEn = `Concrete grade C${fcu} is below the minimum C${minRequiredGrade} required for ${meta.en} (Table 4.2).`;
  } else if (providedCoverMm < governingMinCoverMm) {
    status = 'FAIL';
    summaryZh = `實配保護層 ${providedCoverMm} mm < 最小要求 ${governingMinCoverMm} mm（Table 4.2 耐久性 ${minDurabilityCoverMm} mm；握裹淨距 ${minBondCoverMm} mm）。`;
    summaryEn = `Provided cover ${providedCoverMm} mm < required ${governingMinCoverMm} mm (Table 4.2 durability ${minDurabilityCoverMm} mm; bond ${minBondCoverMm} mm).`;
  } else {
    status = 'PASS';
    summaryZh = `滿足 Table 4.2 耐久性保護層要求（${providedCoverMm} mm ≥ ${governingMinCoverMm} mm；耐火保護層請另核 Cl. 4.3）。`;
    summaryEn = `Satisfies Table 4.2 durability cover (${providedCoverMm} mm >= ${governingMinCoverMm} mm; verify fire cover separately per Cl. 4.3).`;
  }

  return {
    exposure,
    exposureLabelZh: meta.zh,
    exposureLabelEn: meta.en,
    memberClass,
    fcu,
    providedCoverMm,
    minRequiredGrade,
    gradeAdequate,
    minDurabilityCoverMm,
    minBondCoverMm,
    governingMinCoverMm,
    maxFreeWCRatio: mix.maxWC,
    minCementitiousKgM3: mix.minCement,
    status,
    summaryZh,
    summaryEn,
  };
}

/**
 * HK BD CoP Concrete 2013 (2020 Ed.) Cl. 8.4.4, Cl. 8.7.3 & Table 8.3–8.4 (pp. 119–123 / PDF pp. 133–137):
 * Ultimate anchorage bond stress f_bu = beta * sqrt(min(fcu, 60)), basic anchorage lengths & lap lengths.
 */
export function calcBondAnchorageLap(params: {
  fcu: ConcreteGrade;
  steelGrade: SteelGrade;
  barDiaMm: HkBarDia | number;
  lapCondition?: LapPositionCondition;
}): BondAnchorageLapResult {
  const { fcu, steelGrade, barDiaMm, lapCondition = 'standard' } = params;
  const fy = gradeToFy(steelGrade);
  const isPlain = fy === 250;
  // HKCP Cl. 8.4.4 / Table 8.3: concrete cube strength capped at 60 N/mm² for bond stress
  const fcuCapped = Math.min(fcu, 60);
  const betaTension = isPlain ? 0.28 : 0.5;
  const betaCompression = isPlain ? 0.35 : 0.63;

  const fbuTensionMPa = betaTension * Math.sqrt(fcuCapped);
  const fbuCompressionMPa = betaCompression * Math.sqrt(fcuCapped);

  // L_min = (0.87 fy / (4 f_bu)) * phi = K_A * phi
  const kATension = (0.87 * fy) / (4 * fbuTensionMPa);
  const kACompression = (0.87 * fy) / (4 * fbuCompressionMPa);

  const roundUp5 = (v: number) => Math.ceil(v / 5) * 5;
  const tensionAnchorageMm = roundUp5(kATension * barDiaMm);
  const compressionAnchorageMm = roundUp5(kACompression * barDiaMm);

  // Cl. 8.7.3 (PolyU Lec 5 p.12-13)
  const tensionLapFactor: 1.0 | 1.4 | 2.0 =
    lapCondition === 'top-and-corner'
      ? 2.0
      : lapCondition === 'top' || lapCondition === 'corner'
      ? 1.4
      : 1.0;

  const minLapFloorMm = Math.max(15 * barDiaMm, 300);
  const tensionLapMm = Math.max(minLapFloorMm, roundUp5(tensionLapFactor * kATension * barDiaMm));
  const compressionLapMm = Math.max(minLapFloorMm, roundUp5(1.25 * kACompression * barDiaMm));

  // Cl. 8.4.8 / PolyU Lec 5 p.9: minimum 12*phi beyond centre of simple support
  const simpleSupportEndAnchorageMm = 12 * barDiaMm;

  return {
    fcu,
    fcuCapped,
    steelGrade,
    fy,
    barDiaMm,
    barTypeLabel: isPlain ? '光圓鋼筋 Plain (R250)' : `帶肋鋼筋 Ribbed Type 2 (${steelGrade})`,
    betaTension,
    betaCompression,
    fbuTensionMPa,
    fbuCompressionMPa,
    kATension,
    kACompression,
    tensionAnchorageMm,
    compressionAnchorageMm,
    lapCondition,
    tensionLapFactor,
    minLapFloorMm,
    tensionLapMm,
    compressionLapMm,
    simpleSupportEndAnchorageMm,
  };
}

/**
 * HK BD CoP Concrete 2013 (2020 Ed.) Cl. 7.2.1–7.2.3, Table 7.1, Eq. 7.1 & Eq. 7.2(a) (pp. 103–105 / PDF pp. 117–119):
 * Direct calculation of flexural surface crack width w_k at soffit under quasi-permanent / SLS moment.
 */
export function calcDirectCrackWidth(params: {
  bwMm: number;
  hMm: number;
  dMm: number;
  coverMm: number;
  linkDiaMm: number;
  barDiaMm: number;
  barCount: number;
  asProvMm2: number;
  fcu: ConcreteGrade;
  fy: number;
  momentSlsKNm: number;
  exposure: ExposureCondition;
}): DirectCrackWidthResult {
  const {
    bwMm,
    hMm,
    dMm,
    coverMm,
    linkDiaMm,
    barDiaMm,
    barCount,
    asProvMm2,
    fcu,
    fy,
    momentSlsKNm,
    exposure,
  } = params;

  const crackLimitMm = exposure === 'water-retaining' ? 0.2 : 0.3; // Table 7.1 (RC members)
  const cMinToMainBarMm = coverMm + linkDiaMm;

  if (
    ![bwMm, hMm, dMm, coverMm, barDiaMm, asProvMm2, momentSlsKNm].every(Number.isFinite) ||
    bwMm <= 0 ||
    hMm <= 0 ||
    dMm <= 0 ||
    dMm >= hMm ||
    asProvMm2 <= 0 ||
    barCount < 1
  ) {
    return {
      valid: false,
      exposure,
      momentSlsKNm,
      ecEffGPa: 0,
      modularRatioAe: 0,
      neutralAxisXMm: 0,
      steelStressFsMPa: 0,
      steelStressLimitOk: false,
      cMinToMainBarMm,
      barClearSpacingMm: 0,
      barCentreSpacingMm: 0,
      acrCornerMm: 0,
      acrMidBarMm: 0,
      acrGoverningMm: 0,
      eps1: 0,
      epsM: 0,
      crackWidthMm: 0,
      crackLimitMm,
      utilization: 0,
      status: 'NOT_ASSESSED',
      noteZh: '截面參數或鋼筋資料不完整，無法計算 Eq. 7.1 裂縫寬度。',
      noteEn: 'Invalid section or bar parameters for Eq. 7.1 direct crack width calculation.',
    };
  }

  // Long-term effective concrete modulus Ec,eff = Ec,28 / 2 (Cl. 7.2.2, Es = 200 GPa)
  const ec28GPa = concreteElasticModulus(fcu);
  const ecEffGPa = ec28GPa / 2;
  const esMPa = 200_000;
  const modularRatioAe = esMPa / (ecEffGPa * 1000);

  // Cracked elastic neutral axis x from 0.5 * bw * x^2 = ae * As * (d - x)
  const rhoAe = (modularRatioAe * asProvMm2) / bwMm;
  const neutralAxisXMm = -rhoAe + Math.sqrt(rhoAe * rhoAe + 2 * rhoAe * dMm);

  // Service steel stress fs = M_sls / (As * (d - x/3))
  const leverArmElasticMm = Math.max(1, dMm - neutralAxisXMm / 3);
  const momentAbsNmm = Math.abs(momentSlsKNm) * 1e6;
  const steelStressFsMPa = momentAbsNmm / (asProvMm2 * leverArmElasticMm);
  const steelStressLimitOk = steelStressFsMPa <= 0.8 * fy;

  // Bar spacing across bottom layer (single-layer estimate; multi-layer capped at outer edge bars)
  const edgeToBarCentreMm = cMinToMainBarMm + barDiaMm / 2;
  const effectiveBarSpreadMm = Math.max(0, bwMm - 2 * edgeToBarCentreMm);
  const barsInBottomLayer = Math.max(2, Math.min(barCount, Math.max(2, Math.floor(effectiveBarSpreadMm / Math.max(barDiaMm + 25, 45)) + 1)));
  const barCentreSpacingMm = barsInBottomLayer > 1 ? effectiveBarSpreadMm / (barsInBottomLayer - 1) : 0;
  const barClearSpacingMm = Math.max(0, barCentreSpacingMm - barDiaMm);

  // Distance a_cr to nearest tension bar surface (soffit corner & mid-way between adjacent bars)
  const acrCornerMm = Math.max(
    cMinToMainBarMm,
    Math.hypot(edgeToBarCentreMm, edgeToBarCentreMm) - barDiaMm / 2
  );
  const acrMidBarMm = Math.max(
    cMinToMainBarMm,
    Math.hypot(barCentreSpacingMm / 2, edgeToBarCentreMm) - barDiaMm / 2
  );
  const acrGoverningMm = Math.max(acrCornerMm, acrMidBarMm);

  // HKCP Eq. 7.2(a) average strain at soffit (a' = h)
  const denomHx = Math.max(1, hMm - neutralAxisXMm);
  const denomDx = Math.max(1, dMm - neutralAxisXMm);
  const eps1 = (steelStressFsMPa / esMPa) * (denomHx / denomDx);
  const tensionStiffeningDeduction =
    (bwMm * denomHx * denomHx) / (3 * esMPa * asProvMm2 * denomDx);
  const epsM = Math.max(0, eps1 - tensionStiffeningDeduction);

  // HKCP Eq. 7.1 surface crack width w_k
  const crackDenom = 1 + 2 * Math.max(0, (acrGoverningMm - cMinToMainBarMm) / denomHx);
  const crackWidthMm = (3 * acrGoverningMm * epsM) / crackDenom;
  const utilization = crackLimitMm > 0 ? crackWidthMm / crackLimitMm : 0;

  let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (crackWidthMm > crackLimitMm || !steelStressLimitOk) {
    status = 'FAIL';
  } else if (utilization > 0.85) {
    status = 'WARN';
  }

  const noteZh =
    status === 'FAIL'
      ? !steelStressLimitOk
        ? `服務階段鋼筋應力 f_s = ${steelStressFsMPa.toFixed(1)} MPa > 0.8 f_y（${(0.8 * fy).toFixed(0)} MPa），或計算裂縫寬度 w_k = ${crackWidthMm.toFixed(3)} mm 超逾 Table 7.1 限值 ${crackLimitMm} mm。`
        : `估算表面裂縫寬度 w_k = ${crackWidthMm.toFixed(3)} mm > Table 7.1 限值 ${crackLimitMm} mm；建議縮小主筋間距、改用較小直徑鋼筋或增加配筋面積。`
      : `以長期有效模量 Ec,eff = Ec,28/2 = ${ecEffGPa.toFixed(2)} GPa 計算（Eq. 7.1–7.2(a)），w_k = ${crackWidthMm.toFixed(3)} mm ≤ ${crackLimitMm} mm（Table 7.1）。`;

  const noteEn =
    status === 'FAIL'
      ? `Estimated surface crack width w_k = ${crackWidthMm.toFixed(3)} mm exceeds Table 7.1 limit (${crackLimitMm} mm) or steel stress f_s = ${steelStressFsMPa.toFixed(1)} MPa > 0.8 fy.`
      : `Evaluated with long-term Ec,eff = Ec,28/2 = ${ecEffGPa.toFixed(2)} GPa per Cl. 7.2.2–7.2.3 Eq. 7.1–7.2(a): w_k = ${crackWidthMm.toFixed(3)} mm <= ${crackLimitMm} mm (Table 7.1).`;

  return {
    valid: true,
    exposure,
    momentSlsKNm,
    ecEffGPa,
    modularRatioAe,
    neutralAxisXMm,
    steelStressFsMPa,
    steelStressLimitOk,
    cMinToMainBarMm,
    barClearSpacingMm,
    barCentreSpacingMm,
    acrCornerMm,
    acrMidBarMm,
    acrGoverningMm,
    eps1,
    epsM,
    crackWidthMm,
    crackLimitMm,
    utilization,
    status,
    noteZh,
    noteEn,
  };
}

/**
 * Estimates unfactored SLS gravity bending moment (1.0 Gk + 1.0 Qk) from the governing ULS
 * moment using the beam's dead-to-live load ratio (falling back to 1 / 1.48 when gravity loads are zero).
 */
export function estimateBeamSlsMomentKNm(params: {
  governingMomentKNm: number;
  includeSelfWeight: boolean;
  selfWeightKNm: number;
  gkExtra: number;
  qk: number;
  tdlGkPeak: number;
  tdlQkPeak: number;
  pointLoadGk: number;
  pointLoadQk: number;
  totalLengthM: number;
}): number {
  const len = Math.max(params.totalLengthM, 0.5);
  const gkEq =
    (params.includeSelfWeight ? params.selfWeightKNm : 0) +
    params.gkExtra +
    0.5 * params.tdlGkPeak +
    params.pointLoadGk / len;
  const qkEq = params.qk + 0.5 * params.tdlQkPeak + params.pointLoadQk / len;
  const ulsDenom = 1.4 * gkEq + 1.6 * qkEq;
  const slsToUls = ulsDenom > 1e-6 ? (gkEq + qkEq) / ulsDenom : 1 / 1.48;
  return Math.max(0, Math.abs(params.governingMomentKNm) * slsToUls);
}

/**
 * Generates live HKCP Durability Cover, Bond/Anchorage/Lap, and Direct Crack Width
 * evaluations + traceable CoP steps for a reinforced concrete beam.
 */
export function evaluateBeamDetailingAndServiceability(params: {
  bwMm: number;
  hMm: number;
  dMm: number;
  coverMm: number;
  linkDiaMm: HkBarDia;
  mainBarDiaMm: HkBarDia;
  barCount: number;
  asProvMm2: number;
  fcu: ConcreteGrade;
  steelGrade: SteelGrade;
  momentSlsKNm: number;
  exposure?: ExposureCondition;
  lapCondition?: LapPositionCondition;
}): BeamDetailingServiceabilityBundle {
  const exposure = params.exposure ?? 1;
  const lapCondition = params.lapCondition ?? 'standard';
  const fy = gradeToFy(params.steelGrade);

  const cover = checkDurabilityCover({
    exposure,
    memberClass: 'other',
    fcu: params.fcu,
    providedCoverMm: params.coverMm,
    mainBarDiaMm: params.mainBarDiaMm,
    linkDiaMm: params.linkDiaMm,
  });

  const anchorage = calcBondAnchorageLap({
    fcu: params.fcu,
    steelGrade: params.steelGrade,
    barDiaMm: params.mainBarDiaMm,
    lapCondition,
  });

  const crack = calcDirectCrackWidth({
    bwMm: params.bwMm,
    hMm: params.hMm,
    dMm: params.dMm,
    coverMm: params.coverMm,
    linkDiaMm: params.linkDiaMm,
    barDiaMm: params.mainBarDiaMm,
    barCount: params.barCount,
    asProvMm2: params.asProvMm2,
    fcu: params.fcu,
    fy,
    momentSlsKNm: params.momentSlsKNm,
    exposure,
  });

  const steps: TraceableStep[] = [
    {
      stepId: 'beam.detailing.cover',
      category: 'DETAILING',
      title: '耐久性保護層與最低強度檢核 (Table 4.2)',
      titleEn: 'Durability Nominal Cover & Min Grade (Table 4.2)',
      symbol: 'c_{nom}',
      value: cover.governingMinCoverMm !== null ? `${cover.providedCoverMm} / ≥ ${cover.governingMinCoverMm}` : `${cover.providedCoverMm} mm`,
      unit: 'mm',
      formulaLatex: String.raw`c_{nom} \ge \max(c_{dur,\text{Table 4.2}},\; \phi_{bar} - \phi_v)`,
      substitutionLatex:
        cover.governingMinCoverMm !== null
          ? String.raw`c_{nom}=${cover.providedCoverMm}\text{ mm}\;${cover.providedCoverMm >= cover.governingMinCoverMm && cover.gradeAdequate ? '\\ge' : '<'}\;\max(${cover.minDurabilityCoverMm},${cover.minBondCoverMm})=${cover.governingMinCoverMm}\text{ mm}\quad(\text{C}${params.fcu},\;w/c\le ${cover.maxFreeWCRatio.toFixed(2)})`
          : String.raw`c_{nom}=${cover.providedCoverMm}\text{ mm}\quad(\text{C}${params.fcu}\text{ — Cond. }${exposure})`,
      status: cover.status,
      sourcePages: [27, 29],
      note: cover.summaryZh,
      noteEn: cover.summaryEn,
      copSource: makeCopRef(
        'Section 4: Durability & Fire',
        'Cl. 4.2.3.2 & Cl. 4.2.4.4',
        43,
        undefined,
        'Table 4.1 & Table 4.2 (pp. 27–29)',
        'Applies to 20 mm normal-weight aggregate; verify fire cover separately per Cl. 4.3.'
      ),
    },
    {
      stepId: 'beam.detailing.anchorage',
      category: 'DETAILING',
      title: '受拉錨固與搭接長度 (Cl. 8.4.4 & 8.7.3)',
      titleEn: 'Tension Anchorage & Lap Length (Table 8.3–8.4)',
      symbol: 'L_{anc} / L_{lap}',
      value: `${anchorage.tensionAnchorageMm} / ${anchorage.tensionLapMm}`,
      unit: 'mm',
      formulaLatex: String.raw`f_{bu}=\beta\sqrt{\min(f_{cu},60)},\quad L_{anc}=\frac{0.87f_y}{4f_{bu}}\phi,\quad L_{lap}=\max(k_{lap}L_{anc},\,15\phi,\,300)`,
      substitutionLatex: String.raw`f_{bu}=${anchorage.betaTension.toFixed(2)}\sqrt{${anchorage.fcuCapped}}=${anchorage.fbuTensionMPa.toFixed(2)}\text{ MPa}\;\Rightarrow\;L_{anc}=${anchorage.kATension.toFixed(1)}\phi=${anchorage.tensionAnchorageMm}\text{ mm},\;L_{lap}=${anchorage.tensionLapFactor.toFixed(1)}\times L_{anc}=${anchorage.tensionLapMm}\text{ mm}`,
      status: 'INFO',
      sourcePages: [119, 120, 122],
      note: `${anchorage.barTypeLabel}：受拉錨固 ${anchorage.tensionAnchorageMm} mm（${anchorage.kATension.toFixed(1)}φ）、受壓錨固 ${anchorage.compressionAnchorageMm} mm（${anchorage.kACompression.toFixed(1)}φ）；受拉搭接係數 ${anchorage.tensionLapFactor.toFixed(1)}× → ${anchorage.tensionLapMm} mm，受壓搭接 1.25× → ${anchorage.compressionLapMm} mm；簡支端支座中心以外至少伸入 12φ = ${anchorage.simpleSupportEndAnchorageMm} mm。`,
      noteEn: `${anchorage.barTypeLabel}: Tension anchorage ${anchorage.tensionAnchorageMm} mm (${anchorage.kATension.toFixed(1)}d), compression ${anchorage.compressionAnchorageMm} mm (${anchorage.kACompression.toFixed(1)}d); tension lap (${anchorage.tensionLapFactor.toFixed(1)}x) = ${anchorage.tensionLapMm} mm; compression lap (1.25x) = ${anchorage.compressionLapMm} mm; simple-support end anchorage >= 12d = ${anchorage.simpleSupportEndAnchorageMm} mm.`,
      copSource: makeCopRef(
        'Section 8: Bond, Anchorage & Laps',
        'Cl. 8.4.4 & Cl. 8.7.3',
        133,
        undefined,
        'Table 8.3 & Table 8.4 (pp. 119–123)',
        'Concrete strength capped at fcu = 60 MPa for bond stress. Top/corner laps require 1.4x or 2.0x factor when cover < 2*phi or clear spacing < max(75mm, 6*phi).'
      ),
    },
    {
      stepId: 'beam.sls.crack',
      category: 'SLS',
      title: '直接表面裂縫寬度檢核 (Cl. 7.2 Eq. 7.1)',
      titleEn: 'Direct Surface Crack Width Check (Eq. 7.1–7.2a)',
      symbol: 'w_k',
      value: crack.valid ? `${crack.crackWidthMm.toFixed(3)} / ${crack.crackLimitMm.toFixed(1)}` : 'N/A',
      unit: 'mm',
      formulaLatex: String.raw`w_k=\frac{3a_{cr}\varepsilon_m}{1+2\left(\frac{a_{cr}-c_{\min}}{h-x}\right)},\quad \varepsilon_m=\varepsilon_1-\frac{b_t(h-x)^2}{3E_s A_s(d-x)}`,
      substitutionLatex: crack.valid
        ? String.raw`M_{SLS}=${crack.momentSlsKNm.toFixed(1)}\text{ kNm},\;x=${crack.neutralAxisXMm.toFixed(1)}\text{ mm},\;f_s=${crack.steelStressFsMPa.toFixed(1)}\text{ MPa},\;a_{cr}=${crack.acrGoverningMm.toFixed(1)}\text{ mm}\;\Rightarrow\;w_k=${crack.crackWidthMm.toFixed(3)}\text{ mm}\;${crack.crackWidthMm <= crack.crackLimitMm ? '\\le' : '>'}\;${crack.crackLimitMm.toFixed(1)}\text{ mm}`
        : String.raw`\text{Not assessed}`,
      status: crack.status,
      sourcePages: [103, 104, 105],
      note: crack.noteZh,
      noteEn: crack.noteEn,
      copSource: makeCopRef(
        'Section 7: Serviceability Limit States',
        'Cl. 7.2.1–7.2.3',
        118,
        'Eq. 7.1 & Eq. 7.2(a)',
        'Table 7.1 (pp. 103–105)',
        'Uses unfactored SLS gravity moment (1.0Gk + 1.0Qk) with long-term Ec,eff = Ec,28/2 and cracked elastic section assuming single bottom tension layer.'
      ),
    },
  ];

  return { cover, anchorage, crack, steps };
}
