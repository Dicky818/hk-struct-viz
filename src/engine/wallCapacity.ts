import type { WallInputs, WallResult, WallStation } from './wallSolver';
import { analyzeWall } from './wallSolver';
import type { WallBars } from './wallDetailing';
import { analyzeWallBars } from './wallDetailing';
import type { ConcreteGrade, CopSourceRef, HkBarDia, SteelGrade, TraceableStep } from '../types/structural';

export interface WallLoadCase {
  id: string;
  label: string;
  enabled: boolean;
  topHkN: number;
  udlKNm: number;
  topNkN: number;
  gammaG: number;
  includeSelfWeight: boolean;
  isGravityOnly?: boolean;
}

export interface WallDesignOptions {
  fcu: ConcreteGrade;
  steelGrade: SteelGrade;
  coverMm: number;
  braced: boolean;
  effectiveHeightBeta: number; // Cl. 6.2.1.1(e) Tables 6.11–6.12 (0.75–2.2)
  horizontalDiaMm: HkBarDia;
  horizontalSpacingMm: number;
  loadCases?: WallLoadCase[];
}

export const DEFAULT_WALL_DESIGN_OPTIONS: WallDesignOptions = {
  fcu: 40,
  steelGrade: '500B',
  coverMm: 35,
  braced: true,
  effectiveHeightBeta: 0.85,
  horizontalDiaMm: 10,
  horizontalSpacingMm: 200,
};

export function createDefaultWallLoadCases(base: WallInputs): WallLoadCase[] {
  return [
    {
      id: 'LC-1',
      label: 'LC-1 主工況 (1.4Gk + 1.4Wk / User)',
      enabled: true,
      topHkN: base.topHkN,
      udlKNm: base.udlKNm,
      topNkN: base.topNkN,
      gammaG: base.gammaG,
      includeSelfWeight: base.includeSelfWeight,
    },
    {
      id: 'LC-2',
      label: 'LC-2 重力控制 (1.4Gk + 1.6Qk)',
      enabled: true,
      topHkN: 0,
      udlKNm: 0,
      topNkN: Math.max(0, base.topNkN * 1.25),
      gammaG: 1.4,
      includeSelfWeight: base.includeSelfWeight,
      isGravityOnly: true,
    },
    {
      id: 'LC-3',
      label: 'LC-3 抗傾覆最小軸壓 (1.0Gk + 1.4Wk)',
      enabled: true,
      topHkN: base.topHkN,
      udlKNm: base.udlKNm,
      topNkN: Math.max(0, base.topNkN * 0.7),
      gammaG: 1.0,
      includeSelfWeight: base.includeSelfWeight,
    },
  ];
}

export type WallCheckStatus = 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED';

export interface WallCaseEvaluation {
  caseId: string;
  label: string;
  wallResult: WallResult;
  base: WallStation;
  maxAbsMomentKNm: number;
  coexistentNAtMaxM_kN: number;
  maxAbsShearKN: number;
  maxAxialKN: number;
  inPlaneMomentCapacityKNm: number;
  flexureUtilization: number;
  flexureStatus: WallCheckStatus;
  shearStressMPa: number;
  vcMPa: number;
  vMaxMPa: number;
  vCapWithLinksMPa: number;
  shearUtilization: number;
  shearStatus: WallCheckStatus;
  axialStockyCapKNPerM: number;
  axialDemandKNPerM: number;
  oopAdditionalMomentKNmPerM: number;
  oopTotalMomentKNmPerM: number;
  oopMomentCapacityKNmPerM: number;
  oopUtilization: number;
  oopStatus: WallCheckStatus;
  overallStatus: WallCheckStatus;
}

export interface WallCapacityResult {
  valid: boolean;
  blocked: boolean;
  blockReasons: string[];
  noEnabledCases: boolean;
  // Slenderness (Cl. 1.4.4, Cl. 6.2.2.2(b)/(g), Table 6.15)
  leMm: number;
  slendernessRatio: number;
  slendernessLimit: number;
  stockyThreshold: number;
  isSlender: boolean;
  slendernessStatus: WallCheckStatus;
  // Horizontal reinforcement (Cl. 9.6.3)
  ashProvMm2PerM: number;
  ashMinMm2PerM: number;
  ashMaxSpacingMm: number;
  horizontalSteelStatus: WallCheckStatus;
  // Ductility axial ratio (Cl. 9.9.3.1 Eq. 9.8)
  ncrGravityRatio: number;
  ncrStatus: WallCheckStatus;
  boundaryElementRequired: boolean;
  // Multi-case evaluations & governing selections
  cases: WallCaseEvaluation[];
  governingFlexureCase: WallCaseEvaluation | null;
  governingShearCase: WallCaseEvaluation | null;
  governingOopCase: WallCaseEvaluation | null;
  governingCase: WallCaseEvaluation | null;
  overallStatus: WallCheckStatus;
  steps: TraceableStep[];
}

