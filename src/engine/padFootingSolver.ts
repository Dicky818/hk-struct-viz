/**
 * HKStructViz Stage C (v0.11.0) — Single-Column Rectangular RC Pad Footing Engine
 *
 * Primary Hong Kong BD Code References (verified against official PDFs):
 * - Code of Practice for Foundations 2017 (2024 Ed. + Sep 2025 Amendments, PNAP APP-18):
 *   Cl. 4.2 (Allowable bearing pressure), Cl. 4.3 (Structural RC & stability), Cl. 4.4.1 (Pad footings & settlement).
 * - Code of Practice for Structural Use of Concrete 2013 (2020 Ed. + Feb 2022, Jun 2023, Apr 2024 Amend.):
 *   Cl. 6.7.1.1 (Uniform/linear soil reaction), Cl. 6.7.1.2 (Critical flexural section at column face),
 *   Cl. 6.7.2.1 (Design moment, no redistribution), Cl. 6.7.2.2 (Rebar concentration),
 *   Cl. 6.7.2.3–6.7.2.4 (One-way shear at 1.0d & punching shear at 1.5d, Table 6.3, Cl. 6.1.5.6–7),
 *   Table 9.1 (Minimum tension reinforcement 0.13% * alpha_min).
 */

import type { ConcreteGrade, CopSourceRef, HkBarDia, SteelGrade } from '../types/structural';

export const FOOTING_CONCRETE_UNIT_WEIGHT = 24.5; // CoP DIL 2011 (2021 Ed.) Appendix A

export type SoilBearingBasis = 'gross' | 'net';
export type CheckVerdict = 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED' | 'NOT_ASSESSED';
export type RebarLayerOrder = 'x-bottom' | 'y-bottom' | 'mean-symmetric';

export interface PadFootingInputs {
  // Footing & Column Geometry
  lxM: number;                 // Footing plan length along X (m)
  lyM: number;                 // Footing plan width along Y (m)
  thicknessMm: number;         // Overall pad thickness h (mm)
  colCxMm: number;             // Column dimension along X (mm)
  colCyMm: number;             // Column dimension along Y (mm)
  coverMm: number;             // Bottom nominal concrete cover (mm, typically 50–75 mm)
  backfillDepthM: number;      // Soil backfill depth above pad top (m)
  soilUnitWeightKNm3: number;  // Soil unit weight (kN/m³, e.g. 18.0)
  includeOverburdenInSls: boolean;

  // Materials & Reinforcement
  fcu: ConcreteGrade;
  steelGrade: SteelGrade;
  barDiaX: HkBarDia;           // Main bar parallel to X (resisting Mx)
  barSpacingXMm: number;
  barDiaY: HkBarDia;           // Main bar parallel to Y (resisting My)
  barSpacingYMm: number;
  layerOrder: RebarLayerOrder;

  // Geotechnical / Soil Bearing Input (MANDATORY — NO HIDDEN DEFAULT PASS!)
  soilBearingKPa: number | null;
  soilBearingBasis: SoilBearingBasis;
  soilProvenanceNote: string;  // GI report / BD Foundation Code Table 2.1 ground classification

  // SLS Unfactored Column Base Actions (+N downward; Mx varies pressure along X; My varies along Y)
  nSlsKN: number;
  mxSlsKNm: number;
  mySlsKNm: number;

  // ULS Factored Column Base Actions (Strictly separate from SLS — NEVER mixed!)
  nUlsKN: number;
  mxUlsKNm: number;
  myUlsKNm: number;

  // Optional provenance tag when imported from Stage B Project Model
  importedFromNode?: string;

  // Phase 3 (v0.14.0): Opt-in cracked-base partial uplift & stability FOS (BD CoP Foundations 2017 Cl. 2.5.4 / 4.3)
  allowCrackedUpliftRedistribution?: boolean;
  enableStabilityChecks?: boolean;
  hxSlsKN?: number;
  hySlsKN?: number;
  baseFrictionCoeff?: number;      // tan(delta) concrete-on-soil, default 0.45
  overturningFosRequired?: number; // BD CoP Foundations Cl. 2.5.4: 2.0
  slidingFosRequired?: number;     // BD CoP Foundations Cl. 2.5.4: 1.5
}

export interface CrackedBaseResult {
  active: boolean;
  mode: 'uniaxial' | 'biaxial';
  qMaxCrackedKPa: number;
  contactAreaRatio: number;
  upliftAreaRatio: number;
  effectiveLengthM: number | null;
  converged: boolean;
  noteZh: string;
}

export interface PadStabilityResult {
  assessed: boolean;
  hxSlsKN: number;
  hySlsKN: number;
  hResultantKN: number;
  frictionCoeff: number;
  mStabX_KNm: number;
  mOtX_KNm: number;
  fosOverturningX: number;
  mStabY_KNm: number;
  mOtY_KNm: number;
  fosOverturningY: number;
  fosOverturningMin: number;
  fosOverturningReq: number;
  overturningVerdict: CheckVerdict;
  slidingResistanceKN: number;
  fosSliding: number;
  fosSlidingReq: number;
  slidingVerdict: CheckVerdict;
  verdict: CheckVerdict;
}

export interface CornerPressures {
  qPP: number; // (+Lx/2, +Ly/2)
  qPM: number; // (+Lx/2, -Ly/2)
  qMP: number; // (-Lx/2, +Ly/2)
  qMM: number; // (-Lx/2, -Ly/2)
  qMax: number;
  qMin: number;
  qAvg: number;
}

export interface FlexureDirResult {
  direction: 'X' | 'Y';
  cantileverM: number;
  stripWidthM: number;
  dMm: number;
  pFaceKPa: number;
  pEdgeKPa: number;
  momentKNm: number;
  momentPerM_KNm: number;
  kValue: number;
  kPrime: number;
  zMm: number;
  asReqTotalMm2: number;
  asMinTotalMm2: number;
  asGovTotalMm2: number;
  asProvTotalMm2: number;
  asProvPerMMm2: number;
  rhoPct: number;
  barLabel: string;
  concentrationTriggered: boolean;
  concentrationLimitMm: number;
  concentrationBandWidthMm: number;
  utilRatio: number;
  verdict: CheckVerdict;
}

export interface OneWayShearDirResult {
  direction: 'X' | 'Y';
  dMm: number;
  overhangBeyond1dM: number;
  applicable: boolean;
  shearKN: number;
  vMPa: number;
  vcMPa: number;
  utilRatio: number;
  verdict: CheckVerdict;
  note: string;
}

export interface PunchingShearResult {
  dAvgMm: number;
  u0Mm: number;
  vMaxMPa: number;
  vMaxLimitMPa: number;
  faceVerdict: CheckVerdict;
  perimeterInsideFooting: boolean;
  hxM: number;
  hyM: number;
  u1Mm: number;
  areaInsideM2: number;
  vPunchKN: number;
  v1MPa: number;
  vcMPa: number;
  rhoAvgPct: number;
  utilRatio: number;
  eccentricityWarning: boolean;
  verdict: CheckVerdict;
  note: string;
}

export interface PadFootingStep {
  id: string;
  titleZh: string;
  titleEn: string;
  formula: string;
  values: string;
  derivation: string;
  verdict: CheckVerdict;
  source: CopSourceRef;
}

export interface PadFootingResult {
  /** True ONLY when input validation, soil provenance, and full-contact assumptions are NOT blocked */
  blocked: boolean;
  blockReasons: { code: string; messageZh: string; messageEn: string }[];

  // Block 1: SLS Geotechnical Bearing
  sls: {
    areaM2: number;
    footingSelfWeightKPa: number;
    backfillKPa: number;
    footingSelfWeightKN: number;
    backfillKN: number;
    nTotalBaseKN: number;
    exM: number;
    eyM: number;
    kernRatio: number; // 6|ex|/Lx + 6|ey|/Ly (<=1 full contact, =1 boundary, >1 partial uplift)
    grossCorners: CornerPressures;
    netCorners: CornerPressures;
    comparedMaxKPa: number;
    allowableKPa: number | null;
    utilization: number | null;
    integralEquilibriumResidualKN: number;
    integralMomentXResidualKNm: number;
    integralMomentYResidualKNm: number;
    upliftDetected: boolean;
    atMiddleThirdBoundary: boolean;
    crackedRedistribution?: CrackedBaseResult;
    verdict: CheckVerdict;
    noteZh: string;
    noteEn: string;
  };
  stability?: PadStabilityResult;

  // Block 2: ULS Structural RC (Strictly net soil reaction from factored column actions)
  uls: {
    netCorners: CornerPressures;
    upliftDetected: boolean;
    exUlsM: number;
    eyUlsM: number;
    kernRatioUls: number;
    flexureX: FlexureDirResult;
    flexureY: FlexureDirResult;
    oneWayShearX: OneWayShearDirResult;
    oneWayShearY: OneWayShearDirResult;
    punching: PunchingShearResult;
  };

