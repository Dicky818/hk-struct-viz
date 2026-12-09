import { assertSectionGeometry } from './geometryValidation';
import type {
  BeamInputs,
  BeamLoadCaseSummary,
  CopSourceRef,
  TraceableStep,
  TransferBeamResult,
} from '../types/structural';

const HKCP_2024_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf';
const HKCP_2020_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';

function makeTransferCopRef(
  section: string,
  clause: string,
  pdfPage: number,
  equationNo?: string,
  tableOrFigure?: string,
  isApr2024Amend = false,
  applicabilityGuard?: string
): CopSourceRef {
  return {
    codeId: isApr2024Amend ? 'HK-BD-COP-CONC-2013-A2024' : 'HK-BD-COP-CONC-2013',
    codeTitle: isApr2024Amend
      ? 'Code of Practice for Structural Use of Concrete 2013 (Apr 2024 Amendment)'
      : 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
    amendmentStatus: isApr2024Amend
      ? 'April 2024 Amendment (Cl. 6.9 Strut-and-Tie System)'
      : '2020 Ed. + Feb 2022 / Jun 2023 / Apr 2024 Amend.',
    section,
    clause,
    equationNo,
    tableOrFigure,
    pdfPage,
    pdfUrl: isApr2024Amend ? HKCP_2024_URL : HKCP_2020_URL,
    applicabilityGuard,
  };
}

export interface TransferBeamAnalysisParams {
  inputs: BeamInputs;
  totalLengthM: number;
  governingSpanM: number;
  pointLoadPosClampedM: number;
  d_mm: number;
  effectiveFy: 500 | 250;
  effectiveFyv: 500 | 250;
  Pd_kN: number;
  wd_kNm: number;
  maxSagging_kNm: number;
  maxShear_kN: number;
  reactions_kN: number[];
  loadCaseResults?: BeamLoadCaseSummary[];
  As_prov_bottom_mm2: number;
  vc_base_MPa: number;
  v_max_MPa: number;
  linkSpacing_mm: number;
}

export interface TransferBeamEvaluation {
  result: TransferBeamResult;
  steps: TraceableStep[];
  warnings: string[];
  warningsEn: string[];
  governingReactions_kN: number[];
}

function pickGoverningCase<T extends { caseId: string }>(
  cases: T[],
  metric: (c: T) => number
): T {
  let best = cases[0];
  let bestVal = metric(best);
  for (let i = 1; i < cases.length; i++) {
    const cur = cases[i];
    const curVal = metric(cur);
    if (curVal > bestVal || (curVal === bestVal && cur.caseId.localeCompare(best.caseId) < 0)) {
      best = cur;
      bestVal = curVal;
    }
  }
  return best;
}

/**
 * Hong Kong BD CoP for Structural Use of Concrete 2013 (2020 Ed. + Jun 2023 & Apr 2024 Amendments)
 * Transfer Beam Engine — Cl. 5.5, Cl. 5.2.1.1(a), Cl. 6.1.2.1(a), Cl. 6.1.2.5(g)–(h),
 * Cl. 6.9 Strut-and-Tie System (Eq. 6.74 – 6.81), and Cl. 9.9.1.3(b) Ductility.
 */