const copRef = (
  section: string,
  clause: string,
  printedPage: number,
  applicabilityGuard: string,
  equationNo?: string,
  tableOrFigure?: string
): CopSourceRef => ({
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: '2022/2023/2024 amendments reviewed',
  section,
  clause,
  equationNo,
  tableOrFigure,
  pdfPage: printedPage + 14,
  applicabilityGuard,
});

function fyFromGrade(grade: SteelGrade): number {
  return grade === '250' ? 250 : 500;
}

function stressBlockAlphaS(fcu: number): number {
  if (fcu <= 45) return 0.9;
  if (fcu <= 70) return 0.8;
  return 0.72;
}

function epsCuFromFcu(fcu: number): number {
  if (fcu <= 60) return 0.0035;
  // HKCP-2020 Cl. 6.1.2.4(a) Eq. for high-strength concrete > C60
  return Math.max(0.0026, 0.0035 - 0.00006 * Math.sqrt(Math.max(0, fcu - 60)));
}

/**
 * Exact strain-compatibility in-plane moment resistance M_u(N) for a rectangular RC wall section
 * (width t, depth L) with uniform two-face vertical reinforcement along L, per HKCP-2020 Cl. 6.2.2.2(f)(iii)-(iv) & Fig. 6.1.
 * Uses 24 discrete concrete & rebar strips and bisection on neutral axis depth x so axial equilibrium N_int(x) = N_ed.
 */
export function computeWallInPlaneMomentCapacity(
  lengthMm: number,
  thicknessMm: number,
  fcu: number,
  fy: number,
  asVertTotalMm2PerM: number,
  nDesignKN: number
): number {
  const nSlices = 24;
  const dx = lengthMm / nSlices;
  const alphaS = stressBlockAlphaS(fcu);
  const epsCu = epsCuFromFcu(fcu);
  const Es = 200000; // MPa
  const fyd = 0.87 * fy;
  const asPerSlice = (asVertTotalMm2PerM / 1000) * dx; // mm^2 (both faces combined in slice)
  const nTargetN = nDesignKN * 1000;

  // Pure compression & pure tension bounds
  const nMaxN = 0.45 * fcu * thicknessMm * lengthMm + fyd * (asVertTotalMm2PerM * (lengthMm / 1000));
  const nMinN = -fyd * (asVertTotalMm2PerM * (lengthMm / 1000));
  if (nTargetN > nMaxN || nTargetN < nMinN) return 0;

  const evalSection = (x: number): { nN: number; mNmm: number } => {
    const sDepth = alphaS * x;
    let nN = 0;
    let mNmm = 0;
    const halfL = lengthMm / 2;
    for (let k = 0; k < nSlices; k++) {
      const y0 = k * dx;
      const y1 = (k + 1) * dx;
      const yMid = 0.5 * (y0 + y1);
      // Concrete rectangular stress block overlap [y0, y1] ∩ [0, sDepth]
      const overlap = Math.max(0, Math.min(y1, sDepth) - y0);
      if (overlap > 0) {
        const yConc = y0 + overlap / 2;
        const fcN = 0.45 * fcu * thicknessMm * overlap;
        nN += fcN;
        mNmm += fcN * (halfL - yConc);
      }
      // Rebar strain at yMid (compression positive)
      const eps = x > 1e-6 ? epsCu * (1 - yMid / x) : -epsCu;
      const sigma = Math.max(-fyd, Math.min(fyd, eps * Es));
      const fsN = sigma * asPerSlice;
      nN += fsN;
      mNmm += fsN * (halfL - yMid);
    }
    return { nN, mNmm };
  };

  // Bisection on x in [1e-3, 4 * lengthMm]
  let lo = 1e-3;
  let hi = 4 * lengthMm;
  for (let iter = 0; iter < 48; iter++) {
    const mid = 0.5 * (lo + hi);
    const { nN } = evalSection(mid);
    if (nN < nTargetN) lo = mid;
    else hi = mid;
  }
  const { mNmm } = evalSection(0.5 * (lo + hi));
  return Math.max(0, mNmm / 1e6); // kNm
}

/**
 * Exact out-of-plane strip moment capacity m_u,oop(n) per metre wall length (t × 1000 mm strip, two faces at cover + d_v/2).
 */