  // Honest Individual Verdicts — NEVER emits a fake global footing PASS!
  verdicts: {
    slsBearing: CheckVerdict;
    ulsFlexureX: CheckVerdict;
    ulsFlexureY: CheckVerdict;
    ulsOneWayShearX: CheckVerdict;
    ulsOneWayShearY: CheckVerdict;
    ulsPunching: CheckVerdict;
    settlement: 'NOT_ASSESSED';
    slidingOverturning: CheckVerdict;
  };

  warnings: string[];
  steps: PadFootingStep[];
}

const COP_FOUND_2017_BASE = {
  codeId: 'HK-BD-FOUND-2017',
  codeTitle: 'HK BD Code of Practice for Foundations 2017 (2024 Ed.)',
  amendmentStatus: 'Incl. Sep 2025 Amendments (PNAP APP-18)',
  pdfUrl: 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf',
};

const COP_CONC_2013_BASE = {
  codeId: 'HK-BD-CONC-2013',
  codeTitle: 'HK BD CoP for Structural Use of Concrete 2013 (2020 Ed.)',
  amendmentStatus: 'Incl. Feb 2022, Jun 2023 & Apr 2024 Amendments',
  pdfUrl: 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf',
};

function getKPrime(fcu: number): number {
  if (fcu <= 45) return 0.156;
  if (fcu <= 70) return 0.120;
  return 0.094;
}

function getFy(grade: SteelGrade): number {
  return grade === '250' ? 250 : 500;
}

/**
 * HK BD CoP Concrete 2013 Table 6.3 concrete shear strength vc (N/mm²),
 * with Note 3 fcu cap at 80 N/mm² and depth factor floor 0.67 (without links, Cl. 6.1.3.5).
 */
export function computeTable63VcMPa(rhoPct: number, dMm: number, fcu: number): number {
  const rhoEff = Math.min(3.0, Math.max(0.15, rhoPct));
  const depthFactor = Math.max(0.67, Math.pow(400 / Math.max(1, dMm), 0.25));
  const fcuEff = Math.min(80, Math.max(25, fcu));
  const vc25 = (0.79 * Math.pow(rhoEff, 1 / 3) * depthFactor) / 1.25;
  return vc25 * Math.pow(fcuEff / 25, 1 / 3);
}

/**
 * Table 9.1 min tension steel percentage (Grade 500: 0.13% * alpha_min; Grade 250: 0.24% * alpha_min).
 */
function computeMinSteelRatioPct(fcu: number, fy: number): number {
  const alphaMin = Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0);
  const basePct = fy >= 500 ? 0.13 : 0.24;
  return basePct * alphaMin;
}

function computeLinearCorners(nKN: number, mxKNm: number, myKNm: number, lxM: number, lyM: number): CornerPressures {
  const area = lxM * lyM;
  const qAvg = nKN / area;
  const dqX = (6 * mxKNm) / (lyM * lxM * lxM);
  const dqY = (6 * myKNm) / (lxM * lyM * lyM);
  const qPP = qAvg + dqX + dqY;
  const qPM = qAvg + dqX - dqY;
  const qMP = qAvg - dqX + dqY;
  const qMM = qAvg - dqX - dqY;
  return {
    qPP,
    qPM,
    qMP,
    qMM,
    qMax: Math.max(qPP, qPM, qMP, qMM),
    qMin: Math.min(qPP, qPM, qMP, qMM),
    qAvg,
  };
}

