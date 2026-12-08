import type { CopSourceRef, TraceableStep } from '../types/structural';
import type {
  PunchingCheckResult,
  SlabInputs,
  SlabStripDesign,
  TransferPlatePunchingZone,
  TransferSlabResult,
} from '../types/slab';
import { CONCRETE_UNIT_WEIGHT_KN_M3, barAreaMm2, gradeToFy, gradeToPrefix } from './beamSolver';

const HKCP_2024_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf';
const HKCP_2020_URL =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';

function makeTpCopRef(
  section: string,
  clause: string,
  pdfPage: number,
  equationNo?: string,
  tableOrFigure?: string,
  isApr2024Amend = false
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
  };
}

function getKPrime(fcu: number): number {
  if (fcu <= 45) return 0.156;
  if (fcu <= 70) return 0.12;
  return 0.094;
}

function getStressBlockAlpha(fcu: number): number {
  if (fcu <= 45) return 0.45;
  if (fcu <= 70) return 0.4;
  return 0.36;
}

function calcTable63Vc(AsEffMm2PerM: number, dMm: number, fcu: number, withMinimumLinks: boolean): number {
  const rho = Math.min(3.0, Math.max(0.15, (100 * AsEffMm2PerM) / (1000 * Math.max(dMm, 1))));
  const kdRaw = Math.pow(400 / Math.max(dMm, 1), 0.25);
  const kd = withMinimumLinks ? Math.max(1.0, kdRaw) : Math.max(0.67, kdRaw);
  const fcuCap = Math.min(fcu, 80); // HKCP-2020 Table 6.3 Note 3: fcu <= 80 MPa
  const kf = fcuCap > 25 ? Math.pow(fcuCap / 25, 1 / 3) : 1.0;
  return (0.79 / 1.25) * Math.pow(rho, 1 / 3) * kd * kf;
}

function calcVrMPa(fcu: number): number {
  if (fcu <= 40) return 0.4;
  return 0.4 * Math.pow(Math.min(fcu, 80) / 40, 2 / 3);
}

function designTransferPlateStrip(params: {
  id: string;
  label: string;
  labelEn: string;
  momentKNmPerM: number;
  dEffMm: number;
  hMm: number;
  fcu: number;
  fy: number;
  AsMinMm2PerM: number;
  AsProvMm2PerM: number;
  barLabel: string;
}): SlabStripDesign {
  const { id, label, labelEn, momentKNmPerM, dEffMm, fcu, fy, AsMinMm2PerM, AsProvMm2PerM, barLabel } =
    params;
  const M = Math.abs(momentKNmPerM);
  const b = 1000;
  const K = (M * 1e6) / (fcu * b * dEffMm * dEffMm);
  const Kprime = getKPrime(fcu);
  const alpha = getStressBlockAlpha(fcu);

  const Kclamped = Math.min(K, Kprime);
  const disc = Math.max(0, 0.25 - Kclamped / 0.9);
  const zMm = dEffMm * Math.min(0.95, 0.5 + Math.sqrt(disc));
  const xMm = (dEffMm - zMm) / alpha;

  let AsReqFlex = M > 0 ? (M * 1e6) / (0.87 * fy * Math.max(zMm, 1)) : 0;
  if (K > Kprime) {
    const Mprime = Kprime * fcu * b * dEffMm * dEffMm;
    const zPrime = dEffMm * Math.min(0.95, 0.5 + Math.sqrt(Math.max(0, 0.25 - Kprime / 0.9)));
    const As1 = Mprime / (0.87 * fy * zPrime);
    const dPrime = Math.min(0.15 * dEffMm, 180);
    const As2 = (M * 1e6 - Mprime) / (0.87 * fy * Math.max(dEffMm - dPrime, 100));
    AsReqFlex = As1 + As2;
  }

  const AsReqMm2PerM = Math.max(AsReqFlex, AsMinMm2PerM);
  const utilRatio = AsProvMm2PerM > 0 ? AsReqMm2PerM / AsProvMm2PerM : 99;
  let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (K > Kprime || utilRatio > 1.0 + 1e-6) {
    status = 'FAIL';
  } else if (utilRatio > 0.92) {
    status = 'WARN';
  }

  return {
    id,
    label,
    labelEn,
    momentKNmPerM: M,
    widthMm: 1000,
    dEffMm,
    K,
    Kprime,
    zMm,
    xMm,
    AsReqMm2PerM,
    AsMinMm2PerM,
    AsProvMm2PerM,
    barLabel,
    utilRatio,
    status,
  };
}

function evalPunchingZone(params: {
  zoneLabel: string;
  zoneLabelEn: string;
  cxMm: number;
  cyMm: number;
  Vt_kN: number;
  betaFactor: number;
  dAvgMm: number;
  fcu: number;
  fyv: number;
  AsEffMm2PerM: number;
}): TransferPlatePunchingZone {
  const { zoneLabel, zoneLabelEn, cxMm, cyMm, Vt_kN, betaFactor, dAvgMm, fcu, fyv, AsEffMm2PerM } =
    params;
  const Veff_kN = betaFactor * Vt_kN;
  const vMaxLimitMPa = Math.min(0.8 * Math.sqrt(fcu), 7.0); // Eq. 6.42
  const u0Mm = 2 * (cxMm + cyMm);
  const v0FaceMPa = (Veff_kN * 1000) / (u0Mm * dAvgMm);
  const u1Mm = u0Mm + 12 * dAvgMm; // 1.5d rectangular control perimeter (Cl. 6.1.5.7)
  const v1MPa = (Veff_kN * 1000) / (u1Mm * dAvgMm);
  const vcMPa = calcTable63Vc(AsEffMm2PerM, dAvgMm, fcu, false);
  const vcWithLinksMPa = calcTable63Vc(AsEffMm2PerM, dAvgMm, fcu, true);
  const vrMPa = calcVrMPa(fcu);
  const v1OverVc = v1MPa / Math.max(vcMPa, 0.01);

  const linksRequired = v1MPa > vcMPa;
  let sumAsvReqMm2 = 0;
  if (linksRequired) {
    // Eq. 6.44 & Eq. 6.45 with HKCP-2020 vr floor
    if (v1MPa <= 1.6 * vcWithLinksMPa) {
      sumAsvReqMm2 = Math.max(v1MPa - vcWithLinksMPa, vrMPa) * (u1Mm * dAvgMm) / (0.87 * fyv);
    } else {
      const stressTerm = 5 * (0.7 * v1MPa - vcWithLinksMPa);
      sumAsvReqMm2 = Math.max(stressTerm, vrMPa) * (u1Mm * dAvgMm) / (0.87 * fyv);
    }
  }

  let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (v0FaceMPa > vMaxLimitMPa + 1e-6 || v1MPa > 2.0 * vcWithLinksMPa + 1e-6) {
    status = 'FAIL';
  } else if (linksRequired) {
    status = 'WARN';
  }

  return {
    zoneLabel,
    zoneLabelEn,
    colWidthXmm: cxMm,
    colWidthYmm: cyMm,
    Vt_kN,
    betaFactor,
    Veff_kN,
    u0Mm,
    v0FaceMPa,
    vMaxLimitMPa,
    u1Mm,
    v1MPa,
    vcMPa,
    vcWithLinksMPa,
    v1OverVc,
    linksRequired,
    sumAsvReqMm2,
    status,
  };
}