export function computeWallOopMomentCapacityPerM(
  thicknessMm: number,
  coverMm: number,
  barDiaMm: number,
  fcu: number,
  fy: number,
  asVertTotalMm2PerM: number,
  nDesignKNPerM: number
): number {
  const b = 1000;
  const dPrime = coverMm + barDiaMm / 2;
  const d = thicknessMm - dPrime;
  if (d <= dPrime) return 0;
  const asFace = asVertTotalMm2PerM / 2;
  const alphaS = stressBlockAlphaS(fcu);
  const epsCu = epsCuFromFcu(fcu);
  const Es = 200000;
  const fyd = 0.87 * fy;
  const nTargetN = nDesignKNPerM * 1000;
  const nMaxN = 0.45 * fcu * b * thicknessMm + fyd * asVertTotalMm2PerM;
  const nMinN = -fyd * asVertTotalMm2PerM;
  if (nTargetN > nMaxN || nTargetN < nMinN) return 0;

  const evalStrip = (x: number): { nN: number; mNmm: number } => {
    const sDepth = Math.min(thicknessMm, Math.max(0, alphaS * x));
    const fcN = 0.45 * fcu * b * sDepth;
    const halfT = thicknessMm / 2;
    const mConc = fcN * (halfT - sDepth / 2);
    const eps1 = x > 1e-6 ? epsCu * (1 - dPrime / x) : -epsCu;
    const eps2 = x > 1e-6 ? epsCu * (1 - d / x) : -epsCu;
    const fs1 = Math.max(-fyd, Math.min(fyd, eps1 * Es)) * asFace;
    const fs2 = Math.max(-fyd, Math.min(fyd, eps2 * Es)) * asFace;
    return {
      nN: fcN + fs1 + fs2,
      mNmm: mConc + fs1 * (halfT - dPrime) + fs2 * (halfT - d),
    };
  };

  let lo = 1e-3;
  let hi = 4 * thicknessMm;
  for (let iter = 0; iter < 48; iter++) {
    const mid = 0.5 * (lo + hi);
    if (evalStrip(mid).nN < nTargetN) lo = mid;
    else hi = mid;
  }
  return Math.max(0, evalStrip(0.5 * (lo + hi)).mNmm / 1e6); // kNm/m
}

/**
 * HKCP-2020 Table 6.3 concrete shear stress v_c (MPa) with fcu cap at 80 MPa.
 */
function calcTable63Vc(rhoPct: number, dMm: number, fcu: number, hasMinShearSteel: boolean): number {
  const rhoEff = Math.min(3.0, Math.max(0.15, rhoPct));
  const depthFloor = hasMinShearSteel ? 1.0 : 0.67; // Table 6.3 Note 2: 1.0 only with >= min shear steel
  const depthFactor = Math.max(depthFloor, Math.pow(400 / Math.max(1, dMm), 0.25));
  const fcuFactor = Math.pow(Math.min(Math.max(25, fcu), 80) / 25, 1 / 3);
  return (0.79 / 1.25) * Math.pow(rhoEff, 1 / 3) * depthFactor * fcuFactor;
}

function statusFromUtil(util: number): WallCheckStatus {
  if (!Number.isFinite(util) || util > 1.0) return 'FAIL';
  if (util > 0.85) return 'WARN';
  return 'PASS';
}