export function evaluateTransferBeam(params: TransferBeamAnalysisParams): TransferBeamEvaluation {
  assertSectionGeometry('beam', params.inputs);
  const {
    inputs,
    governingSpanM,
    pointLoadPosClampedM,
    d_mm,
    effectiveFy,
    Pd_kN,
    wd_kNm,
    maxSagging_kNm,
    maxShear_kN,
    reactions_kN,
    loadCaseResults,
    As_prov_bottom_mm2,
    vc_base_MPa,
    v_max_MPa,
    linkSpacing_mm,
  } = params;

  const b = Math.max(inputs.widthMm, 200);
  const h = Math.max(inputs.depthMm, 400);
  const fcu = inputs.fcu;
  const cxUp = Math.max(inputs.transferColWidthMm ?? 900, 250);
  const cyUp = Math.max(inputs.transferColDepthMm ?? Math.min(b, 900), 250);
  const wsSup = Math.max(inputs.supportColWidthMm ?? 1000, 300);
  const webBarDia = inputs.transferWebBarDia ?? 20;
  const webSpacing = Math.max(inputs.transferWebSpacingMm ?? 200, 75);
  const storeyBelowM = Math.max(inputs.transferStoreyHeightBelowM ?? 5.5, 2.5);

  // Determine the span containing the transferred upper column load
  const refTraceSpans = loadCaseResults?.[0]?.ulsTrace?.spans;
  const loadedTraceSpan =
    refTraceSpans?.find((sp) => sp.pointLocalXM !== null) ?? refTraceSpans?.[0];
  const activeSpanM = loadedTraceSpan ? loadedTraceSpan.lengthM : governingSpanM;
  const activeXpRawM =
    loadedTraceSpan && loadedTraceSpan.pointLocalXM !== null
      ? loadedTraceSpan.pointLocalXM
      : Math.min(pointLoadPosClampedM, activeSpanM);

  const L_mm = activeSpanM * 1000;
  const clearSpanMm = Math.max(L_mm - wsSup, 500);
  const spanOverH = L_mm / h;
  const l0OverH = clearSpanMm / h;
  const deepBeamLimit = inputs.supportType === 'continuous' ? 2.5 : 2.0;

  // Locate point load within governing span
  const xpMm = Math.min(Math.max(activeXpRawM * 1000, wsSup * 0.5 + 100), L_mm - wsSup * 0.5 - 100);
  const avLeftMm = Math.max(100, xpMm - wsSup / 2 - cxUp / 2);
  const avRightMm = Math.max(100, L_mm - xpMm - wsSup / 2 - cxUp / 2);
  const avMinMm = Math.min(avLeftMm, avRightMm);
  const avOverD = avMinMm / Math.max(d_mm, 1);

  // Cl. 5.2.1.1(a): span < 2h (simply supported) or < 2.5h (continuous) is deep beam;
  // av/d <= 2.0 or clear span l0/h <= limit triggers local D-region STM checking.
  const isDeepBeamCl5211 = spanOverH < deepBeamLimit;
  const isDeepBeam = isDeepBeamCl5211 || l0OverH <= deepBeamLimit || avOverD <= 2.0;
  const regime: TransferBeamResult['regime'] = isDeepBeam ? 'DEEP_BEAM_STM' : 'FLEXURAL_TRANSFER';

  // Trial STM truss lever arm (software trial model, not a BD CoP numbered equation)
  const zStmMm = Math.min(0.85 * d_mm, 0.72 * L_mm);
  const thetaLeftRad = Math.atan2(zStmMm, Math.max(xpMm, 150));
  const thetaRightRad = Math.atan2(zStmMm, Math.max(L_mm - xpMm, 150));
  const thetaLeftDeg = (thetaLeftRad * 180) / Math.PI;
  const thetaRightDeg = (thetaRightRad * 180) / Math.PI;
  const thetaMinDeg = Math.min(thetaLeftDeg, thetaRightDeg);
  const thetaMaxDeg = Math.max(thetaLeftDeg, thetaRightDeg);
  const thetaGoverningDeg = thetaMinDeg < 25 ? thetaMinDeg : thetaMaxDeg > 60 ? thetaMaxDeg : thetaMinDeg;
  const thetaWithin25To60 = thetaMinDeg >= 25 && thetaMaxDeg <= 60;

  const sinL = Math.max(Math.sin(thetaLeftRad), 0.15);
  const sinR = Math.max(Math.sin(thetaRightRad), 0.15);

  // Cl. 6.9.3.1 - 6.9.3.3 concrete strut, nodal & bearing design strengths (conservative m = 1.0)
  const confinementFactorM = 1.0;
  const fceStrutMPa = 0.32 * confinementFactorM * fcu; // Eq. 6.74
  const fceNodeCCC_MPa = 0.45 * confinementFactorM * fcu; // Eq. 6.75
  const fceNodeCCT_MPa = 0.4 * confinementFactorM * fcu; // Eq. 6.76
  const fcbBedded_MPa = 0.4 * confinementFactorM * fcu; // Eq. 6.79
  const topBearingLimitMPa = Math.min(fceNodeCCC_MPa, fcbBedded_MPa); // Eq. 6.79 governs at 0.40 fcu

  // Trial support-end strut widths for BOTH left and right struts
  const wtNodeMm = Math.min(Math.max(2 * (h - d_mm), 120), 0.25 * h);
  const wStrutLeftMm = wsSup * Math.sin(thetaLeftRad) + wtNodeMm * Math.cos(thetaLeftRad);
  const wStrutRightMm = wsSup * Math.sin(thetaRightRad) + wtNodeMm * Math.cos(thetaRightRad);
  const effTopBearingWidthMm = Math.min(cyUp, b);

  // Build deterministic, order-invariant coexistent load case list
  const sortedCases = loadCaseResults && loadCaseResults.length > 0
    ? [...loadCaseResults].sort((a, bCase) => a.id.localeCompare(bCase.id))
    : [
        {
          id: 'LC1',
          name: 'LC1',
          maxSagging_kNm,
          maxHogging_kNm: 0,
          maxShear_kN,
          maxDeflection_mm: 0,
          Nd_kN: 0,
          reactions_kN,
          stations: [],
        } as BeamLoadCaseSummary,
      ];

  const caseResults: TransferBeamResult['caseResults'] = [];
  const caseReactionsMap = new Map<string, number[]>();

  for (const lc of sortedCases) {
    const traceSpan =
      lc.ulsTrace?.spans.find((sp) => sp.pointLocalXM !== null) ?? lc.ulsTrace?.spans[0];
    const casePd_kN = traceSpan ? traceSpan.point_kN : Pd_kN;
    const caseWd_kNm = traceSpan ? traceSpan.totalUdl_kNm : wd_kNm;
    const caseSag_kNm = lc.maxSagging_kNm;
    const caseShear_kN = lc.maxShear_kN;

    let R_left_signed: number;
    let R_right_signed: number;
    if (traceSpan) {
      R_left_signed = traceSpan.reactionLeft_kN;
      R_right_signed = traceSpan.reactionRight_kN;
    } else if (lc.reactions_kN.length >= 2 && inputs.supportType === 'simply-supported') {
      R_left_signed = lc.reactions_kN[0];
      R_right_signed = lc.reactions_kN[lc.reactions_kN.length - 1];
    } else {
      R_left_signed = (casePd_kN * (L_mm - xpMm)) / L_mm + (caseWd_kNm * activeSpanM) / 2;
      R_right_signed = (casePd_kN * xpMm) / L_mm + (caseWd_kNm * activeSpanM) / 2;
    }

    const upliftBlocked =
      inputs.supportType === 'simply-supported' &&
      (R_left_signed < -1e-6 || R_right_signed < -1e-6);

    const R_left_pos = Math.max(R_left_signed, 0);
    const R_right_pos = Math.max(R_right_signed, 0);

    const Cs_left_kN = R_left_pos / sinL;
    const Cs_right_kN = R_right_pos / sinR;

    const sigmaStrutLeftMPa = (Cs_left_kN * 1000) / (b * Math.max(wStrutLeftMm, 1));
    const sigmaStrutRightMPa = (Cs_right_kN * 1000) / (b * Math.max(wStrutRightMm, 1));
    const governingStrutSide: 'left' | 'right' =
      sigmaStrutRightMPa > sigmaStrutLeftMPa ? 'right' : 'left';
    const sigmaStrutMPa = Math.max(sigmaStrutLeftMPa, sigmaStrutRightMPa);

    const sigmaTopMPa = (Math.max(casePd_kN, 0) * 1000) / (cxUp * effTopBearingWidthMm);
    const sigmaSupMPa = (Math.max(R_left_pos, R_right_pos) * 1000) / (wsSup * b);

    const directColTieKN = (Math.max(casePd_kN, 0) * xpMm * (L_mm - xpMm)) / (L_mm * Math.max(zStmMm, 1));
    const momentTieKN = (Math.max(caseSag_kNm, 0) * 1000) / Math.max(zStmMm, 1);
    const T_tie_kN = Math.max(momentTieKN, directColTieKN);
    const As_tie_req_mm2 = (T_tie_kN * 1000) / (0.87 * effectiveFy);
    const tieUtilRatio = As_prov_bottom_mm2 > 0 ? As_tie_req_mm2 / As_prov_bottom_mm2 : 99;

    const vSupportMPa =
      (Math.max(caseShear_kN, Math.abs(R_left_signed), Math.abs(R_right_signed)) * 1000) /
      (b * d_mm);

    caseReactionsMap.set(lc.id, lc.reactions_kN);
    caseResults.push({
      caseId: lc.id,
      Pd_kN: casePd_kN,
      wd_kNm: caseWd_kNm,
      R_left_kN: R_left_signed,
      R_right_kN: R_right_signed,
      Cs_left_kN,
      Cs_right_kN,
      sigmaStrutLeftMPa,
      sigmaStrutRightMPa,
      sigmaStrutMPa,
      governingStrutSide,
      sigmaTopMPa,
      sigmaSupMPa,
      T_tie_kN,
      As_tie_req_mm2,
      tieUtilRatio,
      vSupportMPa,
      upliftBlocked,
    });
  }

  // Deterministic, order-invariant envelope selection per check
  const govTopCase = pickGoverningCase(caseResults, (c) => c.sigmaTopMPa);
  const govStrutCase = pickGoverningCase(caseResults, (c) => c.sigmaStrutMPa);
  const govSupCase = pickGoverningCase(caseResults, (c) => c.sigmaSupMPa);
  const govTieCase = pickGoverningCase(caseResults, (c) => c.T_tie_kN);
  const govShearCase = pickGoverningCase(caseResults, (c) => c.vSupportMPa);

  const governingCaseIds = {
    topBearing: govTopCase.caseId,
    strut: govStrutCase.caseId,
    supBearing: govSupCase.caseId,
    tie: govTieCase.caseId,
    shear: govShearCase.caseId,
  };

  const Pd_col_kN = govTopCase.Pd_kN;
  const R_left_kN = govStrutCase.R_left_kN;
  const R_right_kN = govStrutCase.R_right_kN;
  const Cs_left_kN = govStrutCase.Cs_left_kN;
  const Cs_right_kN = govStrutCase.Cs_right_kN;
  const Cs_max_kN = Math.max(Cs_left_kN, Cs_right_kN);
  const governingStrutSide = govStrutCase.governingStrutSide;
  const wStrutMm = governingStrutSide === 'right' ? wStrutRightMm : wStrutLeftMm;
  const sigmaStrutLeftMPa = govStrutCase.sigmaStrutLeftMPa;
  const sigmaStrutRightMPa = govStrutCase.sigmaStrutRightMPa;
  const sigmaStrutMPa = govStrutCase.sigmaStrutMPa;
  const strutUtilLeft = sigmaStrutLeftMPa / Math.max(fceStrutMPa, 0.1);
  const strutUtilRight = sigmaStrutRightMPa / Math.max(fceStrutMPa, 0.1);
  const strutUtilRatio = sigmaStrutMPa / Math.max(fceStrutMPa, 0.1);

  const sigmaNodeTopCCC_MPa = govTopCase.sigmaTopMPa;
  const topBearingUtilRatio = sigmaNodeTopCCC_MPa / Math.max(topBearingLimitMPa, 0.1);

  const sigmaNodeSupCCT_MPa = govSupCase.sigmaSupMPa;
  const supBearingUtilRatio = sigmaNodeSupCCT_MPa / Math.max(fceNodeCCT_MPa, 0.1);

  const T_tie_kN = govTieCase.T_tie_kN;
  const As_tie_req_mm2 = govTieCase.As_tie_req_mm2;
  const tieUtilRatio = govTieCase.tieUtilRatio;

  // Cl. 6.1.2.5(g) Enhanced shear near supports when a_v < 2d
  const shortShearSpanApplicable = avMinMm < 2 * d_mm;
  const vcEnhancedMPa = shortShearSpanApplicable
    ? Math.min(vc_base_MPa * ((2 * d_mm) / avMinMm), v_max_MPa)
    : vc_base_MPa;
  const vSupportMPa = govShearCase.vSupportMPa;
  const vMaxEq619MPa = v_max_MPa;

  // Cl. 6.9.3.5 Orthogonal web reinforcement >= 0.25% (strict comparison, no 1e-6 padding)
  const webBarAreaMm2 = (Math.PI * webBarDia * webBarDia) / 4;
  const webRhoProvidedPct = ((2 * webBarAreaMm2) / (b * webSpacing)) * 100;
  const webRhoMinPct = 0.25;
  const webSteelOk = webRhoProvidedPct >= webRhoMinPct;

  // Cl. 9.9.1.3(b) Ductility link spacing & Cl. 5.5(g) lateral drift limit
  const ductilityMaxLinkSpacingMm = Math.min(150, 8 * inputs.mainBarDia);
  const lateralDriftLimitMm = (storeyBelowM * 1000) / 700;

  const upliftBlocked = caseResults.some((c) => c.upliftBlocked);

  // Strict PASS/FAIL threshold evaluation — ZERO 1e-6 tolerance padding!
  const failFlags: boolean[] = [
    tieUtilRatio > 1.0,
    strutUtilRatio > 1.0,
    topBearingUtilRatio > 1.0,
    supBearingUtilRatio > 1.0,
    vSupportMPa > vMaxEq619MPa,
    !webSteelOk,
    !thetaWithin25To60 && isDeepBeam,
  ];
  const warnFlags: boolean[] = [
    !thetaWithin25To60 && !isDeepBeam,
    linkSpacing_mm > ductilityMaxLinkSpacingMm,
    cyUp > b,
    Pd_col_kN < 100,
  ];

  const anyFail = failFlags.some(Boolean);
  const anyWarn = warnFlags.some(Boolean);

  const localCheckStatus: TransferBeamResult['localCheckStatus'] = anyFail
    ? 'FAIL'
    : upliftBlocked
    ? 'BLOCKED'
    : anyWarn
    ? 'WARN'
    : 'PASS';

  // P0 Honest Global Gating: single-beam trial STM cannot certify full building transfer compliance
  const unassessedItems = [
    'Cl. 5.5(g) 轉換層實際相對側移（本模組僅輸出 Hs/700 限值，未作整棟側向剛度分析）',
    'Cl. 6.9.2 / Fig. 6.21 完整塑性節點區尺寸與節點面平衡（壓桿寬度 w_strut 與力臂 z_stm 為試定模型）',
    'Cl. 6.9.3.4(b)–(c) / Cl. 8.4 / Fig. 6.25 底部拉桿主筋節點內均勻排布與支座外全錨固長度',
    'Cl. 6.9.3.5 雙面雙向（水平＋垂直）腰筋實際詳圖與支承柱混凝土強度等級弱側承壓覆核',
  ];
  const unassessedItemsEn = [
    'Cl. 5.5(g) actual transfer-level relative lateral drift (only Hs/700 limit is computed; no global lateral frame analysis)',
    'Cl. 6.9.2 / Fig. 6.21 full plastic nodal-zone geometry and face equilibrium (z_stm and w_strut are trial model assumptions)',
    'Cl. 6.9.3.4(b)-(c) / Cl. 8.4 / Fig. 6.25 tie bar distribution across node depth and full anchorage past support node',
    'Cl. 6.9.3.5 orthogonal two-direction web detailing and supporting/upper column concrete-grade weaker-side bearing check',
  ];

  const globalVerdict: TransferBeamResult['globalVerdict'] = anyFail
    ? 'FAIL'
    : upliftBlocked
    ? 'BLOCKED'
    : 'NOT_ASSESSED';
  const status: TransferBeamResult['status'] = globalVerdict;

  const warnings: string[] = [];
  const warningsEn: string[] = [];

  if (upliftBlocked) {
    warnings.push(
      `轉換梁支座出現負反力／拔力，單跨壓拉桿受壓平衡假設不成立，分析已封鎖（BLOCKED）。請改以完整框架／拉壓桿模型覆核。`
    );
    warningsEn.push(
      `Transfer beam support uplift (negative reaction) detected; direct compression strut assumption is invalid (BLOCKED).`
    );
  }
  if (tieUtilRatio > 1.0) {
    warnings.push(
      `[${governingCaseIds.tie}] 轉換梁底部拉桿鋼筋不足：實配 As,prov = ${As_prov_bottom_mm2.toFixed(0)} mm² < STM 需求 As,tie = ${As_tie_req_mm2.toFixed(0)} mm²（DCR = ${tieUtilRatio.toFixed(6)} > 1.0，Cl. 6.9.3.4 Eq. 6.81）。`
    );
    warningsEn.push(
      `[${governingCaseIds.tie}] Transfer beam STM tie steel insufficient: As,prov = ${As_prov_bottom_mm2.toFixed(0)} mm2 < As,tie = ${As_tie_req_mm2.toFixed(0)} mm2 (DCR = ${tieUtilRatio.toFixed(6)} > 1.0, Cl. 6.9.3.4 Eq. 6.81).`
    );
  }
  if (strutUtilRatio > 1.0) {
    warnings.push(
      `[${governingCaseIds.strut}] 轉換梁${governingStrutSide === 'right' ? '右側' : '左側'}斜壓桿混凝土壓應力超限：σ_strut = ${sigmaStrutMPa.toFixed(2)} MPa > f_ce = 0.32 m f_cu = ${fceStrutMPa.toFixed(2)} MPa（Cl. 6.9.3.1 Eq. 6.74）。`
    );
    warningsEn.push(
      `[${governingCaseIds.strut}] Transfer beam ${governingStrutSide} diagonal strut stress exceeds Cl. 6.9.3.1 Eq. 6.74: ${sigmaStrutMPa.toFixed(2)} > ${fceStrutMPa.toFixed(2)} MPa.`
    );
  }
  if (topBearingUtilRatio > 1.0) {
    warnings.push(
      `[${governingCaseIds.topBearing}] 上層轉換柱底承壓應力超限（Pd = ${Pd_col_kN.toFixed(1)} kN）：σ_b,top = ${sigmaNodeTopCCC_MPa.toFixed(2)} MPa > f_cb = 0.40 m f_cu = ${fcbBedded_MPa.toFixed(2)} MPa（C-C-C 限值 ${fceNodeCCC_MPa.toFixed(2)} MPa，Eq. 6.75/6.79）。`
    );
    warningsEn.push(
      `[${governingCaseIds.topBearing}] Upper transferred column bearing exceeds Cl. 6.9.3.3 Eq. 6.79 (Pd = ${Pd_col_kN.toFixed(1)} kN): ${sigmaNodeTopCCC_MPa.toFixed(2)} > ${fcbBedded_MPa.toFixed(2)} MPa (CCC limit ${fceNodeCCC_MPa.toFixed(2)} MPa).`
    );
  }
  if (supBearingUtilRatio > 1.0) {
    warnings.push(
      `[${governingCaseIds.supBearing}] 支座 C-C-T 節點壓應力超限：σ_sup = ${sigmaNodeSupCCT_MPa.toFixed(2)} MPa > f_ce = 0.40 m f_cu = ${fceNodeCCT_MPa.toFixed(2)} MPa（Cl. 6.9.3.2 Eq. 6.76）。`
    );
    warningsEn.push(
      `[${governingCaseIds.supBearing}] Support C-C-T node stress exceeds Cl. 6.9.3.2 Eq. 6.76: ${sigmaNodeSupCCT_MPa.toFixed(2)} > ${fceNodeCCT_MPa.toFixed(2)} MPa.`
    );
  }
  if (!thetaWithin25To60) {
    warnings.push(
      `轉換梁斜壓桿傾角 θ_L = ${thetaLeftDeg.toFixed(1)}° / θ_R = ${thetaRightDeg.toFixed(1)}° 超出屋宇署 Cl. 6.9.2（2024 年 4 月修訂）範圍 25° ≤ θ ≤ 60°。`
    );
    warningsEn.push(
      `Strut angle theta_L = ${thetaLeftDeg.toFixed(1)} / theta_R = ${thetaRightDeg.toFixed(1)} deg outside HK BD Cl. 6.9.2 (Apr 2024 Amend.) range 25..60 deg.`
    );
  }
  if (!webSteelOk) {
    warnings.push(
      `轉換梁腹板正交腰筋率不足：ρ_web = ${webRhoProvidedPct.toFixed(3)}% < 0.25%（Cl. 6.9.3.5 最低要求）。`
    );
    warningsEn.push(
      `Transfer beam orthogonal web steel ratio ${webRhoProvidedPct.toFixed(3)}% < 0.25% minimum (Cl. 6.9.3.5).`
    );
  }
  if (linkSpacing_mm > ductilityMaxLinkSpacingMm) {
    warnings.push(
      `延性箍筋間距提示：轉換梁關鍵區抗剪箍筋間距建議 ≤ min(150 mm, 8 d_b) = ${ductilityMaxLinkSpacingMm} mm（Cl. 9.9.1.3(b)，2023 年 6 月修訂）。`
    );
    warningsEn.push(
      `Ductility confinement note: link spacing in critical zones should be <= min(150 mm, 8 db) = ${ductilityMaxLinkSpacingMm} mm (Cl. 9.9.1.3(b), Jun 2023 Amend.).`
    );
  }
  if (cyUp > b) {
    warnings.push(
      `上層轉換柱寬度 cy (${cyUp} mm) 大於轉換梁寬 bw (${b} mm)，承壓計算已保守截斷至 bw = ${b} mm；請覆核柱突出翼緣傳力詳圖。`
    );
    warningsEn.push(
      `Upper column width cy (${cyUp} mm) exceeds beam width bw (${b} mm); bearing width capped at bw = ${b} mm.`
    );
  }

  warnings.push(
    `轉換梁範圍聲明（NOT ASSESSED）：本模組只核對局部試定 STM 壓桿／承壓／拉桿面積／腹板配筋率及短剪跨檢核（局部結果：${localCheckStatus}），未評估 Cl. 5.5(g) 實際側移、Fig. 6.21 塑性節點幾何及 Cl. 8.4/Fig. 6.25 錨固，整體不發出全局 PASS。`
  );
  warningsEn.push(
    `Transfer beam scope notice (NOT ASSESSED): only local trial STM strut/bearing/tie-area/web-ratio/short-shear checks are evaluated (local status: ${localCheckStatus}); Cl. 5.5(g) actual drift, Fig. 6.21 nodal geometry, and Cl. 8.4/Fig. 6.25 anchorage are unassessed, so no global PASS is issued.`
  );

  const govThetaDeg = governingStrutSide === 'right' ? thetaRightDeg : thetaLeftDeg;
  const govCs_kN = governingStrutSide === 'right' ? Cs_right_kN : Cs_left_kN;

  const steps: TraceableStep[] = [
    {
      stepId: 'beam.transfer.regime',
      category: 'LOAD',
      title: '轉換梁跨高比判別與壓拉桿傾角檢核（Cl. 5.2.1.1 & Cl. 6.9.2）',
      titleEn: 'Transfer Beam Span/Depth Classification & Trial STM Angle (Cl. 5.2.1.1 & Cl. 6.9.2)',
      symbol: 'L/h, l_0/h, θ',
      value: `${spanOverH.toFixed(2)} · ${l0OverH.toFixed(2)} · ${thetaLeftDeg.toFixed(1)}°/${thetaRightDeg.toFixed(1)}°`,
      unit: isDeepBeam ? 'DEEP / D-REGION' : 'FLEXURAL',
      formulaKind: 'numerical',
      sourcePages: [36, 43],
      formulaLatex: String.raw`\text{Cl. 5.2.1.1(a): }\frac{L}{h} < ${deepBeamLimit.toFixed(1)}\;(\text{深梁}),\quad a_v = x_p - \frac{w_s + c_x}{2},\quad z_{\text{stm,trial}} = \min(0.85d, 0.72L),\quad 25^\circ \le \theta_{L,R} \le 60^\circ`,
      substitutionLatex: String.raw`\frac{L}{h} = \frac{${L_mm.toFixed(0)}}{${h.toFixed(0)}} = ${spanOverH.toFixed(2)},\; \frac{l_0}{h} = ${l0OverH.toFixed(2)},\; \frac{a_{v,\min}}{d} = ${avOverD.toFixed(2)},\; \theta_L = ${thetaLeftDeg.toFixed(1)}^\circ,\; \theta_R = ${thetaRightDeg.toFixed(1)}^\circ`,
      workingGroups: [
        {
          id: 'tb-geom',
          title: '① 有效跨高比 L/h（Cl. 5.2.1.1(a)）、淨跨 l₀/h 與淨剪跨 a_v/d',
          lines: [
            String.raw`L/h = ${L_mm.toFixed(0)} / ${h.toFixed(0)} = ${spanOverH.toFixed(3)}\;(\text{Cl. 5.2.1.1(a) 門檻 } < ${deepBeamLimit.toFixed(1)}:\; ${isDeepBeamCl5211 ? '\\text{Deep Beam}' : '\\text{Normal-Proportion + D-Region}'}),`,
            String.raw`l_0 = L - w_s = ${L_mm.toFixed(0)} - ${wsSup.toFixed(0)} = ${clearSpanMm.toFixed(0)}\text{ mm},\quad l_0/h = ${l0OverH.toFixed(3)}`,
            String.raw`a_{v,L} = ${avLeftMm.toFixed(0)}\text{ mm},\quad a_{v,R} = ${avRightMm.toFixed(0)}\text{ mm},\quad a_{v,\min}/d = ${avOverD.toFixed(3)}`,
          ],
        },
        {
          id: 'tb-angle',
          title: '② 試定壓拉桿內力臂與傾角（Cl. 6.9.2 2024 年 4 月修訂 PDF p.6）',
          lines: [
            String.raw`z_{\text{stm,trial}} = \min(0.85 \times ${d_mm.toFixed(1)},\; 0.72 \times ${L_mm.toFixed(0)}) = ${zStmMm.toFixed(1)}\text{ mm}\;(\text{軟體試定幾何，非規範公式})`,
            String.raw`\theta_L = \arctan(${zStmMm.toFixed(1)} / ${xpMm.toFixed(0)}) = ${thetaLeftDeg.toFixed(2)}^\circ,\quad \theta_R = \arctan(${zStmMm.toFixed(1)} / ${(L_mm - xpMm).toFixed(0)}) = ${thetaRightDeg.toFixed(2)}^\circ`,
          ],
        },
      ],
      status: upliftBlocked ? 'BLOCKED' : !thetaWithin25To60 ? (isDeepBeam ? 'FAIL' : 'WARN') : 'PASS',
      note: `Cl. 5.2.1.1(a)（印刷 p.36／PDF p.50）以總跨高比 L/h < ${deepBeamLimit.toFixed(1)} 界定深梁；短剪跨 a_v/d ≤ 2.0 亦屬 D 區而須執行 Cl. 6.9 STM。另 Cl. 5.5(g) 限值 Hs/700 = ${lateralDriftLimitMm.toFixed(1)} mm 僅供參考，實際側移未評估。`,
      noteEn: `Cl. 5.2.1.1(a) (printed p.36 / PDF p.50) defines deep beam by span/h < ${deepBeamLimit.toFixed(1)}; short shear span av/d <= 2.0 also triggers Cl. 6.9 D-region STM. Cl. 5.5(g) Hs/700 = ${lateralDriftLimitMm.toFixed(1)} mm limit only; actual drift is unassessed.`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 5.2.1.1(a), Cl. 5.5(g), Cl. 6.1.2.1(a) & Cl. 6.9.2',
        6,
        undefined,
        'Fig. 6.21 – 6.22 (Apr 2024 Amend. p. 5–6)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.stm_strut_nodes',
      category: 'AXIAL',
      title: '逐工況壓拉桿雙側斜壓桿與 C-C-C / C-C-T 節點壓應力（Eq. 6.74–6.79）',
      titleEn: 'Coexistent Multi-Case STM Both Struts & Node Bearing (Eq. 6.74–6.79)',
      symbol: 'σ_s / f_ce · σ_b / f_cb',
      value: `${sigmaStrutMPa.toFixed(2)}/${fceStrutMPa.toFixed(2)} · ${sigmaNodeTopCCC_MPa.toFixed(2)}/${fcbBedded_MPa.toFixed(2)}`,
      unit: 'MPa',
      formulaKind: 'numerical',
      formulaLatex: String.raw`f_{ce,\text{strut}} = 0.32 m f_{cu}\;(\text{Eq. 6.74}),\quad f_{ce,\text{CCC}} = 0.45 m f_{cu}\;(\text{Eq. 6.75}),\quad f_{ce,\text{CCT}} = f_{cb} = 0.40 m f_{cu}\;(\text{Eq. 6.76/6.79})`,
      substitutionLatex: String.raw`\text{Gov }[${governingCaseIds.strut}]\; \sigma_{\text{strut},${governingStrutSide === 'right' ? 'R' : 'L'}} = \frac{${govCs_kN.toFixed(1)}\times 10^3}{${b}\times ${wStrutMm.toFixed(1)}} = ${sigmaStrutMPa.toFixed(2)} \le ${fceStrutMPa.toFixed(2)}\text{ MPa};\; [${governingCaseIds.topBearing}]\; \sigma_{b,\text{top}} = ${sigmaNodeTopCCC_MPa.toFixed(2)} \text{ vs } ${fcbBedded_MPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tb-strut',
          title: `① 雙側斜壓桿逐工況檢核（控制工況 ${governingCaseIds.strut}，控制側：${governingStrutSide === 'right' ? '右側 R' : '左側 L'}，Eq. 6.74，m = 1.0）`,
          lines: [
            String.raw`[${governingCaseIds.strut}]\; R_L = ${R_left_kN.toFixed(2)}\text{ kN},\; R_R = ${R_right_kN.toFixed(2)}\text{ kN} \Rightarrow C_{s,L} = ${Cs_left_kN.toFixed(2)}\text{ kN},\; C_{s,R} = ${Cs_right_kN.toFixed(2)}\text{ kN}`,
            String.raw`w_{s,L} = ${wsSup}\sin(${thetaLeftDeg.toFixed(2)}^\circ)+${wtNodeMm.toFixed(0)}\cos(${thetaLeftDeg.toFixed(2)}^\circ) = ${wStrutLeftMm.toFixed(2)}\text{ mm} \Rightarrow \sigma_{s,L} = ${sigmaStrutLeftMPa.toFixed(4)}\text{ MPa}\;(\text{DCR } ${strutUtilLeft.toFixed(4)})`,
            String.raw`w_{s,R} = ${wsSup}\sin(${thetaRightDeg.toFixed(2)}^\circ)+${wtNodeMm.toFixed(0)}\cos(${thetaRightDeg.toFixed(2)}^\circ) = ${wStrutRightMm.toFixed(2)}\text{ mm} \Rightarrow \sigma_{s,R} = ${sigmaStrutRightMPa.toFixed(4)}\text{ MPa}\;(\text{DCR } ${strutUtilRight.toFixed(4)})`,
            String.raw`\sigma_{\text{strut,gov}} = \max(\sigma_{s,L}, \sigma_{s,R}) = ${sigmaStrutMPa.toFixed(4)}\text{ MPa}\;(\theta = ${govThetaDeg.toFixed(2)}^\circ) \text{ vs } f_{ce} = ${fceStrutMPa.toFixed(2)}\text{ MPa}`,
          ],
        },
        {
          id: 'tb-nodes',
          title: `② 同工況上層轉換柱承壓（${governingCaseIds.topBearing}，Eq. 6.75/6.79）與支座 C-C-T 節點（${governingCaseIds.supBearing}，Eq. 6.76）`,
          lines: [
            String.raw`[${governingCaseIds.topBearing}]\; P_d = ${Pd_col_kN.toFixed(2)}\text{ kN} \Rightarrow \sigma_{b,\text{top}} = \frac{${Pd_col_kN.toFixed(2)}\times 10^3}{${cxUp}\times ${effTopBearingWidthMm}} = ${sigmaNodeTopCCC_MPa.toFixed(2)}\text{ MPa} \text{ vs } f_{cb} = ${fcbBedded_MPa.toFixed(2)}\text{ MPa}\;(f_{ce,\text{CCC}} = ${fceNodeCCC_MPa.toFixed(2)}\text{ MPa})`,
            String.raw`[${governingCaseIds.supBearing}]\; \sigma_{\text{sup,CCT}} = \frac{${Math.max(Math.max(govSupCase.R_left_kN, 0), Math.max(govSupCase.R_right_kN, 0)).toFixed(2)}\times 10^3}{${wsSup}\times ${b}} = ${sigmaNodeSupCCT_MPa.toFixed(2)}\text{ MPa} \text{ vs } f_{ce,\text{CCT}} = ${fceNodeCCT_MPa.toFixed(2)}\text{ MPa}`,
          ],
        },
      ],
      status: upliftBlocked
        ? 'BLOCKED'
        : strutUtilRatio > 1.0 || topBearingUtilRatio > 1.0 || supBearingUtilRatio > 1.0
        ? 'FAIL'
        : 'PASS',
      note: `所有啟用工況均按同工況 P_d、w_d 及支座反力逐一包絡（與工況排列次序無關），並同時比較左右兩側壓桿應力 σ_s,L 與 σ_s,R。約束係數保守取 m = 1.00；整澆承壓採用 Eq. 6.79 (0.40 fcu)。`,
      noteEn: `Every enabled load case is evaluated with coexistent Pd, wd, and support reactions (order-invariant across permutations), checking both left and right strut stresses. Conservative m = 1.00; bedded bearing Eq. 6.79 (0.40 fcu).`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 6.9.3.1, Cl. 6.9.3.2 & Cl. 6.9.3.3',
        7,
        'Eq. 6.74 – 6.79',
        'Fig. 6.23 – 6.24 (Apr 2024 Amend. p. 7–9)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.stm_tie_web',
      category: 'FLEXURE',
      title: '底部拉桿鋼筋（Eq. 6.81）與腹板 0.25% 正交防裂腰筋（Cl. 6.9.3.5）',
      titleEn: 'STM Bottom Tension Tie (Eq. 6.81) & 0.25% Orthogonal Web Steel (Cl. 6.9.3.5)',
      symbol: 'A_{s,tie}',
      value: `${As_tie_req_mm2.toFixed(0)} / ${As_prov_bottom_mm2.toFixed(0)}`,
      unit: 'mm²',
      formulaLatex: String.raw`T_{\text{tie}} = \max\!\left(\frac{M_{\max}}{z_{\text{stm}}},\frac{P_d x_p (L-x_p)}{L z_{\text{stm}}}\right),\quad A_{s,\text{tie}} = \frac{T_{\text{tie}}}{0.87 f_y}\;(\text{Eq. 6.81}),\quad \rho_{\text{web}} \ge 0.25\%`,
      substitutionLatex: String.raw`[${governingCaseIds.tie}]\; T_{\text{tie}} = ${T_tie_kN.toFixed(2)}\text{ kN} \Rightarrow A_{s,\text{tie}} = ${As_tie_req_mm2.toFixed(1)}\text{ mm}^2 \text{ vs } A_{s,\text{prov}} = ${As_prov_bottom_mm2.toFixed(1)}\text{ mm}^2\;(\text{DCR } ${tieUtilRatio.toFixed(6)}),\; \rho_{\text{web}} = ${webRhoProvidedPct.toFixed(3)}\%`,
      workingGroups: [
        {
          id: 'tb-tie',
          title: `① 壓拉桿底部受拉筋需求與嚴格比較（控制工況 ${governingCaseIds.tie}，Eq. 6.81）`,
          lines: [
            String.raw`T_{\text{tie}} = ${T_tie_kN.toFixed(2)}\text{ kN},\quad A_{s,\text{tie,req}} = \frac{${T_tie_kN.toFixed(2)}\times 10^3}{0.87 \times ${effectiveFy}} = ${As_tie_req_mm2.toFixed(2)}\text{ mm}^2`,
            String.raw`A_{s,\text{prov}} = ${As_prov_bottom_mm2.toFixed(2)}\text{ mm}^2 \Rightarrow \text{DCR}_{\text{tie}} = ${tieUtilRatio.toFixed(6)}\;(\text{嚴格判據 } \le 1.000000)`,
          ],
        },
        {
          id: 'tb-web',
          title: '② 腹板雙面正交防裂腰筋（Cl. 6.9.3.5 ≥ 0.25%，2024 年 4 月修訂 PDF p.11）',
          lines: [
            String.raw`\text{Web Mesh: 2 faces }\varnothing${webBarDia}\text{@}${webSpacing}\text{ mm} \Rightarrow \rho_{\text{web}} = \frac{2 \times ${webBarAreaMm2.toFixed(1)}}{${b}\times ${webSpacing}} = ${webRhoProvidedPct.toFixed(3)}\% \text{ vs } 0.250\%`,
          ],
        },
      ],
      status: tieUtilRatio > 1.0 || !webSteelOk ? 'FAIL' : 'PASS',
      note: `採嚴格原值比較（無 1e-6 容差平移）。依 Cl. 6.9.3.4(b)–(c) Fig. 6.25，底部拉桿主筋必須於節點深度均勻排布並延伸至支座節點外完成 Cl. 8.4 全錨固（本模組未核對實際錨固長度）。`,
      noteEn: `Strict raw comparison (zero 1e-6 threshold padding). Cl. 6.9.3.4(b)-(c) / Fig. 6.25 uniform tie distribution and Cl. 8.4 anchorage beyond support nodes are not verified by this module.`,
      copSource: makeTransferCopRef(
        'Section 6 — Strut-and-Tie Ties & Detailing (Apr 2024 Amend.)',
        'Cl. 6.9.3.4 & Cl. 6.9.3.5',
        9,
        'Eq. 6.81',
        'Fig. 6.25 (p. 9–10) & Cl. 6.9.3.5 (p. 11)',
        true
      ),
    },
    {
      stepId: 'beam.transfer.short_shear',
      category: 'SHEAR',
      title: '短剪跨近支座增強抗剪與延性箍筋檢核（Cl. 6.1.2.5(g) & Cl. 9.9.1.3(b)）',
      titleEn: 'Short-Shear-Span Enhancement (Cl. 6.1.2.5(g)) & Ductility Links (Cl. 9.9.1.3(b))',
      symbol: 'v / v_{c,enh}',
      value: `${vSupportMPa.toFixed(2)} / ${vcEnhancedMPa.toFixed(2)}`,
      unit: 'MPa',
      sourcePages: [48, 51, 146],
      formulaLatex: String.raw`v_{c,\text{enh}} = \begin{cases} v_c \cdot \dfrac{2d}{a_v} & a_v < 2d \\ v_c & a_v \ge 2d \end{cases},\quad v = \frac{V}{b_w d} \le \min(0.8\sqrt{f_{cu}}, 7.0)\;(\text{Eq. 6.19})`,
      substitutionLatex: String.raw`[${governingCaseIds.shear}]\; a_{v,\min} = ${avMinMm.toFixed(0)}\text{ mm},\; v = ${vSupportMPa.toFixed(2)} \text{ vs } v_{\max} = ${vMaxEq619MPa.toFixed(2)}\text{ MPa},\; v_{c,\text{enh}} = ${vcEnhancedMPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tb-enh-shear',
          title: `① Cl. 6.1.2.5(g) 近支座抗剪增強與 Eq. 6.19 上限（控制工況 ${governingCaseIds.shear}）`,
          lines: [
            String.raw`v_c = ${vc_base_MPa.toFixed(3)}\text{ MPa},\quad \frac{2d}{a_{v,\min}} = ${(2 * d_mm / avMinMm).toFixed(3)} \Rightarrow v_{c,\text{enh}} = ${vcEnhancedMPa.toFixed(3)}\text{ MPa}`,
            String.raw`v_{\text{sup}} = ${vSupportMPa.toFixed(3)}\text{ MPa} \text{ vs } v_{\max} = \min(0.8\sqrt{${fcu}}, 7.0) = ${vMaxEq619MPa.toFixed(3)}\text{ MPa}`,
          ],
        },
        {
          id: 'tb-ductility',
          title: '② Cl. 9.9.1.3(b) 關鍵區延性箍筋間距（2023 年 6 月修訂）',
          lines: [
            String.raw`s_{v,\text{ductility}} \le \min(150\text{ mm},\; 8 d_b) = ${ductilityMaxLinkSpacingMm}\text{ mm}\quad(\text{現配 } s_v = ${linkSpacing_mm.toFixed(0)}\text{ mm})`,
          ],
        },
      ],
      status:
        vSupportMPa > vMaxEq619MPa
          ? 'FAIL'
          : linkSpacing_mm > ductilityMaxLinkSpacingMm
          ? 'WARN'
          : 'PASS',
      note: `短剪跨抗剪增強（Cl. 6.1.2.5(g)，印刷 p.51／PDF p.65）僅於底筋通過潛在斜裂面後滿足至少 d 延伸或等效錨固時有效；任何情況下支座面剪應力不得超過 Eq. 6.19 上限 ${vMaxEq619MPa.toFixed(2)} MPa。`,
      noteEn: `Short-shear-span enhancement (Cl. 6.1.2.5(g), printed p.51 / PDF p.65) requires tension steel anchored >= d past inclined crack; support stress must never exceed Eq. 6.19 limit ${vMaxEq619MPa.toFixed(2)} MPa.`,
      copSource: makeTransferCopRef(
        'Section 6 & 9 — Shear Enhancement & Ductility',
        'Cl. 6.1.2.5(g)–(h) & Cl. 9.9.1.3(b)',
        65,
        'Eq. 6.19 – 6.20',
        'Fig. 6.3 (printed p.51) & Fig. 9.7 (printed p.148)',
        false
      ),
    },
    {
      stepId: 'beam.transfer.scope_gate',
      category: 'DETAILING',
      title: '轉換梁全局判定邊界與未評估項目（P0 誠實聲明）',
      titleEn: 'Transfer Beam Global Scope Gate & Unassessed Items (P0 Honesty Gate)',
      symbol: 'Verdict',
      value: globalVerdict === 'NOT_ASSESSED' ? `LOCAL ${localCheckStatus} · GLOBAL NOT ASSESSED` : globalVerdict,
      unit: '-',
      formulaKind: 'numerical',
      sourcePages: [43],
      formulaLatex: String.raw`\text{Global Verdict} = \begin{cases} \text{FAIL} & \text{if any required local check fails} \\ \text{BLOCKED} & \text{if support uplift / invalid geometry} \\ \text{NOT\_ASSESSED} & \text{otherwise (global drift, nodes \& anchorage outside scope)} \end{cases}`,
      substitutionLatex: String.raw`\text{Local checks} = \text{${localCheckStatus}},\quad \text{Global verdict} = \text{${globalVerdict.replace('_', '\\_')}}`,
      status: globalVerdict,
      note: `未由本工具驗證而須由 RSE 另行覆核項目：${unassessedItems.join('；')}。`,
      noteEn: `Items outside this solver requiring independent RSE verification: ${unassessedItemsEn.join('; ')}.`,
      copSource: makeTransferCopRef(
        'Section 5 & 6 — Transfer Structures & STM Scope',
        'Cl. 5.5(a)–(i), Cl. 6.9.2 & Cl. 8.4',
        57,
        undefined,
        'Cl. 5.5 (printed p.43 / PDF p.57)',
        false
      ),
    },
  ];

  const governingReactions_kN = caseReactionsMap.get(govStrutCase.caseId) ?? reactions_kN;

  return {
    result: {
      applicable: true,
      regime,
      clearSpanMm,
      spanOverH,
      l0OverH,
      deepBeamLimit,
      isDeepBeam,
      isDeepBeamCl5211,
      avLeftMm,
      avRightMm,
      avMinMm,
      avOverD,
      zStmMm,
      thetaLeftDeg,
      thetaRightDeg,
      thetaGoverningDeg,
      thetaWithin25To60,
      Pd_col_kN,
      R_left_kN,
      R_right_kN,
      Cs_left_kN,
      Cs_right_kN,
      Cs_max_kN,
      T_tie_kN,
      As_tie_req_mm2,
      As_tie_prov_mm2: As_prov_bottom_mm2,
      tieUtilRatio,
      confinementFactorM,
      wStrutMm,
      wStrutLeftMm,
      wStrutRightMm,
      sigmaStrutMPa,
      sigmaStrutLeftMPa,
      sigmaStrutRightMPa,
      fceStrutMPa,
      strutUtilRatio,
      strutUtilLeft,
      strutUtilRight,
      governingStrutSide,
      sigmaNodeTopCCC_MPa,
      fceNodeCCC_MPa,
      fcbBedded_MPa,
      topBearingUtilRatio,
      sigmaNodeSupCCT_MPa,
      fceNodeCCT_MPa,
      supBearingUtilRatio,
      governingCaseIds,
      caseResults,
      shortShearSpanApplicable,
      vcBaseMPa: vc_base_MPa,
      vcEnhancedMPa,
      vSupportMPa,
      vMaxEq619MPa,
      webRhoProvidedPct,
      webRhoMinPct,
      webSteelOk,
      ductilityMaxLinkSpacingMm,
      lateralDriftLimitMm,
      localCheckStatus,
      globalVerdict,
      unassessedItems,
      unassessedItemsEn,
      status,
    },
    steps,
    warnings,
    warningsEn,
    governingReactions_kN,
  };
}