export interface TransferSlabEvaluation {
  dxMm: number;
  dyMm: number;
  strips: SlabStripDesign[];
  punching: PunchingCheckResult;
  transferSlab: TransferSlabResult;
  steps: TraceableStep[];
  warnings: string[];
  warningsEn: string[];
  mainRebarLabelX: string;
  mainRebarLabelY: string;
  topRebarLabel: string;
}

/**
 * Hong Kong BD CoP for Structural Use of Concrete 2013 (2020 Ed. + Apr 2024 Amendment)
 * Transfer Slab / Transfer Plate Engine — Cl. 5.5, Cl. 6.1.5.2 / Table 6.10,
 * Cl. 6.1.5.6–6.1.5.7 Dual Punching Shear (Eq. 6.40–6.45), Cl. 6.9 3D Strut-and-Tie System
 * (Eq. 6.74–6.81), Table 9.1 Minimum Steel, and Cl. 7.2.4 Early Thermal Cracking.
 */
export function evaluateTransferSlab(inputs: SlabInputs): TransferSlabEvaluation {
  const lx = Math.max(inputs.lxM, 2.0);
  const ly = Math.max(inputs.lyM, 2.0);
  const h = Math.max(inputs.thicknessMm, 600);
  const cover = Math.max(inputs.coverMm, 35);
  const fcu = inputs.fcu;
  const fy = gradeToFy(inputs.mainSteelGrade);
  const fyv = gradeToFy(inputs.linkSteelGrade);
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  const barLayers = Math.min(5, Math.max(1, Math.round(inputs.transferBarLayers ?? 2)));
  const layerPitchX = inputs.barDiaX + Math.max(inputs.barDiaX, 50);
  const yBarX = cover + inputs.barDiaX / 2 + ((barLayers - 1) / 2) * layerPitchX;
  const dxMm = Math.max(h - yBarX, 200);
  const dyMm = Math.max(dxMm - inputs.barDiaX, 180);
  const dAvgMm = (dxMm + dyMm) / 2;

  // Multi-layer provided steel per metre width
  const AsProvX = barLayers * (barAreaMm2(inputs.barDiaX) * (1000 / Math.max(inputs.barSpacingXmm, 50)));
  const AsProvY = barLayers * (barAreaMm2(inputs.barDiaY) * (1000 / Math.max(inputs.barSpacingYmm, 50)));
  const AsProvTop = barLayers * (barAreaMm2(inputs.topBarDia) * (1000 / Math.max(inputs.topBarSpacingMm, 50)));

  // Table 9.1 minimum reinforcement (HKCP-2020)
  const alphaMin = Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0);
  const rhoMinPct = 0.13 * alphaMin;
  const AsMinMm2PerM = (rhoMinPct / 100) * 1000 * h;

  // Loads (HK CoP DIL 2011 + HKCP-2020 Table 2.1)
  const plateSelfWeightKPa = inputs.includeSelfWeight ? (h / 1000) * CONCRETE_UNIT_WEIGHT_KN_M3 : 0;
  const gkTotalKPa = plateSelfWeightKPa + inputs.gkFinishesKPa;
  const qkKPa = inputs.qkImposedKPa;
  const wUlsKPa = 1.4 * gkTotalKPa + 1.6 * qkKPa;

  const N_up_Gk_kN = Math.max(inputs.transferUpperLoadGkKN ?? 6500, 0);
  const N_up_Qk_kN = Math.max(inputs.transferUpperLoadQkKN ?? 1800, 0);
  const N_up_ULS_kN = 1.4 * N_up_Gk_kN + 1.6 * N_up_Qk_kN;

  // Tributary ULS reaction per supporting podium column (internal continuous bay carries 1 bay plate + 1 transferred column)
  const V_lower_ULS_kN = N_up_ULS_kN + wUlsKPa * lx * ly;

  // Column dimensions
  const cxUp = Math.max(inputs.transferUpperColXmm ?? 900, 300);
  const cyUp = Math.max(inputs.transferUpperColYmm ?? 900, 300);
  const cxLow = Math.max(inputs.colWidthXmm, 400);
  const cyLow = Math.max(inputs.colWidthYmm, 400);
  const hcLowM = Math.min(cxLow, cyLow) / 1000;

  // Equivalent Frame + Concentrated Transferred Column Flexural Moments (Cl. 6.1.5.2 & Mechanics Superposition)
  const eccXm = Math.max(-0.35 * lx, Math.min(0.35 * lx, (inputs.transferEccXmm ?? 0) / 1000));
  const eccYm = Math.max(-0.35 * ly, Math.min(0.35 * ly, (inputs.transferEccYmm ?? 0) / 1000));
  const xpM = lx / 2 + eccXm;
  const ypM = ly / 2 + eccYm;

  const M0x_udl_kNm = (1 / 8) * (wUlsKPa * ly) * Math.pow(Math.max(lx - (2 / 3) * hcLowM, 0.5), 2);
  const M0y_udl_kNm = (1 / 8) * (wUlsKPa * lx) * Math.pow(Math.max(ly - (2 / 3) * hcLowM, 0.5), 2);

  // Two-way stiffness sharing for concentrated upper column load (clamped >= 0.30 each way for thick plate)
  const rawShareX = Math.pow(ly, 4) / (Math.pow(lx, 4) + Math.pow(ly, 4));
  const alphaLoadShareX = Math.max(0.3, Math.min(0.7, rawShareX));
  const alphaLoadShareY = 1 - alphaLoadShareX;

  const M0x_col_kNm = alphaLoadShareX * N_up_ULS_kN * ((xpM * (lx - xpM)) / lx);
  const M0y_col_kNm = alphaLoadShareY * N_up_ULS_kN * ((ypM * (ly - ypM)) / ly);

  const M0x_tot = M0x_udl_kNm + M0x_col_kNm;
  const M0y_tot = M0y_udl_kNm + M0y_col_kNm;

  const colStripWidthX = ly / 2;
  const colStripWidthY = lx / 2;

  // Split continuous bay total static moment: 55% hogging over lower support (75% col strip), 45% sagging under upper col (65% transfer band)
  const M_hog_X = (0.55 * M0x_tot * 0.75) / colStripWidthX;
  const M_sag_X = (0.45 * M0x_tot * 0.65) / colStripWidthX;
  const M_hog_Y = (0.55 * M0y_tot * 0.75) / colStripWidthY;
  const M_sag_Y = (0.45 * M0y_tot * 0.65) / colStripWidthY;

  const mainRebarLabelX = `${barLayers}L-${mainPrefix}${inputs.barDiaX}@${Math.round(inputs.barSpacingXmm)}`;
  const mainRebarLabelY = `${barLayers}L-${mainPrefix}${inputs.barDiaY}@${Math.round(inputs.barSpacingYmm)}`;
  const topRebarLabel = `${barLayers}L-${mainPrefix}${inputs.topBarDia}@${Math.round(inputs.topBarSpacingMm)} (${linkPrefix}${inputs.punchLinkDia})`;

  const strips: SlabStripDesign[] = [
    designTransferPlateStrip({
      id: 'tp-hog-x',
      label: 'X向支座柱帶負彎矩 (Top X)',
      labelEn: 'X-Dir Lower Column Strip Hogging (Top)',
      momentKNmPerM: M_hog_X,
      dEffMm: dxMm,
      hMm: h,
      fcu,
      fy,
      AsMinMm2PerM,
      AsProvMm2PerM: AsProvTop,
      barLabel: `${barLayers}L-${mainPrefix}${inputs.topBarDia}@${Math.round(inputs.topBarSpacingMm)}`,
    }),
    designTransferPlateStrip({
      id: 'tp-sag-x',
      label: 'X向上層轉換柱帶正彎矩 (Bot X)',
      labelEn: 'X-Dir Upper Transfer Band Sagging (Bot)',
      momentKNmPerM: M_sag_X,
      dEffMm: dxMm,
      hMm: h,
      fcu,
      fy,
      AsMinMm2PerM,
      AsProvMm2PerM: AsProvX,
      barLabel: mainRebarLabelX,
    }),
    designTransferPlateStrip({
      id: 'tp-hog-y',
      label: 'Y向支座柱帶負彎矩 (Top Y)',
      labelEn: 'Y-Dir Lower Column Strip Hogging (Top)',
      momentKNmPerM: M_hog_Y,
      dEffMm: dyMm,
      hMm: h,
      fcu,
      fy,
      AsMinMm2PerM,
      AsProvMm2PerM: AsProvTop,
      barLabel: `${barLayers}L-${mainPrefix}${inputs.topBarDia}@${Math.round(inputs.topBarSpacingMm)}`,
    }),
    designTransferPlateStrip({
      id: 'tp-sag-y',
      label: 'Y向上層轉換柱帶正彎矩 (Bot Y)',
      labelEn: 'Y-Dir Upper Transfer Band Sagging (Bot)',
      momentKNmPerM: M_sag_Y,
      dEffMm: dyMm,
      hMm: h,
      fcu,
      fy,
      AsMinMm2PerM,
      AsProvMm2PerM: AsProvY,
      barLabel: mainRebarLabelY,
    }),
  ];

  // Dual Punching Shear Verification (Cl. 6.1.5.6–6.1.5.7 Eq. 6.40–6.45)
  const betaFactor =
    inputs.columnLocation === 'corner' ? 1.25 : inputs.columnLocation === 'edge' ? 1.4 : 1.15;
  const AsEffBot = (AsProvX + AsProvY) / 2;

  const upperPunching = evalPunchingZone({
    zoneLabel: '上層轉換柱向下沖切（板底受拉）',
    zoneLabelEn: 'Upper Transferred Column Punching DOWN',
    cxMm: cxUp,
    cyMm: cyUp,
    Vt_kN: N_up_ULS_kN,
    betaFactor: 1.15,
    dAvgMm,
    fcu,
    fyv,
    AsEffMm2PerM: AsEffBot,
  });

  const lowerPunching = evalPunchingZone({
    zoneLabel: '下層支承柱向上沖切（板頂受拉）',
    zoneLabelEn: 'Lower Supporting Podium Column Punching UP',
    cxMm: cxLow,
    cyMm: cyLow,
    Vt_kN: V_lower_ULS_kN,
    betaFactor,
    dAvgMm,
    fcu,
    fyv,
    AsEffMm2PerM: AsProvTop,
  });

  const governingPunchingZone: 'upper' | 'lower' =
    Math.max(upperPunching.v0FaceMPa / upperPunching.vMaxLimitMPa, upperPunching.v1OverVc) >=
    Math.max(lowerPunching.v0FaceMPa / lowerPunching.vMaxLimitMPa, lowerPunching.v1OverVc)
      ? 'upper'
      : 'lower';
  const govPunch = governingPunchingZone === 'upper' ? upperPunching : lowerPunching;

  // Populate standard PunchingCheckResult using governing punching zone so KPI strip & 3D cones work seamlessly
  const vrMPa = calcVrMPa(fcu);
  const punching: PunchingCheckResult = {
    applicable: true,
    location: inputs.columnLocation,
    dEffMm: dAvgMm,
    hAtColMm: h,
    cxEffMm: govPunch.colWidthXmm,
    cyEffMm: govPunch.colWidthYmm,
    Vt_kN: govPunch.Vt_kN,
    Mt_kNm: 0,
    betaMomentFactor: govPunch.betaFactor,
    Veff_kN: govPunch.Veff_kN,
    vMaxFaceMPa: govPunch.v0FaceMPa,
    vMaxLimitMPa: govPunch.vMaxLimitMPa,
    vcMPa: govPunch.vcMPa,
    vrMPa,
    openingWithin6d: false,
    openingIgnoredSmall: false,
    openingAngleDeg: 0,
    perimeters: [
      {
        ringIndex: 0,
        distanceOverD: 0,
        distanceMm: 0,
        rectWidthXmm: govPunch.colWidthXmm,
        rectWidthYmm: govPunch.colWidthYmm,
        uGrossMm: govPunch.u0Mm,
        uOpeningDeductMm: 0,
        uEffMm: govPunch.u0Mm,
        vMPa: govPunch.v0FaceMPa,
        vcMPa: govPunch.vMaxLimitMPa,
        vOverVc: govPunch.v0FaceMPa / govPunch.vMaxLimitMPa,
        regime: govPunch.v0FaceMPa > govPunch.vMaxLimitMPa ? 'CRUSHING_FACE' : 'SAFE_NO_LINKS',
        sumAsvReqMm2: 0,
        numLegsSuggested: 0,
        status: govPunch.v0FaceMPa > govPunch.vMaxLimitMPa ? 'FAIL' : 'PASS',
      },
      {
        ringIndex: 1,
        distanceOverD: 1.5,
        distanceMm: 1.5 * dAvgMm,
        rectWidthXmm: govPunch.colWidthXmm + 3 * dAvgMm,
        rectWidthYmm: govPunch.colWidthYmm + 3 * dAvgMm,
        uGrossMm: govPunch.u1Mm,
        uOpeningDeductMm: 0,
        uEffMm: govPunch.u1Mm,
        vMPa: govPunch.v1MPa,
        vcMPa: govPunch.vcMPa,
        vOverVc: govPunch.v1OverVc,
        regime:
          govPunch.v1MPa <= govPunch.vcMPa
            ? 'SAFE_NO_LINKS'
            : govPunch.v1MPa > 2.0 * govPunch.vcWithLinksMPa
            ? 'OVER_2VC'
            : govPunch.v1MPa <= 1.6 * govPunch.vcWithLinksMPa
            ? 'EQ_6_44'
            : 'EQ_6_45',
        sumAsvReqMm2: govPunch.sumAsvReqMm2,
        numLegsSuggested:
          govPunch.sumAsvReqMm2 > 0
            ? Math.ceil(govPunch.sumAsvReqMm2 / Math.max(barAreaMm2(inputs.punchLinkDia), 1))
            : 0,
        status: govPunch.status,
      },
    ],
    linksRequired: upperPunching.linksRequired || lowerPunching.linksRequired,
    thicknessUnder200Block: false,
    over2VcFailure:
      upperPunching.v1MPa > 2 * upperPunching.vcWithLinksMPa ||
      lowerPunching.v1MPa > 2 * lowerPunching.vcWithLinksMPa,
    totalAsvReqMm2: upperPunching.sumAsvReqMm2 + lowerPunching.sumAsvReqMm2,
    outermostSafeDistMm: govPunch.linksRequired ? 2.25 * dAvgMm : 1.5 * dAvgMm,
    status:
      upperPunching.status === 'FAIL' || lowerPunching.status === 'FAIL'
        ? 'FAIL'
        : upperPunching.status === 'WARN' || lowerPunching.status === 'WARN'
        ? 'WARN'
        : 'PASS',
  };

  // Cl. 6.9 3D Strut-and-Tie Direct Load-Transfer Model (Apr 2024 Amendment)
  const defaultAhMm = Math.min(Math.round(0.35 * Math.min(lx, ly) * 1000), 3200);
  const ahOffsetMm = Math.max(inputs.transferStrutOffsetMm ?? defaultAhMm, 500);
  const zStmMm = 0.85 * dAvgMm;
  const thetaDeg = (Math.atan2(zStmMm, ahOffsetMm) * 180) / Math.PI;
  const thetaWithin25To60 = thetaDeg >= 25 && thetaDeg <= 60;

  const sinTheta = Math.max(Math.sin((thetaDeg * Math.PI) / 180), 0.15);
  const tanTheta = Math.max(Math.tan((thetaDeg * Math.PI) / 180), 0.15);
  // 4 symmetric inclined compression struts carrying N_up_ULS down to lower supporting columns
  const strutForceTotalKN = N_up_ULS_kN / sinTheta;
  const strutForcePerLegKN = strutForceTotalKN / 4;

  // Effective 3D strut cross-section width per leg (conservative m = 1.0)
  const wtNodeMm = Math.min(Math.max(2 * (h - dAvgMm), 200), 0.25 * h);
  const strutWidthMm = (cxUp / 2) * sinTheta + wtNodeMm * Math.cos((thetaDeg * Math.PI) / 180);
  const strutBreadthMm = Math.max(cyUp, 600);
  const sigmaStrutMPa = (strutForcePerLegKN * 1000) / (strutBreadthMm * Math.max(strutWidthMm, 1));

  const fceStrutMPa = 0.32 * fcu; // Eq. 6.74 (m = 1.0)
  const fceNodeCCCMPa = 0.45 * fcu; // Eq. 6.75
  const fceNodeCTTMPa = 0.32 * fcu; // Eq. 6.77 (two orthogonal bottom ties)
  const fcbBeddedMPa = 0.4 * fcu; // Eq. 6.79
  const strutUtilRatio = sigmaStrutMPa / Math.max(fceStrutMPa, 0.1);

  const sigmaBearUpperMPa = (N_up_ULS_kN * 1000) / (cxUp * cyUp);
  const sigmaBearLowerMPa = (V_lower_ULS_kN * 1000) / (cxLow * cyLow);

  // Horizontal bottom tie per metre width across transfer band (effective band width = min(ly/2, cyUp + 2*dAvg))
  const effTieBandM = Math.min(ly / 2, (cyUp + 2 * dAvgMm) / 1000);
  const totalHorizontalTieKN = (N_up_ULS_kN / 2) / tanTheta; // half goes left, half goes right across X or Y
  const tieForcePerM_kN = totalHorizontalTieKN / Math.max(effTieBandM, 1.0);
  const AsTieReqMm2PerM = (tieForcePerM_kN * 1000) / (0.87 * fy); // Eq. 6.81
  const AsProvBottomMm2PerM = Math.min(AsProvX, AsProvY);
  const tieUtilRatio = AsProvBottomMm2PerM > 0 ? AsTieReqMm2PerM / AsProvBottomMm2PerM : 99;

  // Cl. 6.9.3.5 Minimum orthogonal steel >= 0.25% (top + bottom combined across full plate depth h)
  const rhoProvidedBothFacesPct = ((AsProvBottomMm2PerM + AsProvTop) / (1000 * h)) * 100;
  const rhoStmMinPct = 0.25;
  const stmMinSteelOk = rhoProvidedBothFacesPct >= rhoStmMinPct - 1e-6;

  // Mass concrete thermal cracking & Cl. 5.5(g) lateral drift
  const isMassConcrete = h >= 1000;
  const storeyBelowM = Math.max(inputs.transferStoreyHeightBelowM ?? 6.0, 2.5);
  const lateralDriftLimitMm = (storeyBelowM * 1000) / 700;

  const warnings: string[] = [];
  const warningsEn: string[] = [];

  const failFlags = [
    upperPunching.status === 'FAIL',
    lowerPunching.status === 'FAIL',
    strutUtilRatio > 1.0 + 1e-6,
    sigmaBearUpperMPa > fcbBeddedMPa + 1e-6,
    sigmaBearLowerMPa > fcbBeddedMPa + 1e-6,
    tieUtilRatio > 1.0 + 1e-6,
    !stmMinSteelOk,
    strips.some((s) => s.status === 'FAIL'),
  ];
  const warnFlags = [
    upperPunching.status === 'WARN',
    lowerPunching.status === 'WARN',
    !thetaWithin25To60,
    strips.some((s) => s.status === 'WARN'),
  ];

  let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (failFlags.some(Boolean)) {
    status = 'FAIL';
  } else if (warnFlags.some(Boolean)) {
    status = 'WARN';
  }

  if (upperPunching.status === 'FAIL') {
    warnings.push(
      `上層轉換柱向下沖切破壞：柱邊剪應力 v₀ = ${upperPunching.v0FaceMPa.toFixed(2)} MPa（上限 ${upperPunching.vMaxLimitMPa.toFixed(2)} MPa）或 1.5d 圈超過 2vc。請加厚轉換板或加大上層轉換柱截面。`
    );
    warningsEn.push(
      `Upper transferred column punching FAIL: v0 = ${upperPunching.v0FaceMPa.toFixed(2)} MPa (limit ${upperPunching.vMaxLimitMPa.toFixed(2)} MPa) or v1 > 2vc.`
    );
  }
  if (lowerPunching.status === 'FAIL') {
    warnings.push(
      `下層支承柱向上沖切破壞：柱邊剪應力 v₀ = ${lowerPunching.v0FaceMPa.toFixed(2)} MPa（上限 ${lowerPunching.vMaxLimitMPa.toFixed(2)} MPa）或 1.5d 圈超過 2vc。請加厚轉換板或加大下層支承柱截面。`
    );
    warningsEn.push(
      `Lower supporting column punching FAIL: v0 = ${lowerPunching.v0FaceMPa.toFixed(2)} MPa (limit ${lowerPunching.vMaxLimitMPa.toFixed(2)} MPa) or v1 > 2vc.`
    );
  }
  if (strutUtilRatio > 1.0) {
    warnings.push(
      `轉換板三維斜壓桿壓應力超限：σ_strut = ${sigmaStrutMPa.toFixed(2)} MPa > f_ce = 0.32 f_cu = ${fceStrutMPa.toFixed(2)} MPa（Cl. 6.9.3.1 Eq. 6.74）。`
    );
    warningsEn.push(
      `Transfer plate 3D STM strut stress ${sigmaStrutMPa.toFixed(2)} MPa > 0.32 fcu = ${fceStrutMPa.toFixed(2)} MPa (Cl. 6.9.3.1 Eq. 6.74).`
    );
  }
  if (sigmaBearUpperMPa > fcbBeddedMPa || sigmaBearLowerMPa > fcbBeddedMPa) {
    warnings.push(
      `轉換板柱接觸面承壓應力超限：上柱 ${sigmaBearUpperMPa.toFixed(2)} MPa ／ 下柱 ${sigmaBearLowerMPa.toFixed(2)} MPa > f_cb = 0.40 f_cu = ${fcbBeddedMPa.toFixed(2)} MPa（Cl. 6.9.3.3 Eq. 6.79）。`
    );
    warningsEn.push(
      `Column-to-plate bearing stress (upper ${sigmaBearUpperMPa.toFixed(2)} / lower ${sigmaBearLowerMPa.toFixed(2)} MPa) exceeds Cl. 6.9.3.3 Eq. 6.79 limit ${fcbBeddedMPa.toFixed(2)} MPa.`
    );
  }
  if (tieUtilRatio > 1.0) {
    warnings.push(
      `轉換板底部拉桿多層主筋不足：STM 需求 As,tie = ${AsTieReqMm2PerM.toFixed(0)} mm²/m > 實配 ${AsProvBottomMm2PerM.toFixed(0)} mm²/m（Cl. 6.9.3.4 Eq. 6.81）。請增加配筋層數或直徑。`
    );
    warningsEn.push(
      `Transfer plate bottom STM tie insufficient: As,tie = ${AsTieReqMm2PerM.toFixed(0)} mm2/m > provided ${AsProvBottomMm2PerM.toFixed(0)} mm2/m (Eq. 6.81).`
    );
  }
  if (!stmMinSteelOk) {
    warnings.push(
      `轉換板正交配筋總率 ${rhoProvidedBothFacesPct.toFixed(3)}% 低於 Cl. 6.9.3.5 最低要求 0.25%。`
    );
    warningsEn.push(
      `Transfer plate orthogonal steel ratio ${rhoProvidedBothFacesPct.toFixed(3)}% < 0.25% minimum (Cl. 6.9.3.5).`
    );
  }
  if (!thetaWithin25To60) {
    warnings.push(
      `三維壓拉桿傾角 θ = ${thetaDeg.toFixed(1)}° 超出屋宇署 Cl. 6.9.2 範圍 25° ≤ θ ≤ 60°（現水平傳力偏距 a_h = ${ahOffsetMm.toFixed(0)} mm，內力臂 z_stm = ${zStmMm.toFixed(0)} mm）。`
    );
    warningsEn.push(
      `3D STM strut angle theta = ${thetaDeg.toFixed(1)} deg outside HK BD Cl. 6.9.2 range 25..60 deg (a_h = ${ahOffsetMm.toFixed(0)} mm).`
    );
  }
  if (isMassConcrete) {
    warnings.push(
      `大體積混凝土早期水化熱控制提示（h = ${h} mm ≥ 1000 mm，Cl. 7.2.4 & Cl. 5.5）：須規劃分段澆築順序、控制核心與表面溫差 ΔT ≤ 20°C、峰值溫度 ≤ 70°C，並設置板側面／中層溫度防裂鋼筋。`
    );
    warningsEn.push(
      `Mass concrete early thermal advisory (h = ${h} mm >= 1000 mm, Cl. 7.2.4 & Cl. 5.5): plan pouring sequence, control core-surface deltaT <= 20 C, peak <= 70 C, and provide perimeter/mid-depth thermal steel.`
    );
  }

  const steps: TraceableStep[] = [
    {
      stepId: 'slab.transfer.loads_depth',
      category: 'LOAD',
      title: '轉換板厚板自重、上層轉換柱荷載與多層有效高度（Cl. 5.5）',
      titleEn: 'Transfer Plate Self-Weight, Upper Column Load & Multi-Layer Effective Depth',
      symbol: 'N_{up,u}, d_{avg}',
      value: `${N_up_ULS_kN.toFixed(0)} kN · ${dAvgMm.toFixed(0)} mm`,
      unit: `${barLayers}L`,
      formulaKind: 'geometry-load',
      sourcePages: [11, 43],
      formulaLatex: String.raw`g_{sw} = 24.5\,h,\; w_u = 1.4(g_{sw}+g_{\text{fin}}) + 1.6q_k,\; N_{\text{up},u} = 1.4G_{k,\text{up}} + 1.6Q_{k,\text{up}},\; V_{\text{low},u} = N_{\text{up},u} + w_u L_x L_y`,
      substitutionLatex: String.raw`g_{sw} = ${plateSelfWeightKPa.toFixed(2)}\text{ kPa},\; w_u = ${wUlsKPa.toFixed(2)}\text{ kPa},\; N_{\text{up},u} = ${N_up_ULS_kN.toFixed(0)}\text{ kN},\; V_{\text{low},u} = ${V_lower_ULS_kN.toFixed(0)}\text{ kN}`,
      workingGroups: [
        {
          id: 'tp-depth',
          title: '① 多層重型鋼筋重心與有效高度 / Multi-layer rebar centroid & effective depth',
          lines: [
            String.raw`\text{Layers} = ${barLayers},\quad \text{pitch} = \phi + \max(\phi, 50) = ${layerPitchX.toFixed(0)}\text{ mm},\quad \bar{y}_x = ${cover} + ${inputs.barDiaX / 2} + \frac{${barLayers - 1}}{2}(${layerPitchX}) = ${yBarX.toFixed(1)}\text{ mm}`,
            String.raw`d_x = ${h} - ${yBarX.toFixed(1)} = ${dxMm.toFixed(1)}\text{ mm},\quad d_y = ${dyMm.toFixed(1)}\text{ mm},\quad d_{\text{avg}} = ${dAvgMm.toFixed(1)}\text{ mm}`,
          ],
        },
        {
          id: 'tp-loads',
          title: '② 轉換板總傳力與下層支承柱反力 / Transfer plate gravity & lower support reaction',
          lines: [
            String.raw`N_{\text{up},u} = 1.4(${N_up_Gk_kN.toFixed(0)}) + 1.6(${N_up_Qk_kN.toFixed(0)}) = ${N_up_ULS_kN.toFixed(1)}\text{ kN}`,
            String.raw`V_{\text{low},u} = ${N_up_ULS_kN.toFixed(1)} + ${wUlsKPa.toFixed(2)} \times ${lx.toFixed(2)} \times ${ly.toFixed(2)} = ${V_lower_ULS_kN.toFixed(1)}\text{ kN}`,
            String.raw`\text{Cl. 5.5(g) 側向位移限值 } \Delta_{\text{lat}} \le H_s / 700 = ${storeyBelowM.toFixed(2)}\text{ m} / 700 = ${lateralDriftLimitMm.toFixed(1)}\text{ mm}`,
          ],
        },
      ],
      status: 'INFO',
      note: `厚板自重佔轉換板總重極大比例（h = ${h} mm 自重 ${plateSelfWeightKPa.toFixed(2)} kPa）；依 Cl. 5.5 須同時評估澆築順序、下層柱軸向壓縮差與側向剛度突變。`,
      noteEn: `Thick-plate self-weight is substantial (${plateSelfWeightKPa.toFixed(2)} kPa at h = ${h} mm). Per Cl. 5.5, evaluate pouring sequence, differential column axial shortening, and Hs/700 lateral stiffness.`,
      copSource: makeTpCopRef(
        'Section 5 — Transfer Structures',
        'Cl. 5.5(a)–(i) & Table 2.1',
        43,
        undefined,
        'Cl. 5.5 (p. 43)',
        false
      ),
    },
    {
      stepId: 'slab.transfer.dual_punching',
      category: 'SHEAR',
      title: '雙重沖切抗剪檢核：上層轉換柱向下 + 下層支承柱向上（Eq. 6.40–6.45）',
      titleEn: 'Dual Punching Shear: Upper Column DOWN & Lower Column UP (Eq. 6.40–6.45)',
      symbol: 'v_0, v_1 / v_c',
      value: `Up ${upperPunching.v1MPa.toFixed(2)} · Low ${lowerPunching.v1MPa.toFixed(2)}`,
      unit: 'MPa',
      sourcePages: [49, 71, 73],
      formulaLatex: String.raw`v_0 = \frac{\beta V_t}{u_0 d_{\text{avg}}} \le \min(0.8\sqrt{f_{cu}}, 7.0)\;(\text{Eq. 6.42}),\quad v_1 = \frac{\beta V_t}{(u_0 + 12 d_{\text{avg}}) d_{\text{avg}}} \le v_c\;(\text{Table 6.3})`,
      substitutionLatex: String.raw`\text{Upper: } v_0=${upperPunching.v0FaceMPa.toFixed(2)},\; v_1=${upperPunching.v1MPa.toFixed(2)} / v_c=${upperPunching.vcMPa.toFixed(2)};\quad \text{Lower: } v_0=${lowerPunching.v0FaceMPa.toFixed(2)},\; v_1=${lowerPunching.v1MPa.toFixed(2)} / v_c=${lowerPunching.vcMPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tp-punch-up',
          title: '① 上層轉換柱向下沖切（以板底實配多層受拉筋計 Table 6.3 vc）',
          lines: [
            String.raw`u_{0,\text{up}} = 2(${cxUp}+${cyUp}) = ${upperPunching.u0Mm.toFixed(0)}\text{ mm},\quad v_{0,\text{up}} = ${upperPunching.v0FaceMPa.toFixed(3)} \le ${upperPunching.vMaxLimitMPa.toFixed(3)}\text{ MPa}`,
            String.raw`u_{1,\text{up}} = ${upperPunching.u1Mm.toFixed(0)}\text{ mm},\quad v_{1,\text{up}} = ${upperPunching.v1MPa.toFixed(3)}\text{ MPa} \text{ vs } v_c = ${upperPunching.vcMPa.toFixed(3)}\text{ MPa}\;(\text{Ratio } ${upperPunching.v1OverVc.toFixed(2)})`,
          ],
        },
        {
          id: 'tp-punch-low',
          title: '② 下層支承柱向上沖切（以板頂實配多層受拉筋計 Table 6.3 vc）',
          lines: [
            String.raw`u_{0,\text{low}} = 2(${cxLow}+${cyLow}) = ${lowerPunching.u0Mm.toFixed(0)}\text{ mm},\quad v_{0,\text{low}} = ${lowerPunching.v0FaceMPa.toFixed(3)} \le ${lowerPunching.vMaxLimitMPa.toFixed(3)}\text{ MPa}`,
            String.raw`u_{1,\text{low}} = ${lowerPunching.u1Mm.toFixed(0)}\text{ mm},\quad v_{1,\text{low}} = ${lowerPunching.v1MPa.toFixed(3)}\text{ MPa} \text{ vs } v_c = ${lowerPunching.vcMPa.toFixed(3)}\text{ MPa}\;(\text{Ratio } ${lowerPunching.v1OverVc.toFixed(2)})`,
          ],
        },
      ],
      status: punching.status,
      note: `雙重沖切同時檢核上層轉換柱向下穿板（板底受拉）與下層支承柱向上頂穿（板頂受拉），fcu 上限 80 MPa、無剪力筋深度折減下限 kd ≥ 0.67（Table 6.3 Notes 1–3）。`,
      noteEn: `Dual punching checks both upper transferred column punching DOWN (bottom tension steel) and lower supporting column punching UP (top tension steel), with Table 6.3 fcu <= 80 MPa and kd >= 0.67 floor.`,
      copSource: makeTpCopRef(
        'Section 6 — Transfer Plate Dual Punching Shear',
        'Cl. 6.1.5.6 – Cl. 6.1.5.7 & Table 6.3',
        73,
        'Eq. 6.40 – 6.45',
        'Table 6.3 Notes 1–3 (p. 49) & Fig. 6.11 (p. 71)',
        false
      ),
    },
    {
      stepId: 'slab.transfer.stm_3d',
      category: 'AXIAL',
      title: '轉換板三維壓拉桿直接傳力與承壓檢核（Cl. 6.9, 2024 年 4 月修訂）',
      titleEn: 'Transfer Plate 3D Strut-and-Tie & Bearing Check (Cl. 6.9, Apr 2024 Amend.)',
      symbol: 'θ, σ_s, A_{s,tie}',
      value: `${thetaDeg.toFixed(1)}° · ${sigmaStrutMPa.toFixed(2)}/${fceStrutMPa.toFixed(1)} MPa`,
      unit: status,
      formulaLatex: String.raw`\theta = \arctan\!\left(\frac{0.85 d_{\text{avg}}}{a_h}\right) \in [25^\circ, 60^\circ],\; f_{ce,\text{strut}} = 0.32 m f_{cu},\; f_{cb} = 0.40 m f_{cu},\; A_{s,\text{tie}} = \frac{T_{\text{tie}}}{0.87 f_y}`,
      substitutionLatex: String.raw`\theta = ${thetaDeg.toFixed(1)}^\circ,\; \sigma_{\text{strut}} = ${sigmaStrutMPa.toFixed(2)} \le ${fceStrutMPa.toFixed(2)}\text{ MPa},\; \sigma_{b,\text{up/low}} = ${sigmaBearUpperMPa.toFixed(2)}/${sigmaBearLowerMPa.toFixed(2)} \le ${fcbBeddedMPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tp-stm-strut',
          title: '① 三維斜壓桿幾何與壓應力（Cl. 6.9.2 & Eq. 6.74）',
          lines: [
            String.raw`a_h = ${ahOffsetMm.toFixed(0)}\text{ mm},\quad z_{\text{stm}} = 0.85(${dAvgMm.toFixed(0)}) = ${zStmMm.toFixed(0)}\text{ mm} \Rightarrow \theta = ${thetaDeg.toFixed(2)}^\circ`,
            String.raw`C_{s,\text{leg}} = \frac{N_{\text{up},u}}{4\sin\theta} = ${strutForcePerLegKN.toFixed(1)}\text{ kN},\quad \sigma_{\text{strut}} = ${sigmaStrutMPa.toFixed(2)} \le f_{ce} = ${fceStrutMPa.toFixed(2)}\text{ MPa}\;(\text{Util } ${(strutUtilRatio * 100).toFixed(1)}\%)`,
          ],
        },
        {
          id: 'tp-stm-tie',
          title: '② 柱面承壓（Eq. 6.79）、底層拉桿（Eq. 6.81）與 0.25% 正交配筋（Cl. 6.9.3.5）',
          lines: [
            String.raw`\sigma_{b,\text{up}} = ${sigmaBearUpperMPa.toFixed(2)}\text{ MPa},\; \sigma_{b,\text{low}} = ${sigmaBearLowerMPa.toFixed(2)}\text{ MPa} \le f_{cb} = 0.40(${fcu}) = ${fcbBeddedMPa.toFixed(2)}\text{ MPa}`,
            String.raw`T_{\text{tie}} = ${tieForcePerM_kN.toFixed(1)}\text{ kN/m} \Rightarrow A_{s,\text{tie,req}} = ${AsTieReqMm2PerM.toFixed(0)}\text{ mm}^2/\text{m} \le A_{s,\text{prov}} = ${AsProvBottomMm2PerM.toFixed(0)}\text{ mm}^2/\text{m}`,
            String.raw`\rho_{\text{ortho,total}} = ${rhoProvidedBothFacesPct.toFixed(3)}\% \ge 0.25\%\;(\text{Cl. 6.9.3.5})`,
          ],
        },
      ],
      status:
        strutUtilRatio > 1 ||
        sigmaBearUpperMPa > fcbBeddedMPa ||
        sigmaBearLowerMPa > fcbBeddedMPa ||
        tieUtilRatio > 1 ||
        !stmMinSteelOk
          ? 'FAIL'
          : !thetaWithin25To60
          ? 'WARN'
          : 'PASS',
      note: `轉換板在近距傳力時呈三維壓拉桿拱效應：上層轉換柱底為 C-C-C 節點（0.45 fcu / 整澆承壓 0.40 fcu），板底雙向拉桿交會區屬 C-T-T 節點（0.32 fcu），底部多層主筋須延伸錨固至支承柱外。`,
      noteEn: `3D STM direct arch action from upper transferred column (C-C-C / bedded bearing 0.40 fcu) down to lower podium columns, with orthogonal bottom tension tie (Eq. 6.81) and 0.25% minimum steel (Cl. 6.9.3.5).`,
      copSource: makeTpCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 6.9.2, Cl. 6.9.3.1 – Cl. 6.9.3.5',
        7,
        'Eq. 6.74 – 6.81',
        'Fig. 6.21 – 6.25 (Apr 2024 Amend. p. 5–10)',
        true
      ),
    },
  ];

  const transferSlab: TransferSlabResult = {
    applicable: true,
    barLayers,
    layerPitchMm: layerPitchX,
    dxMultiMm: dxMm,
    dyMultiMm: dyMm,
    dAvgMm,
    plateSelfWeightKPa,
    wUlsKPa,
    N_up_Gk_kN,
    N_up_Qk_kN,
    N_up_ULS_kN,
    V_lower_ULS_kN,
    M0x_udl_kNm,
    M0x_col_kNm,
    M0y_udl_kNm,
    M0y_col_kNm,
    alphaLoadShareX,
    alphaLoadShareY,
    upperPunching,
    lowerPunching,
    governingPunchingZone,
    ahOffsetMm,
    zStmMm,
    thetaDeg,
    thetaWithin25To60,
    strutForceTotalKN,
    strutForcePerLegKN,
    strutWidthMm,
    sigmaStrutMPa,
    fceStrutMPa,
    strutUtilRatio,
    sigmaBearUpperMPa,
    sigmaBearLowerMPa,
    fcbBeddedMPa,
    fceNodeCCCMPa,
    fceNodeCTTMPa,
    tieForcePerM_kN,
    AsTieReqMm2PerM,
    AsProvBottomMm2PerM,
    tieUtilRatio,
    rhoProvidedBothFacesPct,
    rhoStmMinPct,
    stmMinSteelOk,
    isMassConcrete,
    lateralDriftLimitMm,
    status,
  };

  return {
    dxMm,
    dyMm,
    strips,
    punching,
    transferSlab,
    steps,
    warnings,
    warningsEn,
    mainRebarLabelX,
    mainRebarLabelY,
    topRebarLabel,
  };
}