export function analyzeWallDesign(
  wall: WallInputs,
  bars: WallBars,
  options: WallDesignOptions = DEFAULT_WALL_DESIGN_OPTIONS
): WallCapacityResult {
  const blockReasons: string[] = [];
  const baseWall = analyzeWall(wall);
  const barsRes = analyzeWallBars(wall, bars);

  if (!baseWall.valid) {
    blockReasons.push(...baseWall.errors);
  }
  if (!barsRes.available || barsRes.providedMm2PerM === null || barsRes.rhoPct === null) {
    blockReasons.push(...barsRes.errors);
  }
  if (!Number.isFinite(options.effectiveHeightBeta) || options.effectiveHeightBeta <= 0 || options.effectiveHeightBeta > 3.0) {
    blockReasons.push('有效高度係數 β 須介乎 (0, 3.0]。 / Effective height factor beta must be in (0, 3.0].');
  }
  if (!Number.isFinite(options.horizontalSpacingMm) || options.horizontalSpacingMm <= options.horizontalDiaMm) {
    blockReasons.push('水平筋間距須大於直徑。 / Horizontal bar spacing must exceed bar diameter.');
  }

  const casesInput = options.loadCases && options.loadCases.length > 0
    ? options.loadCases
    : createDefaultWallLoadCases(wall);
  const enabledCases = casesInput.filter((c) => c.enabled);
  const noEnabledCases = enabledCases.length === 0;
  if (noEnabledCases) {
    blockReasons.push('所有荷載工況已停用，禁止輸出合格判定。 / All wall load cases are disabled; PASS is blocked.');
  }

  const fy = fyFromGrade(options.steelGrade);
  const tMm = wall.thicknessMm;
  const lMm = wall.lengthM * 1000;
  const hMm = wall.heightM * 1000;
  const leMm = options.effectiveHeightBeta * hMm;
  const slendernessRatio = tMm > 0 ? leMm / tMm : NaN;
  const rhoVertPct = barsRes.rhoPct ?? 0;
  const stockyThreshold = options.braced ? 15 : 10;
  const isSlender = slendernessRatio > stockyThreshold;
  // HKCP-2020 Table 6.15 (printed p.88 / PDF p.102)
  const slendernessLimit = options.braced ? (rhoVertPct >= 1.0 ? 45 : 40) : 30;
  const slendernessStatus: WallCheckStatus =
    !Number.isFinite(slendernessRatio) || slendernessRatio > slendernessLimit ? 'FAIL' : isSlender ? 'WARN' : 'PASS';

  // Horizontal steel Cl. 9.6.3 (printed p.144 / PDF p.158): min 0.25% for fy=500, 0.30% for fy=250; s <= min(3t, 400)
  const ashProvMm2PerM = 2 * (Math.PI * options.horizontalDiaMm ** 2 / 4) * (1000 / options.horizontalSpacingMm);
  const ashMinPct = fy >= 460 ? 0.0025 : 0.003;
  const ashMinMm2PerM = ashMinPct * 1000 * tMm;
  const ashMaxSpacingMm = Math.min(3 * tMm, 400);
  const horizontalSteelStatus: WallCheckStatus =
    ashProvMm2PerM >= ashMinMm2PerM && options.horizontalSpacingMm <= ashMaxSpacingMm ? 'PASS' : 'FAIL';

  if (blockReasons.length > 0) {
    return {
      valid: false,
      blocked: true,
      blockReasons,
      noEnabledCases,
      leMm,
      slendernessRatio,
      slendernessLimit,
      stockyThreshold,
      isSlender,
      slendernessStatus: 'BLOCKED',
      ashProvMm2PerM,
      ashMinMm2PerM,
      ashMaxSpacingMm,
      horizontalSteelStatus: 'BLOCKED',
      ncrGravityRatio: NaN,
      ncrStatus: 'BLOCKED',
      boundaryElementRequired: false,
      cases: [],
      governingFlexureCase: null,
      governingShearCase: null,
      governingOopCase: null,
      governingCase: null,
      overallStatus: 'BLOCKED',
      steps: [],
    };
  }

  const asVertTotal = barsRes.providedMm2PerM!;
  const dShearMm = 0.8 * lMm; // HKCP / HKHA Manual effective shear depth dw = 0.8L
  const vMaxMPa = Math.min(0.8 * Math.sqrt(options.fcu), 7.0);
  const vcMPa = calcTable63Vc(rhoVertPct, dShearMm, options.fcu, horizontalSteelStatus === 'PASS');
  // Horizontal shear reinforcement contribution v_s = 0.87 * fy * (A_sh / s_h) / t
  // where A_sh / s_h = ashProvMm2PerM / 1000 (mm^2/mm)
  const vsLinksMPa = (0.87 * fy * (ashProvMm2PerM / 1000)) / tMm;
  const vCapWithLinksMPa = Math.min(vMaxMPa, vcMPa + vsLinksMPa);

  // Stocky braced axial capacity per unit length (Cl. 6.2.2.2(f)(i) Eq. 6.59)
  const axialStockyCapKNPerM = (0.35 * options.fcu * (1000 * tMm) + 0.67 * fy * asVertTotal) / 1000;
  // Slender column parameters per metre length (Cl. 6.2.1.3 Eq. 6.48-6.52)
  const nuzPerM_kN = (0.45 * options.fcu * (1000 * tMm) + 0.87 * fy * asVertTotal) / 1000;
  const dOopMm = tMm - options.coverMm - bars.verticalDiaMm / 2;
  const nBalPerM_kN = (0.25 * options.fcu * 1000 * Math.max(1, dOopMm)) / 1000;
  const betaA = (1 / 2000) * slendernessRatio * slendernessRatio;
  const eMinMm = Math.min(tMm / 20, 20); // Cl. 6.2.2.2(c)

  const evaluatedCases: WallCaseEvaluation[] = [];
  for (const lc of enabledCases) {
    const lcWall: WallInputs = {
      ...wall,
      topHkN: lc.topHkN,
      udlKNm: lc.udlKNm,
      topNkN: lc.topNkN,
      gammaG: lc.gammaG,
      includeSelfWeight: lc.includeSelfWeight,
    };
    const wr = analyzeWall(lcWall);
    if (!wr.valid || !wr.base || !wr.momentEnvelope) continue;

    const govCand = wr.momentEnvelope.governing[0];
    const maxAbsMomentKNm = wr.momentEnvelope.maxAbsMomentKNm;
    const coexistentNAtMaxM_kN = govCand ? govCand.station.nKN : wr.base.nKN;
    const maxAbsShearKN = Math.max(...wr.stations.map((s) => Math.abs(s.vKN)));
    const maxAxialKN = Math.max(...wr.stations.map((s) => s.nKN));

    // In-plane combined N-M capacity at coexistent axial force
    const inPlaneMomentCapacityKNm = computeWallInPlaneMomentCapacity(
      lMm,
      tMm,
      options.fcu,
      fy,
      asVertTotal,
      coexistentNAtMaxM_kN
    );
    const flexureUtilization =
      maxAbsMomentKNm <= 1e-9
        ? 0
        : inPlaneMomentCapacityKNm > 1e-9
        ? maxAbsMomentKNm / inPlaneMomentCapacityKNm
        : Infinity;
    const flexureStatus = statusFromUtil(flexureUtilization);

    // In-plane shear check (Cl. 6.1.2.5 Eq. 6.19 & Table 6.3 + horizontal bars)
    const shearStressMPa = (maxAbsShearKN * 1000) / (tMm * dShearMm);
    const shearUtilization = vCapWithLinksMPa > 1e-9 ? shearStressMPa / vCapWithLinksMPa : Infinity;
    const shearStatus: WallCheckStatus =
      shearStressMPa > vMaxMPa || shearUtilization > 1.0
        ? 'FAIL'
        : shearUtilization > 0.85
        ? 'WARN'
        : 'PASS';

    // Out-of-plane axial + minimum eccentricity + slender additional moment (per metre strip)
    const axialDemandKNPerM = Math.max(0, maxAxialKN / wall.lengthM);
    const Kslender =
      nuzPerM_kN > nBalPerM_kN
        ? Math.min(1.0, Math.max(0, (nuzPerM_kN - axialDemandKNPerM) / (nuzPerM_kN - nBalPerM_kN)))
        : 1.0;
    const auMm = isSlender ? betaA * Kslender * tMm : 0;
    const oopAdditionalMomentKNmPerM = (axialDemandKNPerM * auMm) / 1000;
    const oopMinMomentKNmPerM = (axialDemandKNPerM * eMinMm) / 1000;
    const oopTotalMomentKNmPerM = Math.max(oopMinMomentKNmPerM, oopAdditionalMomentKNmPerM + oopMinMomentKNmPerM);
    const oopMomentCapacityKNmPerM = computeWallOopMomentCapacityPerM(
      tMm,
      options.coverMm,
      bars.verticalDiaMm,
      options.fcu,
      fy,
      asVertTotal,
      axialDemandKNPerM
    );
    const oopUtilMoment =
      oopTotalMomentKNmPerM <= 1e-9
        ? 0
        : oopMomentCapacityKNmPerM > 1e-9
        ? oopTotalMomentKNmPerM / oopMomentCapacityKNmPerM
        : Infinity;
    const oopUtilAxial = axialStockyCapKNPerM > 1e-9 ? axialDemandKNPerM / axialStockyCapKNPerM : Infinity;
    const oopUtilization = Math.max(oopUtilMoment, oopUtilAxial);
    const oopStatus = statusFromUtil(oopUtilization);

    const overallStatus: WallCheckStatus =
      flexureStatus === 'FAIL' || shearStatus === 'FAIL' || oopStatus === 'FAIL'
        ? 'FAIL'
        : flexureStatus === 'WARN' || shearStatus === 'WARN' || oopStatus === 'WARN'
        ? 'WARN'
        : 'PASS';

    evaluatedCases.push({
      caseId: lc.id,
      label: lc.label,
      wallResult: wr,
      base: wr.base,
      maxAbsMomentKNm,
      coexistentNAtMaxM_kN,
      maxAbsShearKN,
      maxAxialKN,
      inPlaneMomentCapacityKNm,
      flexureUtilization,
      flexureStatus,
      shearStressMPa,
      vcMPa,
      vMaxMPa,
      vCapWithLinksMPa,
      shearUtilization,
      shearStatus,
      axialStockyCapKNPerM,
      axialDemandKNPerM,
      oopAdditionalMomentKNmPerM,
      oopTotalMomentKNmPerM,
      oopMomentCapacityKNmPerM,
      oopUtilization,
      oopStatus,
      overallStatus,
    });
  }

  // Governing selection: FAIL always prioritized over WARN/PASS (DISC-04 discipline!)
  const rankStatus = (s: WallCheckStatus) => (s === 'FAIL' ? 3 : s === 'WARN' ? 2 : s === 'PASS' ? 1 : 4);
  const pickGov = (metric: (c: WallCaseEvaluation) => number, statusFn: (c: WallCaseEvaluation) => WallCheckStatus) =>
    evaluatedCases.reduce<WallCaseEvaluation | null>((best, cur) => {
      if (!best) return cur;
      const rCur = rankStatus(statusFn(cur));
      const rBest = rankStatus(statusFn(best));
      if (rCur !== rBest) return rCur > rBest ? cur : best;
      return metric(cur) > metric(best) ? cur : best;
    }, null);

  const governingFlexureCase = pickGov((c) => c.flexureUtilization, (c) => c.flexureStatus);
  const governingShearCase = pickGov((c) => c.shearUtilization, (c) => c.shearStatus);
  const governingOopCase = pickGov((c) => c.oopUtilization, (c) => c.oopStatus);
  const governingCase = pickGov(
    (c) => Math.max(c.flexureUtilization, c.shearUtilization, c.oopUtilization),
    (c) => c.overallStatus
  );

  // Cl. 9.9.3.1 Eq. 9.8: N_cr = N_gravity / (0.45 fcu Ac) <= 0.75 (use gravity case if present, else max axial)
  const gravCase = evaluatedCases.find((c) => casesInput.find((x) => x.id === c.caseId)?.isGravityOnly) ?? governingOopCase;
  const nGravKN = gravCase ? gravCase.maxAxialKN : 0;
  const ncrGravityRatio = (nGravKN * 1000) / (0.45 * options.fcu * lMm * tMm);
  const boundaryElementRequired = ncrGravityRatio > 0.38;
  const ncrStatus: WallCheckStatus = ncrGravityRatio > 0.75 ? 'FAIL' : boundaryElementRequired ? 'WARN' : 'PASS';

  const allStatuses: WallCheckStatus[] = [
    slendernessStatus,
    horizontalSteelStatus,
    ncrStatus,
    barsRes.localStatus === 'SATISFIED' ? 'PASS' : 'FAIL',
    ...evaluatedCases.map((c) => c.overallStatus),
  ];
  const overallStatus: WallCheckStatus = allStatuses.includes('FAIL')
    ? 'FAIL'
    : allStatuses.includes('WARN')
    ? 'WARN'
    : 'PASS';

  const steps: TraceableStep[] = [];
  if (governingCase && governingFlexureCase && governingShearCase && governingOopCase) {
    steps.push(
      {
        stepId: 'wall-cap-slenderness',
        category: 'AXIAL',
        title: '牆身有效高度與長細比分類',
        titleEn: 'Wall Effective Height & Slenderness Classification',
        symbol: 'l_e / t',
        value: Number(slendernessRatio.toFixed(2)),
        unit: '—',
        formulaLatex: `l_e = \\beta H, \\quad \\frac{l_e}{t} \\le ${slendernessLimit}`,
        substitutionLatex: `l_e = ${options.effectiveHeightBeta}\\times${wall.heightM} = ${(leMm / 1000).toFixed(2)}\\text{ m},\\quad \\frac{l_e}{t} = ${slendernessRatio.toFixed(2)} \\;(${isSlender ? '\\text{Slender 長細}' : '\\text{Stocky 短牆}'})`,
        status: slendernessStatus,
        sourcePages: [86, 88],
        copSource: copRef('Section 6.2.2', 'Cl. 1.4.4, 6.2.2.2(b)/(g)', 88, 'Braced <=15 stocky, max 40 (<1% steel) / 45 (>=1%); unbraced <=10 stocky, max 30.', 'Eq. 6.46', 'Table 6.15'),
        note: `長細限值 ${slendernessLimit}（${options.braced ? '有支撐 Braced' : '無支撐 Unbraced'}，豎筋率 ρv=${rhoVertPct.toFixed(2)}%）。`,
        noteEn: `Slenderness limit ${slendernessLimit} (${options.braced ? 'Braced' : 'Unbraced'}, rho_v=${rhoVertPct.toFixed(2)}%).`,
      },
      {
        stepId: 'wall-cap-oop',
        category: 'AXIAL',
        title: '平面外軸壓、偏心與長細附加彎矩',
        titleEn: 'Out-of-Plane Axial Capacity & Slender Additional Moment',
        symbol: 'n_w / n_{cap}',
        value: Number(governingOopCase.oopUtilization.toFixed(3)),
        unit: 'ratio',
        formulaLatex: 'n_{w,cap} = 0.35 f_{cu} A_c + 0.67 f_y A_{sc}; \\quad a_u = \\beta_a K t',
        substitutionLatex: `${governingOopCase.caseId}: n_w = ${governingOopCase.axialDemandKNPerM.toFixed(1)}\\text{ kN/m},\\; n_{cap} = ${governingOopCase.axialStockyCapKNPerM.toFixed(1)}\\text{ kN/m},\\; m_{oop} = ${governingOopCase.oopTotalMomentKNmPerM.toFixed(2)}\\text{ / }${governingOopCase.oopMomentCapacityKNmPerM.toFixed(2)}\\text{ kNm/m}`,
        status: governingOopCase.oopStatus === 'BLOCKED' ? 'FAIL' : governingOopCase.oopStatus,
        sourcePages: [87, 88],
        copSource: copRef('Section 6.2.2', 'Cl. 6.2.2.2(c)/(f)(i)/(g)', 87, 'Eq. 6.59 stocky reference + Cl. 6.2.1.3 slender additional moment & e_min = min(t/20, 20mm).', 'Eq. 6.59, 6.48–6.52'),
        note: `平面外最不利工況 ${governingOopCase.caseId}，附加彎矩 m_add = ${governingOopCase.oopAdditionalMomentKNmPerM.toFixed(2)} kNm/m。`,
        noteEn: `Governing OOP case ${governingOopCase.caseId}; slender additional moment m_add = ${governingOopCase.oopAdditionalMomentKNmPerM.toFixed(2)} kNm/m.`,
      },
      {
        stepId: 'wall-cap-inplane-nm',
        category: 'FLEXURE',
        title: '面內壓彎纖維應變協調承載力（多工況包絡）',
        titleEn: 'In-Plane Combined N–M Strain-Compatibility Capacity (Envelope)',
        symbol: '|M|_{Ed} / M_u(N)',
        value: Number(governingFlexureCase.flexureUtilization.toFixed(3)),
        unit: 'ratio',
        formulaLatex: 'M_{Ed} \\le M_u(N_{coex}) \\quad (\\text{24-slice HKCP stress block})',
        substitutionLatex: `${governingFlexureCase.caseId}: |M|_{Ed}=${governingFlexureCase.maxAbsMomentKNm.toFixed(1)}\\text{ kNm}\\;(N=${governingFlexureCase.coexistentNAtMaxM_kN.toFixed(1)}\\text{ kN}) \\le M_u=${governingFlexureCase.inPlaneMomentCapacityKNm.toFixed(1)}\\text{ kNm}`,
        status: governingFlexureCase.flexureStatus === 'BLOCKED' ? 'FAIL' : governingFlexureCase.flexureStatus,
        sourcePages: [87],
        copSource: copRef('Section 6.2.2', 'Cl. 6.2.2.2(f)(iii)–(iv)', 87, 'Combined axial + in-plane bending by section equilibrium with Fig. 6.1 rectangular stress block.'),
        note: `抗彎最不利工況 ${governingFlexureCase.caseId}，使用同截面共存軸力計算 M_u(N)（不套用 Eq. 6.59 簡化式）。`,
        noteEn: `Governing flexure case ${governingFlexureCase.caseId} evaluated at coexistent N using 24-slice strain compatibility.`,
      },
      {
        stepId: 'wall-cap-shear',
        category: 'SHEAR',
        title: '牆平面內抗剪檢核（混凝土 + 水平筋）',
        titleEn: 'In-Plane Wall Shear Check (Concrete + Horizontal Steel)',
        symbol: 'v / v_{cap}',
        value: Number(governingShearCase.shearUtilization.toFixed(3)),
        unit: 'ratio',
        formulaLatex: 'v = \\frac{|V|}{t \\cdot 0.8L} \\le \\min\\left(v_c + \\frac{0.87 f_{yv} A_{sh}}{t s_h},\\; 0.8\\sqrt{f_{cu}},\\; 7.0\\right)',
        substitutionLatex: `${governingShearCase.caseId}: v = ${governingShearCase.shearStressMPa.toFixed(3)}\\text{ MPa} \\le v_{cap} = ${governingShearCase.vCapWithLinksMPa.toFixed(3)}\\text{ MPa}\\;(v_c=${vcMPa.toFixed(3)},\\; v_s=${vsLinksMPa.toFixed(3)},\\; v_{max}=${vMaxMPa.toFixed(2)})`,
        status: governingShearCase.shearStatus === 'BLOCKED' ? 'FAIL' : governingShearCase.shearStatus,
        sourcePages: [48, 49],
        copSource: copRef('Section 6.1.2.5', 'Cl. 6.1.2.5 (d_w=0.8L adaptation)', 49, 'Section shear stress with Table 6.3 v_c (fcu capped at 80 MPa) and horizontal steel; NOT plain-wall Cl. 6.2.2.3(r).', 'Eq. 6.19', 'Table 6.3'),
        note: `抗剪最不利工況 ${governingShearCase.caseId}（|V|=${governingShearCase.maxAbsShearKN.toFixed(1)} kN，d_w=0.8L=${dShearMm.toFixed(0)} mm）。`,
        noteEn: `Governing shear case ${governingShearCase.caseId} (|V|=${governingShearCase.maxAbsShearKN.toFixed(1)} kN, d_w=0.8L=${dShearMm.toFixed(0)} mm).`,
      },
      {
        stepId: 'wall-cap-hsteel',
        category: 'DETAILING',
        title: '水平分布筋最小配筋率與間距',
        titleEn: 'Horizontal Steel Minimum Ratio & Spacing',
        symbol: 'A_{sh,prov}',
        value: Number(ashProvMm2PerM.toFixed(1)),
        unit: 'mm²/m',
        formulaLatex: `A_{sh} \\ge ${(ashMinPct * 100).toFixed(2)}\\%\\,A_c; \\quad s_h \\le \\min(3t, 400)`,
        substitutionLatex: `2\\times\\text{T}${options.horizontalDiaMm}@${options.horizontalSpacingMm} = ${ashProvMm2PerM.toFixed(1)}\\text{ mm}^2/\\text{m} \\ge ${ashMinMm2PerM.toFixed(1)};\\; s_h=${options.horizontalSpacingMm}\\le${ashMaxSpacingMm}`,
        status: horizontalSteelStatus,
        sourcePages: [144],
        copSource: copRef('Section 9.6', 'Cl. 9.6.3', 144, 'Horizontal reinforcement minimum 0.25% (Grade 500) / 0.30% (Grade 250) of gross concrete area.'),
        note: '兩面均布水平抗剪／收縮鋼筋檢核（Cl. 9.6.3）。',
        noteEn: 'Two-face horizontal reinforcement check per Cl. 9.6.3.',
      },
      {
        stepId: 'wall-cap-ductility',
        category: 'DETAILING',
        title: '延性軸壓比與邊界約束構件檢核',
        titleEn: 'Wall Ductility Axial Stress Ratio & Boundary Element Screening',
        symbol: 'N_{cr}',
        value: Number(ncrGravityRatio.toFixed(3)),
        unit: '—',
        formulaLatex: 'N_{cr} = \\frac{N_{1.4G+1.6Q}}{0.45 f_{cu} A_c} \\le 0.75\\;(\\text{Boundary element if } > 0.38)',
        substitutionLatex: `N_{cr} = \\frac{${nGravKN.toFixed(1)}\\times10^3}{0.45\\times${options.fcu}\\times${lMm}\\times${tMm}} = ${ncrGravityRatio.toFixed(3)}`,
        status: ncrStatus,
        sourcePages: [152, 153],
        copSource: copRef('Section 9.9', 'Cl. 9.9.3.1', 152, 'Gravity ULS combination N = 1.4Gk + 1.6Qk; max 0.75, boundary element required if > 0.38.', 'Eq. 9.8'),
        note: boundaryElementRequired
          ? 'N_cr > 0.38：依 Cl. 9.9.3.2 須於臨界塑性區設置暗柱／邊界約束箍筋（Boundary Element）。'
          : 'N_cr <= 0.38：無須強制加密邊界約束構件。',
        noteEn: boundaryElementRequired
          ? 'N_cr > 0.38: confined boundary elements required in critical plastic zone per Cl. 9.9.3.2.'
          : 'N_cr <= 0.38: special boundary confinement not triggered.',
      }
    );
  }

  return {
    valid: true,
    blocked: false,
    blockReasons: [],
    noEnabledCases,
    leMm,
    slendernessRatio,
    slendernessLimit,
    stockyThreshold,
    isSlender,
    slendernessStatus,
    ashProvMm2PerM,
    ashMinMm2PerM,
    ashMaxSpacingMm,
    horizontalSteelStatus,
    ncrGravityRatio,
    ncrStatus,
    boundaryElementRequired,
    cases: evaluatedCases,
    governingFlexureCase,
    governingShearCase,
    governingOopCase,
    governingCase,
    overallStatus,
    steps,
  };
}