export function analyzePadFooting(inputs: PadFootingInputs): PadFootingResult {
  const blockReasons: { code: string; messageZh: string; messageEn: string }[] = [];
  const warnings: string[] = [];

  // 1. Basic geometry & action validity guards
  if (
    !Number.isFinite(inputs.lxM) ||
    !Number.isFinite(inputs.lyM) ||
    inputs.lxM <= 0.4 ||
    inputs.lyM <= 0.4 ||
    inputs.thicknessMm < 200 ||
    inputs.colCxMm <= 0 ||
    inputs.colCyMm <= 0 ||
    inputs.colCxMm / 1000 >= inputs.lxM ||
    inputs.colCyMm / 1000 >= inputs.lyM
  ) {
    blockReasons.push({
      code: 'INVALID_GEOMETRY',
      messageZh: '基礎尺寸或柱尺寸無效（柱寬必須嚴格小於基礎寬度且板厚 ≥ 200 mm）。',
      messageEn: 'Invalid footing/column geometry (column must fit strictly inside pad, h >= 200 mm).',
    });
  }
  if (inputs.nSlsKN <= 0 || inputs.nUlsKN <= 0) {
    blockReasons.push({
      code: 'NON_POSITIVE_AXIAL',
      messageZh: '獨立基礎軸壓荷載（SLS / ULS）必須大於零；純抗拔基礎不屬首版範圍。',
      messageEn: 'SLS and ULS axial compression must be positive; pure uplift anchors are out of v1 scope.',
    });
  }

  // 2. Mandatory Soil / Geotechnical Provenance Guard (NO fake default soil PASS!)
  const missingSoil =
    inputs.soilBearingKPa === null ||
    !Number.isFinite(inputs.soilBearingKPa) ||
    inputs.soilBearingKPa <= 0 ||
    !inputs.soilProvenanceNote.trim();
  if (missingSoil) {
    blockReasons.push({
      code: 'MISSING_SOIL_PROVENANCE',
      messageZh: '欠缺明確岩土容許承載力 qa 或地質勘察／規範依據，已封鎖承載力通過結論（絕不使用隱藏預設土力值）。',
      messageEn: 'Allowable bearing pressure qa or geotechnical provenance missing; bearing PASS blocked (no hidden default soil).',
    });
  }

  const lxM = Math.max(0.5, inputs.lxM);
  const lyM = Math.max(0.5, inputs.lyM);
  const areaM2 = lxM * lyM;
  const hM = inputs.thicknessMm / 1000;
  const cxM = inputs.colCxMm / 1000;
  const cyM = inputs.colCyMm / 1000;

  // === BLOCK 1: SLS GEOTECHNICAL BEARING PRESSURE ===
  const footingSelfWeightKPa = FOOTING_CONCRETE_UNIT_WEIGHT * hM;
  const backfillKPa = Math.max(0, inputs.backfillDepthM) * Math.max(0, inputs.soilUnitWeightKNm3);
  const footingSelfWeightKN = footingSelfWeightKPa * areaM2;
  const backfillKN = backfillKPa * areaM2;
  const addedOverburdenKN = inputs.includeOverburdenInSls ? footingSelfWeightKN + backfillKN : 0;
  const nTotalBaseKN = inputs.nSlsKN + addedOverburdenKN;

  const grossCorners = computeLinearCorners(nTotalBaseKN, inputs.mxSlsKNm, inputs.mySlsKNm, lxM, lyM);
  // Net soil pressure increment above original soil overburden removed by excavation
  const removedSoilOverburdenKPa = inputs.includeOverburdenInSls
    ? Math.max(0, inputs.soilUnitWeightKNm3) * (hM + Math.max(0, inputs.backfillDepthM))
    : 0;
  const netCorners: CornerPressures = {
    qPP: grossCorners.qPP - removedSoilOverburdenKPa,
    qPM: grossCorners.qPM - removedSoilOverburdenKPa,
    qMP: grossCorners.qMP - removedSoilOverburdenKPa,
    qMM: grossCorners.qMM - removedSoilOverburdenKPa,
    qMax: grossCorners.qMax - removedSoilOverburdenKPa,
    qMin: grossCorners.qMin - removedSoilOverburdenKPa,
    qAvg: grossCorners.qAvg - removedSoilOverburdenKPa,
  };

  const exM = nTotalBaseKN > 0 ? inputs.mxSlsKNm / nTotalBaseKN : 0;
  const eyM = nTotalBaseKN > 0 ? inputs.mySlsKNm / nTotalBaseKN : 0;
  const kernRatio = (6 * Math.abs(exM)) / lxM + (6 * Math.abs(eyM)) / lyM;

  // Exact analytical integral check of 4-corner bilinear pressure plane:
  // Integral over [-Lx/2, Lx/2] x [-Ly/2, Ly/2] equals A * avg(4 corners)
  const integralN = areaM2 * ((grossCorners.qPP + grossCorners.qPM + grossCorners.qMP + grossCorners.qMM) / 4);
  const integralMx = ((lyM * lxM * lxM) / 12) * ((grossCorners.qPP + grossCorners.qPM - grossCorners.qMP - grossCorners.qMM) / 2);
  const integralMy = ((lxM * lyM * lyM) / 12) * ((grossCorners.qPP - grossCorners.qPM + grossCorners.qMP - grossCorners.qMM) / 2);

  const UPLIFT_TOL = 1e-4; // kPa tolerance for exact middle-third boundary detection
  const slsUpliftDetected = grossCorners.qMin < -UPLIFT_TOL;
  const atMiddleThirdBoundary = !slsUpliftDetected && Math.abs(grossCorners.qMin) <= UPLIFT_TOL;

  // Phase 3: Opt-in non-linear no-tension cracked-base pressure redistribution
  const allowCracked = inputs.allowCrackedUpliftRedistribution === true;
  let crackedRedistribution: CrackedBaseResult | undefined;
  let crackedResolved = false;

  if (slsUpliftDetected && allowCracked && nTotalBaseKN > 0) {
    const absEx = Math.abs(exM);
    const absEy = Math.abs(eyM);
    const stableInsideBase = absEx < lxM / 2 - 1e-4 && absEy < lyM / 2 - 1e-4;
    if (stableInsideBase) {
      if (absEy < 1e-6 && absEx > lxM / 6) {
        const lEff = 3 * (lxM / 2 - absEx);
        const qPeak = (2 * nTotalBaseKN) / (lyM * lEff);
        const contactRatio = Math.min(1, lEff / lxM);
        crackedResolved = contactRatio >= 0.25;
        crackedRedistribution = {
          active: true,
          mode: 'uniaxial',
          qMaxCrackedKPa: qPeak,
          contactAreaRatio: contactRatio,
          upliftAreaRatio: 1 - contactRatio,
          effectiveLengthM: lEff,
          converged: true,
          noteZh: `單向開裂基底無拉力重分布：有效受壓長 L_eff = 3(Lx/2−|ex|) = ${lEff.toFixed(3)} m（接觸率 ${(contactRatio * 100).toFixed(1)}%），最大趾端總壓應力 q_max = ${qPeak.toFixed(2)} kPa。`,
        };
      } else if (absEx < 1e-6 && absEy > lyM / 6) {
        const lEff = 3 * (lyM / 2 - absEy);
        const qPeak = (2 * nTotalBaseKN) / (lxM * lEff);
        const contactRatio = Math.min(1, lEff / lyM);
        crackedResolved = contactRatio >= 0.25;
        crackedRedistribution = {
          active: true,
          mode: 'uniaxial',
          qMaxCrackedKPa: qPeak,
          contactAreaRatio: contactRatio,
          upliftAreaRatio: 1 - contactRatio,
          effectiveLengthM: lEff,
          converged: true,
          noteZh: `單向開裂基底無拉力重分布：有效受壓寬 L_eff = 3(Ly/2−|ey|) = ${lEff.toFixed(3)} m（接觸率 ${(contactRatio * 100).toFixed(1)}%），最大趾端總壓應力 q_max = ${qPeak.toFixed(2)} kPa。`,
        };
      } else {
        const NG = 24;
        const dx = lxM / NG;
        const dy = lyM / NG;
        const dA = dx * dy;
        let a = grossCorners.qAvg;
        let b = (12 * inputs.mxSlsKNm) / (lyM * lxM ** 3);
        let c = (12 * inputs.mySlsKNm) / (lxM * lyM ** 3);
        let converged = false;
        let contactCells = 0;
        for (let iter = 0; iter < 40; iter++) {
          let fN = 0, fMx = 0, fMy = 0;
          let j00 = 0, j01 = 0, j02 = 0, j11 = 0, j12 = 0, j22 = 0;
          contactCells = 0;
          for (let ix = 0; ix < NG; ix++) {
            const x = -lxM / 2 + (ix + 0.5) * dx;
            for (let iy = 0; iy < NG; iy++) {
              const y = -lyM / 2 + (iy + 0.5) * dy;
              const q = a + b * x + c * y;
              if (q > 0) {
                contactCells++;
                const qdA = q * dA;
                fN += qdA;
                fMx += qdA * x;
                fMy += qdA * y;
                j00 += dA;
                j01 += x * dA;
                j02 += y * dA;
                j11 += x * x * dA;
                j12 += x * y * dA;
                j22 += y * y * dA;
              }
            }
          }
          const r0 = fN - nTotalBaseKN;
          const r1 = fMx - inputs.mxSlsKNm;
          const r2 = fMy - inputs.mySlsKNm;
          if (Math.abs(r0) < 1e-2 && Math.abs(r1) < 1e-2 && Math.abs(r2) < 1e-2) {
            converged = true;
            break;
          }
          const reg = 1e-9;
          const m00 = j00 + reg, m01 = j01, m02 = j02;
          const m11 = j11 + reg, m12 = j12, m22 = j22 + reg;
          const det =
            m00 * (m11 * m22 - m12 * m12) -
            m01 * (m01 * m22 - m12 * m02) +
            m02 * (m01 * m12 - m11 * m02);
          if (Math.abs(det) < 1e-14) break;
          const da =
            (r0 * (m11 * m22 - m12 * m12) -
              m01 * (r1 * m22 - m12 * r2) +
              m02 * (r1 * m12 - m11 * r2)) / det;
          const db =
            (m00 * (r1 * m22 - m12 * r2) -
              r0 * (m01 * m22 - m12 * m02) +
              m02 * (m01 * r2 - r1 * m02)) / det;
          const dc =
            (m00 * (m11 * r2 - r1 * m12) -
              m01 * (m01 * r2 - r1 * m02) +
              r0 * (m01 * m12 - m11 * m02)) / det;
          a -= 0.7 * da;
          b -= 0.7 * db;
          c -= 0.7 * dc;
        }
        const qPeak = Math.max(
          0,
          a + b * (lxM / 2) + c * (lyM / 2),
          a + b * (lxM / 2) - c * (lyM / 2),
          a - b * (lxM / 2) + c * (lyM / 2),
          a - b * (lxM / 2) - c * (lyM / 2)
        );
        const contactRatio = contactCells / (NG * NG);
        crackedResolved = converged && contactRatio >= 0.25;
        crackedRedistribution = {
          active: true,
          mode: 'biaxial',
          qMaxCrackedKPa: qPeak,
          contactAreaRatio: contactRatio,
          upliftAreaRatio: 1 - contactRatio,
          effectiveLengthM: null,
          converged,
          noteZh: `雙向開裂基底無拉力數值重分布（24×24 網格）：受壓接觸率 ${(contactRatio * 100).toFixed(1)}%，最大角點總壓應力 q_max = ${qPeak.toFixed(2)} kPa。`,
        };
      }
      if (crackedRedistribution && crackedRedistribution.contactAreaRatio < 0.5) {
        warnings.push(
          `開裂基底接觸面積僅 ${(crackedRedistribution.contactAreaRatio * 100).toFixed(1)}%（< 50%），脫空區偏大，強烈建議加大基礎尺寸。`
        );
      }
    }
  }

  if (slsUpliftDetected && !crackedResolved) {
    blockReasons.push({
      code: 'SLS_PARTIAL_UPLIFT',
      messageZh: `SLS 基底出現部分脫空（q_min = ${grossCorners.qMin.toFixed(2)} kPa < 0，核比 ${kernRatio.toFixed(3)} > 1.0）。首版嚴禁將負壓強行歸零或輸出 PASS，請加大基礎尺寸或另行進行非線性受壓區重算。`,
      messageEn: `SLS partial uplift detected (q_min = ${grossCorners.qMin.toFixed(2)} kPa < 0, kern ratio ${kernRatio.toFixed(3)} > 1.0). Negative pressure is NOT clamped to zero; analysis blocked.`,
    });
  } else if (atMiddleThirdBoundary) {
    warnings.push(
      `SLS 恰好位於核心邊界（q_min = 0.00 kPa，核比 = ${kernRatio.toFixed(3)}）：已達無拉壓應力臨界點，任何額外彎矩將導致基底脫空。 / At middle-third boundary (q_min = 0 kPa).`
    );
  }

  const grossPeakForCheck = crackedResolved && crackedRedistribution ? crackedRedistribution.qMaxCrackedKPa : grossCorners.qMax;
  const netPeakForCheck = crackedResolved && crackedRedistribution
    ? Math.max(0, crackedRedistribution.qMaxCrackedKPa - removedSoilOverburdenKPa)
    : netCorners.qMax;
  const comparedMaxKPa = inputs.soilBearingBasis === 'gross' ? grossPeakForCheck : netPeakForCheck;
  const allowableKPa = inputs.soilBearingKPa && inputs.soilBearingKPa > 0 ? inputs.soilBearingKPa : null;
  const slsUtil = allowableKPa ? comparedMaxKPa / allowableKPa : null;

  let slsVerdict: CheckVerdict = 'PASS';
  let slsNoteZh = `全基底受壓接觸，最大${inputs.soilBearingBasis === 'gross' ? '總' : '淨'}壓應力 ≤ 容許承載力 qa。`;
  let slsNoteEn = `Full-base compression contact; max ${inputs.soilBearingBasis} pressure <= allowable qa.`;

  if (missingSoil || (slsUpliftDetected && !crackedResolved) || blockReasons.some((b) => b.code === 'INVALID_GEOMETRY' || b.code === 'NON_POSITIVE_AXIAL')) {
    slsVerdict = 'BLOCKED';
    slsNoteZh = slsUpliftDetected
      ? '基底脫空（q_min < 0），已 Fail-Closed 封鎖。'
      : '輸入或岩土承載力依據不完整，已封鎖承載力檢核。';
    slsNoteEn = slsUpliftDetected
      ? 'Partial base uplift (q_min < 0); blocked fail-closed.'
      : 'Missing/invalid inputs or soil provenance; bearing check blocked.';
  } else if (slsUtil !== null && slsUtil > 1.0) {
    slsVerdict = 'FAIL';
    slsNoteZh = `最大${inputs.soilBearingBasis === 'gross' ? '總' : '淨'}地基反力 ${comparedMaxKPa.toFixed(2)} kPa 超出容許承載力 ${allowableKPa?.toFixed(2)} kPa。`;
    slsNoteEn = `Max ${inputs.soilBearingBasis} bearing pressure ${comparedMaxKPa.toFixed(2)} kPa exceeds allowable ${allowableKPa?.toFixed(2)} kPa.`;
  } else if (crackedResolved && crackedRedistribution) {
    slsVerdict = crackedRedistribution.contactAreaRatio < 0.5 ? 'WARN' : 'PASS';
    slsNoteZh = crackedRedistribution.noteZh;
    slsNoteEn = `Cracked no-tension redistribution active (contact ${(crackedRedistribution.contactAreaRatio * 100).toFixed(1)}%), peak ${comparedMaxKPa.toFixed(2)} kPa <= qa.`;
  } else if (atMiddleThirdBoundary) {
    slsVerdict = 'WARN';
    slsNoteZh = '最大壓應力低於 qa，但最小反力達零壓臨界邊界（q_min = 0 kPa）。';
    slsNoteEn = 'Max pressure <= qa, but min pressure is at middle-third zero-tension boundary.';
  }

  // === BLOCK 2: ULS STRUCTURAL RC DESIGN (Net upward soil pressure from factored column loads ONLY) ===
  const ulsNetCorners = computeLinearCorners(inputs.nUlsKN, inputs.mxUlsKNm, inputs.myUlsKNm, lxM, lyM);
  const exUlsM = inputs.nUlsKN > 0 ? inputs.mxUlsKNm / inputs.nUlsKN : 0;
  const eyUlsM = inputs.nUlsKN > 0 ? inputs.myUlsKNm / inputs.nUlsKN : 0;
  const kernRatioUls = (6 * Math.abs(exUlsM)) / lxM + (6 * Math.abs(eyUlsM)) / lyM;
  const ulsUpliftDetected = ulsNetCorners.qMin < -UPLIFT_TOL;

  if (ulsUpliftDetected && !crackedResolved) {
    blockReasons.push({
      code: 'ULS_PARTIAL_UPLIFT',
      messageZh: `ULS 淨反力出現負壓脫空（p_min = ${ulsNetCorners.qMin.toFixed(2)} kPa < 0），線性反力彎矩與抗剪公式失效，已封鎖 ULS 抗力結論。`,
      messageEn: `ULS net soil reaction has negative uplift (p_min = ${ulsNetCorners.qMin.toFixed(2)} kPa < 0); linear RC flexure/shear blocked.`,
    });
  }

  // Effective depths dx, dy
  let dXMm: number;
  let dYMm: number;
  if (inputs.layerOrder === 'x-bottom') {
    dXMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaX / 2;
    dYMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaX - inputs.barDiaY / 2;
  } else if (inputs.layerOrder === 'y-bottom') {
    dYMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaY / 2;
    dXMm = inputs.thicknessMm - inputs.coverMm - inputs.barDiaY - inputs.barDiaX / 2;
  } else {
    const meanD = inputs.thicknessMm - inputs.coverMm - (inputs.barDiaX + inputs.barDiaY) / 2;
    dXMm = meanD;
    dYMm = meanD;
  }
  const dAvgMm = (dXMm + dYMm) / 2;

  const fy = getFy(inputs.steelGrade);
  const kPrime = getKPrime(inputs.fcu);
  const minRhoPct = computeMinSteelRatioPct(inputs.fcu, fy);

  const solveFlexureDir = (
    direction: 'X' | 'Y',
    spanLenM: number,
    widthM: number,
    colParM: number,
    colPerpM: number,
    mUlsAlongSpanKNm: number,
    dMm: number,
    barDia: HkBarDia,
    spacingMm: number
  ): FlexureDirResult => {
    const aM = Math.max(0, (spanLenM - colParM) / 2);
    // Governing side has positive contribution from |M_uls|
    const dqSpan = (6 * Math.abs(mUlsAlongSpanKNm)) / (widthM * spanLenM * spanLenM);
    const pEdge = ulsNetCorners.qAvg + dqSpan;
    const pFace = ulsNetCorners.qAvg + dqSpan * (colParM / spanLenM);
    // Exact integral of trapezoidal pressure on cantilever [c/2, L/2]: M = width * a^2 * (pFace/6 + pEdge/3)
    const momentKNm = widthM * aM * aM * (pFace / 6 + pEdge / 3);
    const momentPerM = momentKNm / widthM;

    const bMm = widthM * 1000;
    const kVal = (momentKNm * 1e6) / (inputs.fcu * bMm * dMm * dMm);
    let zMm: number;
    let asReqTotalMm2: number;
    let overKPrime = false;
    if (kVal <= kPrime) {
      zMm = Math.min(0.95 * dMm, dMm * (0.5 + Math.sqrt(Math.max(0, 0.25 - kVal / 0.9))));
      asReqTotalMm2 = (momentKNm * 1e6) / (0.87 * fy * zMm);
    } else {
      overKPrime = true;
      zMm = dMm * (0.5 + Math.sqrt(Math.max(0, 0.25 - kPrime / 0.9)));
      asReqTotalMm2 = (momentKNm * 1e6) / (0.87 * fy * zMm);
    }

    const asMinTotalMm2 = (minRhoPct / 100) * bMm * inputs.thicknessMm;
    const asGovTotalMm2 = Math.max(asReqTotalMm2, asMinTotalMm2);
    const areaOneBar = (Math.PI * barDia * barDia) / 4;
    const asProvPerMMm2 = (areaOneBar * 1000) / Math.max(50, spacingMm);
    const asProvTotalMm2 = asProvPerMMm2 * widthM;
    const rhoPct = (100 * asProvTotalMm2) / (bMm * dMm);
    const utilRatio = asGovTotalMm2 / Math.max(1, asProvTotalMm2);

    // Cl. 6.7.2.2 reinforcement concentration check: lc > 3c/4 + 9d/4 (here lc = widthM/2 * 2? Note CoP: lc is half-width of base from column centreline? Let's check exact wording: "lc > 3(c + 3d)/4" => total width Ly > 1.5(cy + 3d)!)
    // Verified CoP Concrete 2013 p.97 Cl. 6.7.2.2: lc = half-width from column CL = widthM/2; threshold = (3c/4 + 9d/4) -> full width threshold = 1.5*c + 4.5*d!
    const colPerpMm = colPerpM * 1000;
    const concentrationLimitMm = 1.5 * colPerpMm + 4.5 * dMm;
    const concentrationBandWidthMm = colPerpMm + 3.0 * dMm;
    const concentrationTriggered = bMm > concentrationLimitMm;
    if (concentrationTriggered) {
      warnings.push(
        `方向 ${direction} 觸發 Cl. 6.7.2.2 配筋集中規定：底寬 ${bMm.toFixed(0)} mm > 1.5c+4.5d (${concentrationLimitMm.toFixed(0)} mm)，須將 2/3 主筋集中佈置於柱中心線兩側總寬 ${concentrationBandWidthMm.toFixed(0)} mm 範圍內。`
      );
    }

    // Capacity decisions use raw values; numerical geometry tolerances do not pad resistance.
    let verdict: CheckVerdict = overKPrime || utilRatio > 1.0 ? 'FAIL' : 'PASS';
    if (blockReasons.length > 0) verdict = 'BLOCKED';

    return {
      direction,
      cantileverM: aM,
      stripWidthM: widthM,
      dMm,
      pFaceKPa: pFace,
      pEdgeKPa: pEdge,
      momentKNm,
      momentPerM_KNm: momentPerM,
      kValue: kVal,
      kPrime,
      zMm,
      asReqTotalMm2,
      asMinTotalMm2,
      asGovTotalMm2,
      asProvTotalMm2,
      asProvPerMMm2,
      rhoPct,
      barLabel: `${inputs.steelGrade === '250' ? 'R' : 'T'}${barDia}@${spacingMm}`,
      concentrationTriggered,
      concentrationLimitMm,
      concentrationBandWidthMm,
      utilRatio,
      verdict,
    };
  };

  const flexureX = solveFlexureDir(
    'X',
    lxM,
    lyM,
    cxM,
    cyM,
    inputs.mxUlsKNm,
    dXMm,
    inputs.barDiaX,
    inputs.barSpacingXMm
  );
  const flexureY = solveFlexureDir(
    'Y',
    lyM,
    lxM,
    cyM,
    cxM,
    inputs.myUlsKNm,
    dYMm,
    inputs.barDiaY,
    inputs.barSpacingYMm
  );

  // One-way shear at 1.0d from column face (Cl. 6.7.2.4(a) & Cl. 6.1.3.5 Table 6.3)
  const solveOneWayShearDir = (
    direction: 'X' | 'Y',
    spanLenM: number,
    widthM: number,
    colParM: number,
    mUlsAlongSpanKNm: number,
    dMm: number,
    rhoPct: number
  ): OneWayShearDirResult => {
    const aM = (spanLenM - colParM) / 2;
    const dM = dMm / 1000;
    const overhang = aM - dM;
    const vcMPa = computeTable63VcMPa(rhoPct, dMm, inputs.fcu);

    if (blockReasons.length > 0) {
      return {
        direction,
        dMm,
        overhangBeyond1dM: overhang,
        applicable: overhang > 0,
        shearKN: 0,
        vMPa: 0,
        vcMPa,
        utilRatio: 0,
        verdict: 'BLOCKED',
        note: '輸入／基底脫空已封鎖，不輸出抗剪結論 / Blocked due to uplift or missing inputs.',
      };
    }
    if (overhang <= 1e-6) {
      return {
        direction,
        dMm,
        overhangBeyond1dM: overhang,
        applicable: false,
        shearKN: 0,
        vMPa: 0,
        vcMPa,
        utilRatio: 0,
        verdict: 'NOT_ASSESSED',
        note: `1.0d 臨界截面超出基礎邊緣（懸挑 a=${aM.toFixed(3)} m ≤ d=${dM.toFixed(3)} m），單向剪力不適用。 / 1.0d section outside footing.`,
      };
    }

    const xCritM = colParM / 2 + dM;
    const dqSpan = (6 * Math.abs(mUlsAlongSpanKNm)) / (widthM * spanLenM * spanLenM);
    const pEdge = ulsNetCorners.qAvg + dqSpan;
    const pCrit = ulsNetCorners.qAvg + dqSpan * ((2 * xCritM) / spanLenM);
    const shearKN = widthM * overhang * ((pCrit + pEdge) / 2);
    const vMPa = (shearKN * 1000) / (widthM * 1000 * dMm);
    const utilRatio = vMPa / vcMPa;

    return {
      direction,
      dMm,
      overhangBeyond1dM: overhang,
      applicable: true,
      shearKN,
      vMPa,
      vcMPa,
      utilRatio,
      verdict: utilRatio > 1.0 ? 'FAIL' : 'PASS',
      note: `按 Cl. 6.7.2.4(a) 於柱面外 1.0d (${(dM * 1000).toFixed(0)} mm) 全寬驗算（無抗剪箍筋，深度因子下限 0.67）。`,
    };
  };

  const oneWayShearX = solveOneWayShearDir('X', lxM, lyM, cxM, inputs.mxUlsKNm, dXMm, flexureX.rhoPct);
  const oneWayShearY = solveOneWayShearDir('Y', lyM, lxM, cyM, inputs.myUlsKNm, dYMm, flexureY.rhoPct);

  // Punching Shear (Cl. 6.7.2.4(b) & Cl. 6.1.5.6–6.1.5.7)
  const u0Mm = 2 * (inputs.colCxMm + inputs.colCyMm);
  const vMaxLimitMPa = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0);
  const vMaxMPa = (inputs.nUlsKN * 1000) / (u0Mm * dAvgMm);
  const faceVerdict: CheckVerdict =
    blockReasons.length > 0 ? 'BLOCKED' : vMaxMPa > vMaxLimitMPa ? 'FAIL' : 'PASS';

  const hxM = cxM / 2 + (1.5 * dAvgMm) / 1000;
  const hyM = cyM / 2 + (1.5 * dAvgMm) / 1000;
  const perimeterInsideFooting = hxM < lxM / 2 - 1e-6 && hyM < lyM / 2 - 1e-6;
  const u1Mm = 2 * (inputs.colCxMm + inputs.colCyMm) + 12 * dAvgMm;
  const areaInsideM2 = (cxM + (3 * dAvgMm) / 1000) * (cyM + (3 * dAvgMm) / 1000);
  const rhoAvgPct = Math.sqrt(Math.max(0.01, flexureX.rhoPct) * Math.max(0.01, flexureY.rhoPct));
  const vcPunchMPa = computeTable63VcMPa(rhoAvgPct, dAvgMm, inputs.fcu);
  const vPunchKN = Math.max(0, inputs.nUlsKN - ulsNetCorners.qAvg * areaInsideM2);
  const v1MPa = (vPunchKN * 1000) / (u1Mm * dAvgMm);
  const punchUtil = v1MPa / vcPunchMPa;
  const eccentricityWarning = Math.abs(inputs.mxUlsKNm) > 1e-6 || Math.abs(inputs.myUlsKNm) > 1e-6;

  let punchVerdict: CheckVerdict;
  let punchNote: string;
  if (blockReasons.length > 0) {
    punchVerdict = 'BLOCKED';
    punchNote = '輸入或基底脫空已封鎖，不輸出沖切結論 / Blocked.';
  } else if (!perimeterInsideFooting) {
    punchVerdict = 'NOT_ASSESSED';
    punchNote = `1.5d 沖切臨界周長半寬 (hx=${hxM.toFixed(3)}m, hy=${hyM.toFixed(3)}m) 超出基礎半邊長 (${(lxM / 2).toFixed(3)}m, ${(lyM / 2).toFixed(3)}m)，標記為「不適用 / Not Assessed」（由柱面壓剪與單向剪主控）。`;
    warnings.push(punchNote);
  } else if (faceVerdict === 'FAIL' || punchUtil > 1.0) {
    punchVerdict = 'FAIL';
    punchNote = `沖切剪應力超出無抗剪筋限值（v1=${v1MPa.toFixed(3)} vs vc=${vcPunchMPa.toFixed(3)} MPa，或柱面 vmax=${vMaxMPa.toFixed(2)} > ${vMaxLimitMPa.toFixed(2)} MPa），請增加基礎厚度 h。`;
  } else if (eccentricityWarning) {
    punchVerdict = 'WARN';
    punchNote = `中心淨沖切通過（v1=${v1MPa.toFixed(3)} ≤ vc=${vcPunchMPa.toFixed(3)} MPa），但存在 ULS 彎矩偏心；依規範不直接套用無梁樓板 β 放大係數，請工程師另核對偏心沖切剪應力分佈。`;
    warnings.push(punchNote);
  } else {
    punchVerdict = 'PASS';
    punchNote = `按 Cl. 6.7.2.4(b) 柱面最大剪應力及 1.5d 周長均滿足 v < vc（無須配抗剪筋）。`;
  }

  const blocked = blockReasons.length > 0;

  // Build transparent 3-tier formula provenance steps (Formula -> Values -> Derivation/Source)
  const steps: PadFootingStep[] = [
    {
      id: 'pf.sls.bearing',
      titleZh: 'SLS 地基承壓與核比檢核（非分項）',
      titleEn: 'SLS Geotechnical Bearing & Kern Check (Unfactored)',
      formula: 'q(x,y) = \\frac{N_{\\text{SLS,tot}}}{L_x L_y} \\pm \\frac{6 M_{x,\\text{SLS}}}{L_y L_x^2} \\pm \\frac{6 M_{y,\\text{SLS}}}{L_x L_y^2}, \\quad \\frac{6|e_x|}{L_x} + \\frac{6|e_y|}{L_y} \\le 1.0',
      values: `N_SLS=${inputs.nSlsKN.toFixed(1)} kN, SW+Soil=${addedOverburdenKN.toFixed(2)} kN → N_tot=${nTotalBaseKN.toFixed(2)} kN | q_max(${inputs.soilBearingBasis})=${comparedMaxKPa.toFixed(2)} kPa, q_min(gross)=${grossCorners.qMin.toFixed(2)} kPa, qa=${allowableKPa ? allowableKPa.toFixed(1) : 'MISSING'} kPa`,
      derivation: `積分平衡校核：∫∫q dA 殘差 = ${Math.abs(integralN - nTotalBaseKN).toFixed(6)} kN；∫∫xq dA 殘差 = ${Math.abs(integralMx - inputs.mxSlsKNm).toFixed(6)} kNm。依據：${inputs.soilProvenanceNote || '未提供'}。${slsNoteZh}`,
      verdict: slsVerdict,
      source: {
        ...COP_FOUND_2017_BASE,
        section: 'Section 4 — Shallow Foundations',
        clause: 'Cl. 4.2 (printed p.47 / PDF p.55)',
        pdfPage: 55,
        applicabilityGuard: '僅核對容許承壓；總沉降與差異沉降（Cl. 2.3.1–2.3.2）標記為 NOT ASSESSED。',
      },
    },
    {
      id: 'pf.uls.pressure',
      titleZh: 'ULS 淨基底反力（僅柱分項荷載，與 SLS 嚴格分開）',
      titleEn: 'ULS Net Soil Reaction (Factored Column Actions Only)',
      formula: 'p_{\\text{ULS}}(x,y) = \\frac{N_{\\text{ULS}}}{L_x L_y} \\pm \\frac{6 M_{x,\\text{ULS}}}{L_y L_x^2} \\pm \\frac{6 M_{y,\\text{ULS}}}{L_x L_y^2}',
      values: `N_ULS=${inputs.nUlsKN.toFixed(1)} kN, Mx_ULS=${inputs.mxUlsKNm.toFixed(1)} kNm, My_ULS=${inputs.myUlsKNm.toFixed(1)} kNm → p_avg=${ulsNetCorners.qAvg.toFixed(2)}, p_max=${ulsNetCorners.qMax.toFixed(2)}, p_min=${ulsNetCorners.qMin.toFixed(2)} kPa`,
      derivation: '基礎自重與均布回填土重直接垂直自平衡，不產生底板抗彎與抗剪內力；線性反力假設依 Cl. 6.7.1.1 僅適用於 p_min ≥ 0 全接觸狀態。',
      verdict: ulsUpliftDetected ? 'BLOCKED' : 'PASS',
      source: {
        ...COP_CONC_2013_BASE,
        section: 'Section 6.7 — Foundations',
        clause: 'Cl. 6.7.1.1',
        pdfPage: 111,
        applicabilityGuard: '剛性獨立基礎線性反力假設；嚴禁把負壓強行歸零。',
      },
    },
    {
      id: 'pf.uls.flexure.x',
      titleZh: 'X 向柱面抗彎配筋（無彎矩重分佈）',
      titleEn: 'X-Direction Column-Face Flexure (No Redistribution)',
      formula: 'M_{ux} = L_y a_x^2 \\left(\\frac{p_{\\text{face}}}{6} + \\frac{p_{\\text{edge}}}{3}\\right), \\quad A_{s,\\text{req}} = \\frac{M_{ux}}{0.87 f_y z}',
      values: `a_x=${flexureX.cantileverM.toFixed(3)} m, d_x=${flexureX.dMm.toFixed(1)} mm → M_ux=${flexureX.momentKNm.toFixed(2)} kNm (${flexureX.momentPerM_KNm.toFixed(2)} kNm/m), As,gov=${flexureX.asGovTotalMm2.toFixed(0)} vs As,prov=${flexureX.asProvTotalMm2.toFixed(0)} mm² (${flexureX.barLabel})`,
      derivation: `K=${flexureX.kValue.toFixed(4)} (K'=${flexureX.kPrime.toFixed(3)}), z=${flexureX.zMm.toFixed(1)} mm, Table 9.1 As,min=${flexureX.asMinTotalMm2.toFixed(0)} mm² (${minRhoPct.toFixed(3)}%). Cl. 6.7.2.2 集中配筋：${flexureX.concentrationTriggered ? `觸發（需於 ${flexureX.concentrationBandWidthMm.toFixed(0)} mm 帶內集中 2/3）` : '無須集中，可均布'}。`,
      verdict: flexureX.verdict,
      source: {
        ...COP_CONC_2013_BASE,
        section: 'Section 6.7 — Foundations',
        clause: 'Cl. 6.7.1.2, 6.7.2.1–6.7.2.2 (printed p.97 / PDF p.111)',
        pdfPage: 111,
      },
    },
    {
      id: 'pf.uls.flexure.y',
      titleZh: 'Y 向柱面抗彎配筋（無彎矩重分佈）',
      titleEn: 'Y-Direction Column-Face Flexure (No Redistribution)',
      formula: 'M_{uy} = L_x a_y^2 \\left(\\frac{p_{\\text{face}}}{6} + \\frac{p_{\\text{edge}}}{3}\\right), \\quad A_{s,\\text{req}} = \\frac{M_{uy}}{0.87 f_y z}',
      values: `a_y=${flexureY.cantileverM.toFixed(3)} m, d_y=${flexureY.dMm.toFixed(1)} mm → M_uy=${flexureY.momentKNm.toFixed(2)} kNm (${flexureY.momentPerM_KNm.toFixed(2)} kNm/m), As,gov=${flexureY.asGovTotalMm2.toFixed(0)} vs As,prov=${flexureY.asProvTotalMm2.toFixed(0)} mm² (${flexureY.barLabel})`,
      derivation: `K=${flexureY.kValue.toFixed(4)} (K'=${flexureY.kPrime.toFixed(3)}), z=${flexureY.zMm.toFixed(1)} mm, Table 9.1 As,min=${flexureY.asMinTotalMm2.toFixed(0)} mm². Cl. 6.7.2.2 集中配筋：${flexureY.concentrationTriggered ? `觸發（需於 ${flexureY.concentrationBandWidthMm.toFixed(0)} mm 帶內集中 2/3）` : '無須集中，可均布'}。`,
      verdict: flexureY.verdict,
      source: {
        ...COP_CONC_2013_BASE,
        section: 'Section 6.7 — Foundations',
        clause: 'Cl. 6.7.1.2, 6.7.2.1–6.7.2.2 (printed p.97 / PDF p.111)',
        pdfPage: 111,
      },
    },
    {
      id: 'pf.uls.oneway',
      titleZh: '柱面外 1.0d 雙向全寬單向抗剪檢核',
      titleEn: 'One-Way Beam Shear at 1.0d from Column Face (X & Y)',
      formula: 'v_{1w} = \\frac{V_{1w}}{b \\, d} \\le v_c \\text{ (Table 6.3, } (400/d)^{0.25} \\ge 0.67 \\text{)}',
      values: `X向: V=${oneWayShearX.shearKN.toFixed(2)} kN, v=${oneWayShearX.vMPa.toFixed(3)} / vc=${oneWayShearX.vcMPa.toFixed(3)} MPa (${oneWayShearX.verdict}) | Y向: V=${oneWayShearY.shearKN.toFixed(2)} kN, v=${oneWayShearY.vMPa.toFixed(3)} / vc=${oneWayShearY.vcMPa.toFixed(3)} MPa (${oneWayShearY.verdict})`,
      derivation: `X向懸挑餘長 a_x−d_x=${oneWayShearX.overhangBeyond1dM.toFixed(3)} m；Y向懸挑餘長 a_y−d_y=${oneWayShearY.overhangBeyond1dM.toFixed(3)} m。Table 6.3 混凝土強度上限 80 N/mm²（註 3）。`,
      verdict:
        oneWayShearX.verdict === 'BLOCKED' || oneWayShearY.verdict === 'BLOCKED'
          ? 'BLOCKED'
          : oneWayShearX.verdict === 'FAIL' || oneWayShearY.verdict === 'FAIL'
          ? 'FAIL'
          : oneWayShearX.verdict === 'NOT_ASSESSED' && oneWayShearY.verdict === 'NOT_ASSESSED'
          ? 'NOT_ASSESSED'
          : 'PASS',
      source: {
        ...COP_CONC_2013_BASE,
        section: 'Section 6.7 — Foundations',
        clause: 'Cl. 6.7.2.3–6.7.2.4(a) & Cl. 6.1.3.5',
        pdfPage: 111,
      },
    },
    {
      id: 'pf.uls.punching',
      titleZh: '柱面最大剪應力及 1.5d 沖切抗剪檢核',
      titleEn: 'Column-Face Max Shear & 1.5d Punching Shear Check',
      formula: 'v_{\\max} = \\frac{N_{\\text{ULS}}}{u_0 d_{\\text{avg}}} \\le \\min(0.8\\sqrt{f_{cu}}, 7.0), \\quad v_1 = \\frac{N_{\\text{ULS}} - p_{\\text{avg}} A_{\\text{in}}}{u_1 d_{\\text{avg}}} \\le v_c',
      values: `u0=${u0Mm.toFixed(0)} mm, vmax=${vMaxMPa.toFixed(3)} / ${vMaxLimitMPa.toFixed(2)} MPa | u1=${u1Mm.toFixed(0)} mm, V_punch=${vPunchKN.toFixed(2)} kN, v1=${v1MPa.toFixed(3)} / vc=${vcPunchMPa.toFixed(3)} MPa (${punchVerdict})`,
      derivation: `${punchNote} d_avg=${dAvgMm.toFixed(1)} mm, ρ_avg=√(ρx·ρy)=${rhoAvgPct.toFixed(3)}%, A_in=${areaInsideM2.toFixed(3)} m²。`,
      verdict: punchVerdict,
      source: {
        ...COP_CONC_2013_BASE,
        section: 'Section 6.7 — Foundations',
        clause: 'Cl. 6.7.2.4(b), Cl. 6.1.5.6–6.1.5.7',
        pdfPage: 111,
        applicabilityGuard: '若 1.5d 周長越界則標記 NOT ASSESSED；不將無梁樓板 β 係數直接照抄至獨立基礎。',
      },
    },
  ];

  // Stable summary IDs are retained; each code formula now has its own source.
  // Raw precision is intentional: display rounding never drives a verdict.
  steps.push({
    id: 'pf.sls.settlement', titleZh: '非岩上獨立基腳沉降接口（未評估）',
    titleEn: 'Pad Footing Settlement Interface (Not Assessed)',
    formula: String.raw`\text{Settlement: NOT ASSESSED}`,
    values: '真實 GI、總沉降及差異沉降計算未提供。',
    derivation: 'Foundations Cl.4.4.1（印刷49／PDF57）沉降句限 not founded on rock；本程式沒有判定岩／土或完成沉降計算。',
    verdict: 'NOT_ASSESSED', source: { ...COP_FOUND_2017_BASE, section: 'Section 4 — Shallow Foundations',
      clause: 'Cl. 4.3 / Cl. 4.4.1', pdfPage: 57,
      applicabilityGuard: '4.4.1 settlement requirement: pad footings not founded on rock; GI required.' },
  });
  for (const f of [flexureX, flexureY]) {
    const axis = f.direction.toLowerCase();
    steps.push({
      id: `pf.uls.minimum_steel.${axis}`, titleZh: `${f.direction}向最低拉筋（Table 9.1）`,
      titleEn: `${f.direction} Minimum Tension Steel (Table 9.1)`,
      formula: String.raw`\alpha_{min}=\max(40 f_{cu}^{2/3}/f_y,1),\quad A_{s,min}=\rho_{min}bh/100`,
      values: `fcu=${inputs.fcu} MPa, fy=${fy} MPa, h=${inputs.thicknessMm} mm, b=${f.stripWidthM*1000} mm, rho_min=${minRhoPct}%, As,min=${f.asMinTotalMm2} mm²`,
      derivation: '原式：Table9.1 Note2（印刷136／PDF150）。h為總厚度，不用有效高度d；筋徑／間距為輸入，錨固與集中配置仍待詳圖覆核。',
      verdict: blocked ? 'BLOCKED' : f.asProvTotalMm2 < f.asMinTotalMm2 ? 'FAIL' : 'PASS',
      source: { ...COP_CONC_2013_BASE, section: 'Section 9 — Detailing', clause: 'Cl. 9.2.1.1 / Table 9.1 Note 2',
        tableOrFigure: 'Table 9.1', pdfPage: 150, applicabilityGuard: 'Rectangular flexural section; selected reinforcement grade; ductility minima separately.' },
    }, {
      id: `pf.uls.flexure.steel.${axis}`, titleZh: `${f.direction}向簡化抗彎原式（不含最低筋）`,
      titleEn: `${f.direction} Flexural Steel Equation (Before Minimum Steel)`,
      formula: String.raw`K=M/(f_{cu}bd^2),\quad z\le0.95d,\quad A_s=M/(0.87f_yz)`,
      values: `M=${f.momentKNm} kN·m, d=${f.dMm} mm, K=${f.kValue}, K'=${f.kPrime}, z=${f.zMm} mm, As,req=${f.asReqTotalMm2} mm², util=${f.utilRatio}`,
      derivation: '柱面荷載積分是幾何力學推導（摘要行）；此行來源僅抗彎原式（印刷47／PDF61）。超過K′即FAIL，沒有實配雙筋設計。',
      verdict: f.verdict, source: { ...COP_CONC_2013_BASE, section: 'Section 6 — ULS',
        clause: 'Cl. 6.1.2.4(c)', equationNo: 'Eq. 6.7–6.12', pdfPage: 61,
        applicabilityGuard: 'Singly reinforced branch K <= Kprime; grade-specific Kprime, z <= 0.95d; no redistribution.' },
    });
  }
  const shearValues = [
    { id: 'x', d: dXMm, rho: flexureX.rhoPct, vc: oneWayShearX.vcMPa },
    { id: 'y', d: dYMm, rho: flexureY.rhoPct, vc: oneWayShearY.vcMPa },
    { id: 'punching', d: dAvgMm, rho: rhoAvgPct, vc: vcPunchMPa },
  ];
  for (const s of shearValues) steps.push({
    id: `pf.uls.vc.${s.id}`, titleZh: `${s.id} 無箍筋混凝土抗剪（Table 6.3）`,
    titleEn: `${s.id} Concrete Shear Without Links (Table 6.3)`,
    formula: String.raw`v_c=(0.79/1.25)\rho_{eff}^{1/3}\max[(400/d)^{1/4},0.67](\min(f_{cu},80)/25)^{1/3}`,
    values: `rho_input=${s.rho}%, rho_eff=${Math.min(3, Math.max(.15,s.rho))}%, d=${s.d} mm, depth_raw=${Math.pow(400/s.d,.25)}, fcu=${inputs.fcu} MPa, vc=${s.vc} MPa`,
    derivation: 'Table6.3 Notes2–3（印刷49／PDF63）；無箍筋floor0.67、強度cap80。rho低於0.15採表首行是既有數值模型；雙向rho幾何平均是模型，非BD新原式。有效受拉筋延伸／錨固未由程式驗證。',
    verdict: blocked ? 'BLOCKED' : 'NOT_ASSESSED',
    source: { ...COP_CONC_2013_BASE, section: 'Section 6 — ULS', clause: 'Cl. 6.1.2.5 / Table 6.3 Notes 2–3',
      tableOrFigure: 'Table 6.3', pdfPage: 63, applicabilityGuard: 'No links; eligible tension steel continuing >= d beyond section or verified support anchorage required.' },
  });
  steps.push({
    id: 'pf.uls.punching.face', titleZh: '柱面剪應力（Eq.6.42，u0）', titleEn: 'Column-Face Shear Stress (Eq.6.42, u0)',
    formula: String.raw`v_{max}=1000N_{ULS}/(u_0d_{avg})\le\min(0.8\sqrt{f_{cu}},7)`,
    values: `N=${inputs.nUlsKN} kN, u0=${u0Mm} mm, d_avg=${dAvgMm} mm, v_face=${vMaxMPa} MPa, limit=${vMaxLimitMPa} MPa`,
    derivation: 'Eq6.42／Cl.6.1.5.7(b)（印刷73／PDF87）。不得超過上限：等號允許，原值比較，無容量padding。',
    verdict: faceVerdict, source: { ...COP_CONC_2013_BASE, section: 'Section 6 — ULS Punching', clause: 'Cl. 6.1.5.7(b)',
      equationNo: 'Eq. 6.42', pdfPage: 87, applicabilityGuard: 'Loaded-area perimeter u0; centered nominal stress, eccentric transfer separately verified.' },
  }, {
    id: 'pf.uls.punching.outer', titleZh: '外周剪應力（Eq.6.43，u1）', titleEn: 'Outer-Perimeter Shear Stress (Eq.6.43, u1)',
    formula: String.raw`V_{p}=\max(0,N_{ULS}-p_{avg}A_{in}),\quad v_1=1000V_p/(u_1d_{avg})`,
    values: `p_avg=${ulsNetCorners.qAvg} kPa, A_in=${areaInsideM2} m², Vp=${vPunchKN} kN, u1=${u1Mm} mm, d_avg=${dAvgMm} mm, v1=${v1MPa} MPa, vc=${vcPunchMPa} MPa, ratio=${punchUtil}`,
    derivation: '反力相減是Cl.6.7.2.3下的自由體力學；應力式為Eq6.43（印刷73／PDF87）。既有等號採Cl.6.1.5.7(f) does not exceed；Cl.6.7.2.4(b)另寫v<vc，等號適用解釋待具名覆核，未作工程放行。',
    verdict: punchVerdict, source: { ...COP_CONC_2013_BASE, section: 'Section 6 — ULS Punching', clause: 'Cl. 6.1.5.7(c)',
      equationNo: 'Eq. 6.43', pdfPage: 87, applicabilityGuard: 'Complete 1.5d perimeter inside footing; coexistent net actions; equality interpretation pending named checker.' },
  }, {
    id: 'pf.uls.punching.perimeter', titleZh: '1.5d周長幾何及越界guard', titleEn: '1.5d Perimeter Geometry and Edge Guard',
    formula: String.raw`u_1=2(c_x+c_y)+12d_{avg},\quad h_x=c_x/2+1.5d_{avg},\quad h_y=c_y/2+1.5d_{avg}`,
    values: `cx=${inputs.colCxMm} mm, cy=${inputs.colCyMm} mm, d_avg=${dAvgMm} mm, u1=${u1Mm} mm, hx=${hxM} m, hy=${hyM} m, inside=${perimeterInsideFooting}`,
    derivation: 'Cl.6.1.5.7(f)（印刷74／PDF88）要求首圈距柱面1.5d。矩形周長為幾何推導；邊緣1e-6 m安全間隔為數值模型，與容量比較無關。',
    verdict: blocked ? 'BLOCKED' : perimeterInsideFooting ? 'PASS' : 'NOT_ASSESSED',
    source: { ...COP_CONC_2013_BASE, section: 'Section 6 — ULS Punching', clause: 'Cl. 6.1.5.7(f)', pdfPage: 88,
      applicabilityGuard: 'Single centered rectangular loaded area; free-edge/overlap models not supported by this footing perimeter.' },
  });

  // Phase 3: BD CoP Foundations 2017 Cl. 2.5.4 & Cl. 4.3 Overturning & Sliding Stability Checks
  const hxSlsKN = inputs.hxSlsKN ?? 0;
  const hySlsKN = inputs.hySlsKN ?? 0;
  const stabilityActive =
    inputs.enableStabilityChecks === true || Math.abs(hxSlsKN) > 1e-9 || Math.abs(hySlsKN) > 1e-9;
  const frictionCoeff = inputs.baseFrictionCoeff ?? 0.45;
  const fosOtReq = inputs.overturningFosRequired ?? 2.0;
  const fosSlideReq = inputs.slidingFosRequired ?? 1.5;
  let stability: PadStabilityResult | undefined;
  let slidingOverturningVerdict: CheckVerdict = 'NOT_ASSESSED';

  if (stabilityActive && nTotalBaseKN > 0) {
    const hBaseM = inputs.thicknessMm / 1000;
    const mStabX = nTotalBaseKN * (lxM / 2);
    const mOtX = Math.abs(inputs.mxSlsKNm) + Math.abs(hxSlsKN) * hBaseM;
    const fosOtX = mOtX > 1e-9 ? mStabX / mOtX : Infinity;

    const mStabY = nTotalBaseKN * (lyM / 2);
    const mOtY = Math.abs(inputs.mySlsKNm) + Math.abs(hySlsKN) * hBaseM;
    const fosOtY = mOtY > 1e-9 ? mStabY / mOtY : Infinity;

    const fosOtMin = Math.min(fosOtX, fosOtY);
    const overturningVerdict: CheckVerdict = fosOtMin < fosOtReq ? 'FAIL' : fosOtMin < fosOtReq * 1.15 ? 'WARN' : 'PASS';

    const hRes = Math.hypot(hxSlsKN, hySlsKN);
    const slidingRes = frictionCoeff * nTotalBaseKN;
    const fosSlide = hRes > 1e-9 ? slidingRes / hRes : Infinity;
    const slidingVerdict: CheckVerdict = fosSlide < fosSlideReq ? 'FAIL' : fosSlide < fosSlideReq * 1.15 ? 'WARN' : 'PASS';

    slidingOverturningVerdict =
      overturningVerdict === 'FAIL' || slidingVerdict === 'FAIL'
        ? 'FAIL'
        : overturningVerdict === 'WARN' || slidingVerdict === 'WARN'
        ? 'WARN'
        : 'PASS';

    stability = {
      assessed: true,
      hxSlsKN,
      hySlsKN,
      hResultantKN: hRes,
      frictionCoeff,
      mStabX_KNm: mStabX,
      mOtX_KNm: mOtX,
      fosOverturningX: fosOtX,
      mStabY_KNm: mStabY,
      mOtY_KNm: mOtY,
      fosOverturningY: fosOtY,
      fosOverturningMin: fosOtMin,
      fosOverturningReq: fosOtReq,
      overturningVerdict,
      slidingResistanceKN: slidingRes,
      fosSliding: fosSlide,
      fosSlidingReq: fosSlideReq,
      slidingVerdict,
      verdict: slidingOverturningVerdict,
    };

    steps.push({
      id: 'pf.sls.stability',
      titleZh: '抗傾覆與抗滑移整體穩定安全係數檢核',
      titleEn: 'Overall Overturning & Sliding Stability FOS Checks',
      formula: '\\text{FOS}_{\\text{ot}} = \\frac{N_{\\text{tot}} (L/2)}{|M_{\\text{SLS}}| + |H_{\\text{SLS}}| h} \\ge 2.0, \\quad \\text{FOS}_{\\text{slide}} = \\frac{\\mu N_{\\text{tot}}}{\\sqrt{H_x^2 + H_y^2}} \\ge 1.5',
      values: `FOS_ot,min = ${Number.isFinite(fosOtMin) ? fosOtMin.toFixed(2) : '∞'} (≥${fosOtReq.toFixed(1)}) · FOS_slide = ${Number.isFinite(fosSlide) ? fosSlide.toFixed(2) : '∞'} (≥${fosSlideReq.toFixed(1)}) (${slidingOverturningVerdict})`,
      derivation: `M_stab,x=${mStabX.toFixed(1)} / M_ot,x=${mOtX.toFixed(1)} kNm；水平剪力合力 H=${hRes.toFixed(1)} kN，基底摩擦阻力 μN=${slidingRes.toFixed(1)} kN（μ=${frictionCoeff.toFixed(2)}，保守忽略被動土壓力）。`,
      verdict: slidingOverturningVerdict,
      source: {
        ...COP_FOUND_2017_BASE,
        section: 'Section 2.5 & 4.3 — Stability of Foundations',
        clause: 'Cl. 2.5.4 & Cl. 4.3',
        pdfPage: 22,
        applicabilityGuard: '香港屋宇署基礎作業守則規定整體抗傾覆 FOS >= 2.0、抗滑移 FOS >= 1.5（未計不可靠被動土壓）。',
      },
    });
  }

  return {
    blocked,
    blockReasons,
    sls: {
      areaM2,
      footingSelfWeightKPa,
      backfillKPa,
      footingSelfWeightKN,
      backfillKN,
      nTotalBaseKN,
      exM,
      eyM,
      kernRatio,
      grossCorners,
      netCorners,
      comparedMaxKPa,
      allowableKPa,
      utilization: slsUtil,
      integralEquilibriumResidualKN: Math.abs(integralN - nTotalBaseKN),
      integralMomentXResidualKNm: Math.abs(integralMx - inputs.mxSlsKNm),
      integralMomentYResidualKNm: Math.abs(integralMy - inputs.mySlsKNm),
      upliftDetected: slsUpliftDetected,
      atMiddleThirdBoundary,
      crackedRedistribution,
      verdict: slsVerdict,
      noteZh: slsNoteZh,
      noteEn: slsNoteEn,
    },
    stability,
    uls: {
      netCorners: ulsNetCorners,
      upliftDetected: ulsUpliftDetected,
      exUlsM,
      eyUlsM,
      kernRatioUls,
      flexureX,
      flexureY,
      oneWayShearX,
      oneWayShearY,
      punching: {
        dAvgMm,
        u0Mm,
        vMaxMPa,
        vMaxLimitMPa,
        faceVerdict,
        perimeterInsideFooting,
        hxM,
        hyM,
        u1Mm,
        areaInsideM2,
        vPunchKN,
        v1MPa,
        vcMPa: vcPunchMPa,
        rhoAvgPct,
        utilRatio: punchUtil,
        eccentricityWarning,
        verdict: punchVerdict,
        note: punchNote,
      },
    },
    verdicts: {
      slsBearing: slsVerdict,
      ulsFlexureX: flexureX.verdict,
      ulsFlexureY: flexureY.verdict,
      ulsOneWayShearX: oneWayShearX.verdict,
      ulsOneWayShearY: oneWayShearY.verdict,
      ulsPunching: punchVerdict,
      settlement: 'NOT_ASSESSED',
      slidingOverturning: slidingOverturningVerdict,
    },
    warnings,
    steps,
  };
}

export const DEFAULT_PAD_FOOTING_INPUTS: PadFootingInputs = {
  lxM: 2.4,
  lyM: 2.4,
  thicknessMm: 550,
  colCxMm: 450,
  colCyMm: 450,
  coverMm: 50,
  backfillDepthM: 0.4,
  soilUnitWeightKNm3: 18.0,
  includeOverburdenInSls: true,
  fcu: 35,
  steelGrade: '500B',
  barDiaX: 16,
  barSpacingXMm: 150,
  barDiaY: 16,
  barSpacingYMm: 150,
  layerOrder: 'x-bottom',
  soilBearingKPa: 250,
  soilBearingBasis: 'gross',
  soilProvenanceNote: 'BD CoP Foundations 2017 Table 2.1 Category 3(b) Dense CDG (GI Verified)',
  nSlsKN: 900,
  mxSlsKNm: 0,
  mySlsKNm: 0,
  nUlsKN: 1320,
  mxUlsKNm: 0,
  myUlsKNm: 0,
};
