import { assertSectionGeometry } from './geometryValidation';
import type { CopSourceRef, TraceableStep } from '../types/structural';
import type {
  ColumnLocationType,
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
  // Strict threshold: zero 1e-6 padding
  if (K > Kprime || utilRatio > 1.0) {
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

/**
 * Cl. 6.1.5.7(h) Fig. 6.15 flush edge / corner truncated rectangular control perimeter.
 */
function calcControlPerimeterGeom(
  location: ColumnLocationType,
  cxMm: number,
  cyMm: number,
  aMm: number
): { u0Mm: number; u1GrossMm: number; rectWxMm: number; rectWyMm: number; AinsideM2: number } {
  if (location === 'corner') {
    const wx = cxMm + aMm;
    const wy = cyMm + aMm;
    return {
      u0Mm: cxMm + cyMm,
      u1GrossMm: wx + wy, // cx + cy + 2a
      rectWxMm: wx,
      rectWyMm: wy,
      AinsideM2: (wx * wy) / 1e6,
    };
  }
  if (location === 'edge') {
    // Free edge flush along Y on one side; perimeter spans 3 sides
    const wx = cxMm + aMm;
    const wy = cyMm + 2 * aMm;
    return {
      u0Mm: 2 * cxMm + cyMm,
      u1GrossMm: 2 * wx + wy, // 2cx + cy + 4a
      rectWxMm: wx,
      rectWyMm: wy,
      AinsideM2: (wx * wy) / 1e6,
    };
  }
  const wx = cxMm + 2 * aMm;
  const wy = cyMm + 2 * aMm;
  return {
    u0Mm: 2 * (cxMm + cyMm),
    u1GrossMm: 2 * (wx + wy), // 2(cx + cy) + 8a
    rectWxMm: wx,
    rectWyMm: wy,
    AinsideM2: (wx * wy) / 1e6,
  };
}

function normalizeAngleDelta(angle: number, ref: number): number {
  let diff = angle - ref;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

/**
 * Exact Fig. 6.14 radial-ray projection of an opening onto the rectangular 1.5d control perimeter.
 * Coordinates are centred at the column centre (0, 0).
 */
function calcExactRectOpeningDeduction(params: {
  location: ColumnLocationType;
  cxMm: number;
  cyMm: number;
  dAvgMm: number;
  hasOpening: boolean;
  offsetXmm: number;
  offsetYmm: number;
  widthXmm: number;
  widthYmm: number;
}): { within6d: boolean; ignoredSmall: boolean; angleDeg: number; deductMm: number } {
  const { location, cxMm, cyMm, dAvgMm, hasOpening, offsetXmm, offsetYmm, widthXmm, widthYmm } = params;
  if (!hasOpening || widthXmm <= 0 || widthYmm <= 0) {
    return { within6d: false, ignoredSmall: false, angleDeg: 0, deductMm: 0 };
  }

  const dxClear = Math.max(0, Math.abs(offsetXmm) - cxMm / 2 - widthXmm / 2);
  const dyClear = Math.max(0, Math.abs(offsetYmm) - cyMm / 2 - widthYmm / 2);
  const clearDistMm = Math.hypot(dxClear, dyClear);
  const within6d = clearDistMm < 6 * dAvgMm;
  if (!within6d) {
    return { within6d: false, ignoredSmall: false, angleDeg: 0, deductMm: 0 };
  }

  // Cl. 6.1.5.7(g), printed p.75 / PDF p.89: exception is ONLY for a single
  // hole adjacent to the column, greatest width < min(column side/4, slab depth h/2).
  // This input model supplies no verified adjacency contract/evidence. Do not infer
  // adjacency from being within 6d, touching a face, or being the only entered rectangle.
  // Conservatively project every supported rectangle; width eligibility is traced separately.

  const refAngle = Math.atan2(offsetYmm, offsetXmm);
  const corners = [
    [offsetXmm - widthXmm / 2, offsetYmm - widthYmm / 2],
    [offsetXmm + widthXmm / 2, offsetYmm - widthYmm / 2],
    [offsetXmm + widthXmm / 2, offsetYmm + widthYmm / 2],
    [offsetXmm - widthXmm / 2, offsetYmm + widthYmm / 2],
  ];
  let minD = Infinity;
  let maxD = -Infinity;
  for (const [x, y] of corners) {
    const d = normalizeAngleDelta(Math.atan2(y, x), refAngle);
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }
  const subtendedRad = Math.min(Math.PI, Math.max(0, maxD - minD));
  const angleDeg = (subtendedRad * 180) / Math.PI;

  // Build active 1.5d perimeter segments in column-centred coordinates
  const a = 1.5 * dAvgMm;
  const xMin = location === 'internal' ? -(cxMm / 2 + a) : -cxMm / 2;
  const xMax = cxMm / 2 + a;
  const yMin = location === 'corner' ? -cyMm / 2 : -(cyMm / 2 + a);
  const yMax = cyMm / 2 + a;

  type Seg = { x1: number; y1: number; x2: number; y2: number };
  const segments: Seg[] = [];
  // Right side (x = xMax)
  segments.push({ x1: xMax, y1: yMin, x2: xMax, y2: yMax });
  // Top side (y = yMax)
  segments.push({ x1: xMin, y1: yMax, x2: xMax, y2: yMax });
  if (location !== 'corner') {
    // Bottom side (y = yMin)
    segments.push({ x1: xMin, y1: yMin, x2: xMax, y2: yMin });
  }
  if (location === 'internal') {
    // Left side (x = xMin)
    segments.push({ x1: xMin, y1: yMin, x2: xMin, y2: yMax });
  }

  // Exact intersection length of angular cone [refAngle + minD, refAngle + maxD] with each segment
  const rayIntersectParam = (seg: Seg, theta: number): number | null => {
    const rx = Math.cos(theta);
    const ry = Math.sin(theta);
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const denom = rx * dy - ry * dx;
    if (Math.abs(denom) < 1e-12) return null;
    const s = (seg.x1 * dy - seg.y1 * dx) / denom; // distance along ray (>0)
    const t = (seg.x1 * ry - seg.y1 * rx) / denom; // param along segment [0,1]
    if (s > 0 && t >= -1e-9 && t <= 1 + 1e-9) {
      return Math.min(1, Math.max(0, t));
    }
    return null;
  };

  let totalDeduct = 0;
  for (const seg of segments) {
    const tCands: number[] = [0, 1];
    const t1 = rayIntersectParam(seg, refAngle + minD);
    const t2 = rayIntersectParam(seg, refAngle + maxD);
    if (t1 !== null) tCands.push(t1);
    if (t2 !== null) tCands.push(t2);
    tCands.sort((u, v) => u - v);
    const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    for (let i = 0; i < tCands.length - 1; i++) {
      const tm = 0.5 * (tCands[i] + tCands[i + 1]);
      const px = seg.x1 + tm * (seg.x2 - seg.x1);
      const py = seg.y1 + tm * (seg.y2 - seg.y1);
      const rel = normalizeAngleDelta(Math.atan2(py, px), refAngle);
      if (rel >= minD - 1e-9 && rel <= maxD + 1e-9) {
        totalDeduct += (tCands[i + 1] - tCands[i]) * segLen;
      }
    }
  }

  return { within6d: true, ignoredSmall: false, angleDeg, deductMm: totalDeduct };
}

function rectsOverlap(
  a: { x0: number; y0: number; x1: number; y1: number },
  b: { x0: number; y0: number; x1: number; y1: number }
): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function evalPunchingZone(params: {
  zoneLabel: string;
  zoneLabelEn: string;
  location: ColumnLocationType;
  cxMm: number;
  cyMm: number;
  VtFace_kN: number;
  wUlsKPa: number;
  panelAreaM2: number;
  surfaceLoadSign: 1 | -1; // +1 for upper column punching DOWN (adds downward w*A), -1 for lower column UP (subtracts w*A)
  useExactMomentTransfer: boolean;
  mtTransferKNm: number;
  simplifiedBeta: number;
  dAvgMm: number;
  fcu: number;
  fyv: number;
  AsEffMm2PerM: number;
  openingDeductMm: number;
  overlappingLoadedFootprint: boolean;
  unsupportedOpeningModel?: boolean;
  notAssessedReason?: string;
  notAssessedReasonEn?: string;
}): TransferPlatePunchingZone {
  const {
    zoneLabel,
    zoneLabelEn,
    location,
    cxMm,
    cyMm,
    VtFace_kN,
    wUlsKPa,
    panelAreaM2,
    surfaceLoadSign,
    useExactMomentTransfer,
    mtTransferKNm,
    simplifiedBeta,
    dAvgMm,
    fcu,
    fyv,
    AsEffMm2PerM,
    openingDeductMm,
    overlappingLoadedFootprint,
    unsupportedOpeningModel,
    notAssessedReason,
    notAssessedReasonEn,
  } = params;

  const a15d = 1.5 * dAvgMm;
  const geom = calcControlPerimeterGeom(location, cxMm, cyMm, a15d);
  const AinsideM2 = Math.min(geom.AinsideM2, panelAreaM2);
  const Vcut1_kN = Math.max(0, VtFace_kN + surfaceLoadSign * wUlsKPa * AinsideM2);

  const Mt_kNm = useExactMomentTransfer ? Math.abs(mtTransferKNm) : 0;
  let VeffFace_kN: number;
  let Veff15d_kN: number;
  let betaFace: number;
  let beta15d: number;

  if (useExactMomentTransfer) {
    const k0 = location === 'internal' ? 1.0 : 1.25;
    const xspFaceMm = Math.max(cxMm, 1);
    const xsp15dMm = Math.max(cxMm + (location === 'internal' ? 3 * dAvgMm : 1.5 * dAvgMm), 1);
    VeffFace_kN = k0 * VtFace_kN + (1.5 * Mt_kNm * 1000) / xspFaceMm;
    Veff15d_kN = k0 * Vcut1_kN + (1.5 * Mt_kNm * 1000) / xsp15dMm;
    betaFace = VtFace_kN > 0 ? VeffFace_kN / VtFace_kN : k0;
    beta15d = Vcut1_kN > 0 ? Veff15d_kN / Vcut1_kN : k0;
  } else {
    betaFace = simplifiedBeta;
    beta15d = simplifiedBeta;
    VeffFace_kN = betaFace * VtFace_kN;
    Veff15d_kN = beta15d * Vcut1_kN;
  }

  const vMaxLimitMPa = Math.min(0.8 * Math.sqrt(fcu), 7.0); // Eq. 6.42
  const u0Mm = geom.u0Mm;
  const v0FaceMPa = (VeffFace_kN * 1000) / (u0Mm * dAvgMm);
  const u1GrossMm = geom.u1GrossMm;
  const u1OpeningDeductMm = Math.min(openingDeductMm, Math.max(0, u1GrossMm - 100));
  const u1Mm = Math.max(100, u1GrossMm - u1OpeningDeductMm);
  const v1MPa = (Veff15d_kN * 1000) / (u1Mm * dAvgMm);
  const vcMPa = calcTable63Vc(AsEffMm2PerM, dAvgMm, fcu, false);
  const vcWithLinksMPa = calcTable63Vc(AsEffMm2PerM, dAvgMm, fcu, true);
  const vrMPa = calcVrMPa(fcu);
  const v1OverVc = v1MPa / Math.max(vcMPa, 0.01);

  // Strict comparison (zero 1e-6 tolerance padding)
  const linksRequired = v1MPa > vcMPa;
  let sumAsvReqMm2 = 0;
  if (linksRequired) {
    if (v1MPa <= 1.6 * vcWithLinksMPa) {
      sumAsvReqMm2 = (Math.max(v1MPa - vcWithLinksMPa, vrMPa) * (u1Mm * dAvgMm)) / (0.87 * fyv);
    } else {
      const stressTerm = 5 * (0.7 * v1MPa - vcWithLinksMPa);
      sumAsvReqMm2 = (Math.max(stressTerm, vrMPa) * (u1Mm * dAvgMm)) / (0.87 * fyv);
    }
  }

  let status: TransferPlatePunchingZone['status'] = 'PASS';
  if (v0FaceMPa > vMaxLimitMPa || v1MPa > 2.0 * vcWithLinksMPa) {
    status = 'FAIL';
  } else if (overlappingLoadedFootprint || unsupportedOpeningModel) {
    status = 'NOT_ASSESSED';
  } else if (linksRequired) {
    status = 'WARN';
  }

  return {
    zoneLabel,
    zoneLabelEn,
    colWidthXmm: cxMm,
    colWidthYmm: cyMm,
    dAvgMm,
    Vt_kN: VtFace_kN,
    Vcut1_kN,
    AinsideM2,
    Mt_kNm,
    useExactMomentTransfer,
    betaFactor: betaFace,
    betaFace,
    beta15d,
    Veff_kN: VeffFace_kN,
    VeffFace_kN,
    Veff15d_kN,
    u0Mm,
    v0FaceMPa,
    vMaxLimitMPa,
    u1GrossMm,
    u1OpeningDeductMm,
    u1Mm,
    v1MPa,
    vcMPa,
    vcWithLinksMPa,
    v1OverVc,
    linksRequired,
    sumAsvReqMm2,
    overlappingLoadedFootprint,
    notAssessedReason,
    notAssessedReasonEn,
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
 * Cl. 6.1.5.6–6.1.5.7 Dual Punching Shear (Eq. 6.40–6.45, Fig. 6.14–6.15), Cl. 6.9 3D Strut-and-Tie System
 * (Eq. 6.74–6.81), Table 9.1 Minimum Steel, and Cl. 7.2.4 Early Thermal Cracking.
 */
export function evaluateTransferSlab(inputs: SlabInputs): TransferSlabEvaluation {
  assertSectionGeometry('slab', inputs);
  const lx = Math.max(inputs.lxM, 2.0);
  const ly = Math.max(inputs.lyM, 2.0);
  const h = Math.max(inputs.thicknessMm, 600);
  const cover = Math.max(inputs.coverMm, 35);
  const fcu = inputs.fcu;
  const fy = gradeToFy(inputs.mainSteelGrade);
  const fyv = gradeToFy(inputs.linkSteelGrade);
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  // Separate bottom & top multi-layer effective depths (fixes TP06)
  const barLayers = Math.min(5, Math.max(1, Math.round(inputs.transferBarLayers ?? 2)));
  const layerPitchBotX = inputs.barDiaX + Math.max(inputs.barDiaX, 50);
  const layerPitchBotY = inputs.barDiaY + Math.max(inputs.barDiaY, 50);
  const yBarBotX = cover + inputs.barDiaX / 2 + ((barLayers - 1) / 2) * layerPitchBotX;
  const yBarBotY = cover + inputs.barDiaX + inputs.barDiaY / 2 + ((barLayers - 1) / 2) * layerPitchBotY;
  const dxMm = Math.max(h - yBarBotX, 200);
  const dyMm = Math.max(h - yBarBotY, 180);
  const dBotAvgMm = (dxMm + dyMm) / 2;
  const dAvgMm = dBotAvgMm;

  const layerPitchTopMm = inputs.topBarDia + Math.max(inputs.topBarDia, 50);
  const yBarTopX = cover + inputs.topBarDia / 2 + ((barLayers - 1) / 2) * layerPitchTopMm;
  const dxTopMultiMm = Math.max(h - yBarTopX, 200);
  const dyTopMultiMm = Math.max(dxTopMultiMm - inputs.topBarDia, 180);
  const dTopAvgMm = (dxTopMultiMm + dyTopMultiMm) / 2;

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

  // Repeated interior tributary cell assumption (declared explicitly; not global FEA)
  const panelAreaM2 = lx * ly;
  const V_lower_ULS_kN = N_up_ULS_kN + wUlsKPa * panelAreaM2;

  // Column dimensions
  const cxUp = Math.max(inputs.transferUpperColXmm ?? 900, 300);
  const cyUp = Math.max(inputs.transferUpperColYmm ?? 900, 300);
  const cxLow = Math.max(inputs.colWidthXmm, 400);
  const cyLow = Math.max(inputs.colWidthYmm, 400);
  const hcLowM = Math.min(cxLow, cyLow) / 1000;

  // Equivalent Frame + Concentrated Transferred Column Flexural Moments (preliminary distribution)
  const eccXm = Math.max(-0.35 * lx, Math.min(0.35 * lx, (inputs.transferEccXmm ?? 0) / 1000));
  const eccYm = Math.max(-0.35 * ly, Math.min(0.35 * ly, (inputs.transferEccYmm ?? 0) / 1000));
  const xpM = lx / 2 + eccXm;
  const ypM = ly / 2 + eccYm;

  const M0x_udl_kNm = (1 / 8) * (wUlsKPa * ly) * Math.pow(Math.max(lx - (2 / 3) * hcLowM, 0.5), 2);
  const M0y_udl_kNm = (1 / 8) * (wUlsKPa * lx) * Math.pow(Math.max(ly - (2 / 3) * hcLowM, 0.5), 2);

  const rawShareX = Math.pow(ly, 4) / (Math.pow(lx, 4) + Math.pow(ly, 4));
  const alphaLoadShareX = Math.max(0.3, Math.min(0.7, rawShareX));
  const alphaLoadShareY = 1 - alphaLoadShareX;

  const M0x_col_kNm = alphaLoadShareX * N_up_ULS_kN * ((xpM * (lx - xpM)) / lx);
  const M0y_col_kNm = alphaLoadShareY * N_up_ULS_kN * ((ypM * (ly - ypM)) / ly);

  const M0x_tot = M0x_udl_kNm + M0x_col_kNm;
  const M0y_tot = M0y_udl_kNm + M0y_col_kNm;

  const colStripWidthX = ly / 2;
  const colStripWidthY = lx / 2;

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
      dEffMm: dxTopMultiMm,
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
      dEffMm: dyTopMultiMm,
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

  // Check overlapping upper/lower loaded footprints on edge/corner configurations (fixes TP04/TP05)
  const lxMm = lx * 1000;
  const lyMm = ly * 1000;
  const xUpCenter = xpM * 1000;
  const yUpCenter = ypM * 1000;
  const upperFootprint = {
    x0: xUpCenter - cxUp / 2,
    y0: yUpCenter - cyUp / 2,
    x1: xUpCenter + cxUp / 2,
    y1: yUpCenter + cyUp / 2,
  };
  const upper15dZone = {
    x0: upperFootprint.x0 - 1.5 * dBotAvgMm,
    y0: upperFootprint.y0 - 1.5 * dBotAvgMm,
    x1: upperFootprint.x1 + 1.5 * dBotAvgMm,
    y1: upperFootprint.y1 + 1.5 * dBotAvgMm,
  };

  let lowerFootprintOverlap = false;
  let upperFootprintOverlap = false;
  if (inputs.columnLocation === 'corner') {
    const lowerFootprint = { x0: 0, y0: 0, x1: cxLow, y1: cyLow };
    const lower15dZone = {
      x0: 0,
      y0: 0,
      x1: cxLow + 1.5 * dTopAvgMm,
      y1: cyLow + 1.5 * dTopAvgMm,
    };
    lowerFootprintOverlap = rectsOverlap(lower15dZone, upperFootprint);
    upperFootprintOverlap = rectsOverlap(upper15dZone, lowerFootprint);
  } else if (inputs.columnLocation === 'edge') {
    const lowerFootprint = {
      x0: 0,
      y0: lyMm / 2 - cyLow / 2,
      x1: cxLow,
      y1: lyMm / 2 + cyLow / 2,
    };
    const lower15dZone = {
      x0: 0,
      y0: lyMm / 2 - cyLow / 2 - 1.5 * dTopAvgMm,
      x1: cxLow + 1.5 * dTopAvgMm,
      y1: lyMm / 2 + cyLow / 2 + 1.5 * dTopAvgMm,
    };
    lowerFootprintOverlap = rectsOverlap(lower15dZone, upperFootprint);
    upperFootprintOverlap = rectsOverlap(upper15dZone, lowerFootprint);
  }
  const overlappingFootprints = lowerFootprintOverlap || upperFootprintOverlap;

  // Only one rectangular opening is modelled. A declared multi-hole/invalid count
  // cannot silently become a single-hole PASS or an unverified projection-union algorithm.
  const openingCount = inputs.openingCount ?? 1;
  const unsupportedOpenings = inputs.hasOpening &&
    (!Number.isInteger(openingCount) || openingCount !== 1);

  // Cl. 6.1.5.7(g) Fig. 6.14 Opening radial shadow deduction around lower column (fixes TP08)
  const openingEval = calcExactRectOpeningDeduction({
    location: inputs.columnLocation,
    cxMm: cxLow,
    cyMm: cyLow,
    dAvgMm: dTopAvgMm,
    hasOpening: inputs.hasOpening,
    offsetXmm: inputs.openingOffsetXmm,
    offsetYmm: inputs.openingOffsetYmm,
    widthXmm: inputs.openingWidthXmm,
    widthYmm: inputs.openingWidthYmm,
  });

  // Dual Punching Shear Verification (Cl. 6.1.5.6–6.1.5.7 Eq. 6.40–6.45, Fig. 6.14–6.15)
  const simplifiedLowerBeta =
    inputs.columnLocation === 'corner' ? 1.25 : inputs.columnLocation === 'edge' ? 1.4 : 1.15;
  const AsEffBot = (AsProvX + AsProvY) / 2;

  const upperPunching = evalPunchingZone({
    zoneLabel: '上層轉換柱向下沖切（板底受拉，計入周界內向下面荷載）',
    zoneLabelEn: 'Upper Transferred Column Punching DOWN (bottom steel + enclosed downward load)',
    location: 'internal',
    cxMm: cxUp,
    cyMm: cyUp,
    VtFace_kN: N_up_ULS_kN,
    wUlsKPa,
    panelAreaM2,
    surfaceLoadSign: 1, // same-sign downward surface load ADDS to downward upper column load
    useExactMomentTransfer: false,
    mtTransferKNm: 0,
    simplifiedBeta: 1.0, // concentric upper column gravity load
    dAvgMm: dBotAvgMm,
    fcu,
    fyv,
    AsEffMm2PerM: AsEffBot,
    openingDeductMm: 0,
    overlappingLoadedFootprint: upperFootprintOverlap,
    notAssessedReason: upperFootprintOverlap
      ? '上柱 1.5d 周界切入下柱支承面，單柱自由體假設不成立（NOT ASSESSED）'
      : undefined,
    notAssessedReasonEn: upperFootprintOverlap
      ? 'Upper 1.5d perimeter intersects lower column footprint; single-column free body invalid (NOT ASSESSED)'
      : undefined,
  });

  const lowerPunching = evalPunchingZone({
    zoneLabel: '下層支承柱向上沖切（板頂受拉，扣減周界內反向面荷載）',
    zoneLabelEn: 'Lower Supporting Podium Column Punching UP (top steel, opposing surface load deducted)',
    location: inputs.columnLocation,
    cxMm: cxLow,
    cyMm: cyLow,
    VtFace_kN: V_lower_ULS_kN,
    wUlsKPa,
    panelAreaM2,
    surfaceLoadSign: -1, // opposing downward surface load reduces upward shear at 1.5d
    useExactMomentTransfer: Boolean(inputs.useExactMomentTransfer),
    mtTransferKNm: inputs.mtTransferKNm ?? 0,
    simplifiedBeta: simplifiedLowerBeta,
    dAvgMm: dTopAvgMm,
    fcu,
    fyv,
    AsEffMm2PerM: AsProvTop,
    openingDeductMm: openingEval.deductMm,
    overlappingLoadedFootprint: lowerFootprintOverlap,
    unsupportedOpeningModel: unsupportedOpenings,
    notAssessedReason: unsupportedOpenings
      ? '多孔／無效孔數：只有一個矩形孔模型；未評估多孔射線聯集，NOT ASSESSED'
      : lowerFootprintOverlap
      ? '下柱 1.5d 沖切區與上柱受力區相交，不可按單柱內柱假設發出 PASS（NOT ASSESSED）'
      : undefined,
    notAssessedReasonEn: unsupportedOpenings
      ? 'Declared multiple openings or invalid count: multi-hole radial union is NOT ASSESSED'
      : lowerFootprintOverlap
      ? 'Lower 1.5d punching zone overlaps upper column footprint; cannot issue single-column PASS (NOT ASSESSED)'
      : undefined,
  });

  const zoneSeverity = (z: TransferPlatePunchingZone) =>
    (z.status === 'FAIL' ? 100 : z.status === 'NOT_ASSESSED' ? 50 : 0) +
    Math.max(z.v0FaceMPa / z.vMaxLimitMPa, z.v1OverVc);
  const governingPunchingZone: 'upper' | 'lower' =
    zoneSeverity(upperPunching) > zoneSeverity(lowerPunching) ? 'upper' : 'lower';
  const govPunch = governingPunchingZone === 'upper' ? upperPunching : lowerPunching;

  const vrMPa = calcVrMPa(fcu);
  const govRectGeom = calcControlPerimeterGeom(
    governingPunchingZone === 'upper' ? 'internal' : inputs.columnLocation,
    govPunch.colWidthXmm,
    govPunch.colWidthYmm,
    1.5 * govPunch.dAvgMm
  );

  const punchingStatus: PunchingCheckResult['status'] =
    upperPunching.status === 'FAIL' || lowerPunching.status === 'FAIL'
      ? 'FAIL'
      : upperPunching.status === 'NOT_ASSESSED' || lowerPunching.status === 'NOT_ASSESSED'
      ? 'NOT_ASSESSED'
      : upperPunching.status === 'WARN' || lowerPunching.status === 'WARN'
      ? 'WARN'
      : 'PASS';

  const punching: PunchingCheckResult = {
    applicable: true,
    location: inputs.columnLocation,
    dEffMm: govPunch.dAvgMm,
    hAtColMm: h,
    cxEffMm: govPunch.colWidthXmm,
    cyEffMm: govPunch.colWidthYmm,
    Vt_kN: govPunch.Vt_kN,
    Mt_kNm: govPunch.Mt_kNm,
    betaMomentFactor: govPunch.betaFace,
    Veff_kN: govPunch.VeffFace_kN,
    vMaxFaceMPa: govPunch.v0FaceMPa,
    vMaxLimitMPa: govPunch.vMaxLimitMPa,
    vcMPa: govPunch.vcMPa,
    vrMPa,
    openingWithin6d: openingEval.within6d,
    openingIgnoredSmall: openingEval.ignoredSmall,
    openingAngleDeg: openingEval.angleDeg,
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
        distanceMm: 1.5 * govPunch.dAvgMm,
        rectWidthXmm: govRectGeom.rectWxMm,
        rectWidthYmm: govRectGeom.rectWyMm,
        uGrossMm: govPunch.u1GrossMm,
        uOpeningDeductMm: govPunch.u1OpeningDeductMm,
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
        status:
          govPunch.status === 'FAIL'
            ? 'FAIL'
            : govPunch.status === 'WARN' || govPunch.status === 'NOT_ASSESSED'
            ? 'WARN'
            : 'PASS',
      },
    ],
    linksRequired: upperPunching.linksRequired || lowerPunching.linksRequired,
    thicknessUnder200Block: false,
    over2VcFailure:
      upperPunching.v1MPa > 2 * upperPunching.vcWithLinksMPa ||
      lowerPunching.v1MPa > 2 * lowerPunching.vcWithLinksMPa,
    totalAsvReqMm2: upperPunching.sumAsvReqMm2 + lowerPunching.sumAsvReqMm2,
    outermostSafeDistMm: govPunch.linksRequired ? 2.25 * govPunch.dAvgMm : 1.5 * govPunch.dAvgMm,
    status: punchingStatus,
  };

  // Cl. 6.9 3D Strut-and-Tie Direct Load-Transfer Model (Apr 2024 Amendment — simplified trial truss)
  const defaultAhMm = Math.min(Math.round(0.35 * Math.min(lx, ly) * 1000), 3200);
  const ahOffsetMm = Math.max(inputs.transferStrutOffsetMm ?? defaultAhMm, 500);
  const zStmMm = 0.85 * dBotAvgMm;
  const thetaDeg = (Math.atan2(zStmMm, ahOffsetMm) * 180) / Math.PI;
  const thetaWithin25To60 = thetaDeg >= 25 && thetaDeg <= 60;

  const sinTheta = Math.max(Math.sin((thetaDeg * Math.PI) / 180), 0.15);
  const tanTheta = Math.max(Math.tan((thetaDeg * Math.PI) / 180), 0.15);
  const strutForceTotalKN = N_up_ULS_kN / sinTheta;
  const strutForcePerLegKN = strutForceTotalKN / 4;

  const wtNodeMm = Math.min(Math.max(2 * (h - dBotAvgMm), 200), 0.25 * h);
  const strutWidthMm = (cxUp / 2) * sinTheta + wtNodeMm * Math.cos((thetaDeg * Math.PI) / 180);
  const strutBreadthMm = Math.max(cyUp, 600);
  const sigmaStrutMPa = (strutForcePerLegKN * 1000) / (strutBreadthMm * Math.max(strutWidthMm, 1));

  const fceStrutMPa = 0.32 * fcu; // Eq. 6.74 (m = 1.0)
  const fceNodeCCCMPa = 0.45 * fcu; // Eq. 6.75
  const fceNodeCTTMPa = 0.32 * fcu; // Eq. 6.77
  const fcbBeddedMPa = 0.4 * fcu; // Eq. 6.79
  const strutUtilRatio = sigmaStrutMPa / Math.max(fceStrutMPa, 0.1);

  const sigmaBearUpperMPa = (N_up_ULS_kN * 1000) / (cxUp * cyUp);
  const sigmaBearLowerMPa = (V_lower_ULS_kN * 1000) / (cxLow * cyLow);

  const effTieBandM = Math.min(ly / 2, (cyUp + 2 * dBotAvgMm) / 1000);
  const totalHorizontalTieKN = N_up_ULS_kN / 2 / tanTheta;
  const tieForcePerM_kN = totalHorizontalTieKN / Math.max(effTieBandM, 1.0);
  const AsTieReqMm2PerM = (tieForcePerM_kN * 1000) / (0.87 * fy); // Eq. 6.81
  const AsProvBottomMm2PerM = Math.min(AsProvX, AsProvY);
  const tieUtilRatio = AsProvBottomMm2PerM > 0 ? AsTieReqMm2PerM / AsProvBottomMm2PerM : 99;

  // Cl. 6.9.3.5 Minimum orthogonal steel >= 0.25% (strict comparison; report both combined & each-face)
  const rhoBotProvidedPct = (AsProvBottomMm2PerM / (1000 * h)) * 100;
  const rhoTopProvidedPct = (AsProvTop / (1000 * h)) * 100;
  const rhoProvidedBothFacesPct = ((AsProvBottomMm2PerM + AsProvTop) / (1000 * h)) * 100;
  const rhoStmMinPct = 0.25;
  const rhoEachFaceMinPct = 0.25;
  const stmMinSteelOk = rhoProvidedBothFacesPct >= rhoStmMinPct;
  const eachFaceMinSteelOk = rhoBotProvidedPct >= rhoEachFaceMinPct && rhoTopProvidedPct >= rhoEachFaceMinPct;

  const isMassConcrete = h >= 1000;
  const storeyBelowM = Math.max(inputs.transferStoreyHeightBelowM ?? 6.0, 2.5);
  const lateralDriftLimitMm = (storeyBelowM * 1000) / 700;

  // Strict PASS/FAIL threshold checks — ZERO 1e-6 padding!
  const failFlags = [
    upperPunching.status === 'FAIL',
    lowerPunching.status === 'FAIL',
    strutUtilRatio > 1.0,
    sigmaBearUpperMPa > fcbBeddedMPa,
    sigmaBearLowerMPa > fcbBeddedMPa,
    tieUtilRatio > 1.0,
    !stmMinSteelOk,
    strips.some((s) => s.status === 'FAIL'),
  ];
  const notAssessedLocal =
    upperPunching.status === 'NOT_ASSESSED' || lowerPunching.status === 'NOT_ASSESSED';
  const warnFlags = [
    upperPunching.status === 'WARN',
    lowerPunching.status === 'WARN',
    !thetaWithin25To60,
    !eachFaceMinSteelOk,
    strips.some((s) => s.status === 'WARN'),
  ];

  const anyFail = failFlags.some(Boolean);
  const localCheckStatus: TransferSlabResult['localCheckStatus'] = anyFail
    ? 'FAIL'
    : notAssessedLocal
    ? 'NOT_ASSESSED'
    : warnFlags.some(Boolean)
    ? 'WARN'
    : 'PASS';

  // P0 Honest Global Gating
  const unassessedItems = [
    '整板三維支承反力分佈與有限元分析（本模組下柱反力按重複內柱附屬面積 V_low = N_up + w·Lx·Ly 估算，3D 視口四角柱僅為示意）',
    'Cl. 6.9.2 / Fig. 6.21 三維壓拉桿節點幾何、實際支承偏心角及底層拉桿全錨固詳圖',
    'Cl. 6.1.5.7 沖切抗剪箍筋多圈佈置與實配錨固（v1 > vc 時只列出理論 Asv 需求，未驗收實配箍筋）',
    'Cl. 5.5(c)(f)(g) 整棟相對側移、柱軸向壓縮差、長期徐變撓度及 Cl. 7.2.4 水化熱溫控計算',
  ];
  const unassessedItemsEn = [
    'Global 3D support reaction distribution / FEA (lower reaction uses repeated interior tributary-cell V_low = N_up + w*Lx*Ly; 3D four-corner visual is schematic)',
    'Cl. 6.9.2 / Fig. 6.21 3D STM nodal geometry, actual support coordinates, and tie bar anchorage detailing',
    'Cl. 6.1.5.7 multi-perimeter provided punching links & anchorage (only theoretical Asv demand is computed when v1 > vc)',
    'Cl. 5.5(c)(f)(g) actual building lateral drift, differential column shortening, long-term creep deflection, and Cl. 7.2.4 thermal analysis',
  ];

  const globalVerdict: TransferSlabResult['globalVerdict'] = anyFail ? 'FAIL' : 'NOT_ASSESSED';
  const status: TransferSlabResult['status'] = globalVerdict;

  const warnings: string[] = [];
  const warningsEn: string[] = [];

  if (unsupportedOpenings) {
    warnings.push('多孔／無效孔數未評估：單一矩形孔扣減只作診斷，不輸出多孔局部 PASS。');
    warningsEn.push('Multiple openings / invalid count NOT ASSESSED; one-rectangle deduction is diagnostic only.');
  }

  if (upperPunching.status === 'FAIL') {
    warnings.push(
      `上層轉換柱向下沖切破壞：柱面剪應力 v₀ = ${upperPunching.v0FaceMPa.toFixed(2)} MPa（上限 ${upperPunching.vMaxLimitMPa.toFixed(2)} MPa）或 1.5d 圈超過 2vc。`
    );
    warningsEn.push(
      `Upper transferred column punching FAIL: v0 = ${upperPunching.v0FaceMPa.toFixed(2)} MPa (limit ${upperPunching.vMaxLimitMPa.toFixed(2)} MPa) or v1 > 2vc.`
    );
  }
  if (lowerPunching.status === 'FAIL') {
    warnings.push(
      `下層支承柱向上沖切破壞：柱面剪應力 v₀ = ${lowerPunching.v0FaceMPa.toFixed(2)} MPa（上限 ${lowerPunching.vMaxLimitMPa.toFixed(2)} MPa，${lowerPunching.useExactMomentTransfer ? `含 Eq. 6.40/6.41 Mt = ${lowerPunching.Mt_kNm.toFixed(1)} kNm` : `β = ${lowerPunching.betaFace.toFixed(2)}`}）或 1.5d 圈超過 2vc。`
    );
    warningsEn.push(
      `Lower supporting column punching FAIL: v0 = ${lowerPunching.v0FaceMPa.toFixed(2)} MPa (limit ${lowerPunching.vMaxLimitMPa.toFixed(2)} MPa${lowerPunching.useExactMomentTransfer ? `, incl. Eq. 6.40/6.41 Mt = ${lowerPunching.Mt_kNm.toFixed(1)} kNm` : ''}) or v1 > 2vc.`
    );
  }
  if (overlappingFootprints) {
    warnings.push(
      `邊柱／角柱上下受力區與 1.5d 沖切周界相交（NOT ASSESSED）：現輸入幾何下柱 1.5d 控制區截入上柱受力面，不可用單柱內柱模型發出 PASS；須以合併／截斷自由體或實體有限元覆核。`
    );
    warningsEn.push(
      `Edge/corner overlapping loaded footprints (NOT ASSESSED): 1.5d punching zone intersects opposing column footprint; cannot issue single-column PASS. Verify with combined free-body / 3D FEA.`
    );
  }
  if (openingEval.within6d && !openingEval.ignoredSmall) {
    warnings.push(
      `下層柱 6d 範圍內存在開孔（Fig. 6.14）：已由下柱 1.5d 臨界周界 u₁ = ${lowerPunching.u1GrossMm.toFixed(1)} mm 扣減放射無效長度 ${openingEval.deductMm.toFixed(1)} mm → u₁,eff = ${lowerPunching.u1Mm.toFixed(1)} mm（未扣減開孔本身面荷載空洞）。`
    );
    warningsEn.push(
      `Opening within 6d of lower column (Fig. 6.14): deducted ${openingEval.deductMm.toFixed(1)} mm from u1 = ${lowerPunching.u1GrossMm.toFixed(1)} mm -> u1,eff = ${lowerPunching.u1Mm.toFixed(1)} mm.`
    );
  }
  if (strutUtilRatio > 1.0) {
    warnings.push(
      `轉換板三維斜壓桿試算壓應力超限：σ_strut = ${sigmaStrutMPa.toFixed(2)} MPa > f_ce = 0.32 f_cu = ${fceStrutMPa.toFixed(2)} MPa（Cl. 6.9.3.1 Eq. 6.74）。`
    );
    warningsEn.push(
      `Transfer plate 3D STM trial strut stress ${sigmaStrutMPa.toFixed(2)} MPa > 0.32 fcu = ${fceStrutMPa.toFixed(2)} MPa (Cl. 6.9.3.1 Eq. 6.74).`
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
      `轉換板底部拉桿多層主筋不足：STM 需求 As,tie = ${AsTieReqMm2PerM.toFixed(0)} mm²/m > 實配 ${AsProvBottomMm2PerM.toFixed(0)} mm²/m（Cl. 6.9.3.4 Eq. 6.81）。`
    );
    warningsEn.push(
      `Transfer plate bottom STM tie insufficient: As,tie = ${AsTieReqMm2PerM.toFixed(0)} mm2/m > provided ${AsProvBottomMm2PerM.toFixed(0)} mm2/m (Eq. 6.81).`
    );
  }
  if (!stmMinSteelOk) {
    warnings.push(
      `轉換板上下合計正交配筋率 ${rhoProvidedBothFacesPct.toFixed(3)}% 低於 Cl. 6.9.3.5 最低要求 0.25%。`
    );
    warningsEn.push(
      `Transfer plate combined orthogonal steel ratio ${rhoProvidedBothFacesPct.toFixed(3)}% < 0.25% minimum (Cl. 6.9.3.5).`
    );
  } else if (!eachFaceMinSteelOk) {
    warnings.push(
      `Cl. 6.9.3.5 每面獨立配筋提示：上下合計 ${rhoProvidedBothFacesPct.toFixed(3)}% ≥ 0.25%，但單面配筋率（底 ${rhoBotProvidedPct.toFixed(3)}%／頂 ${rhoTopProvidedPct.toFixed(3)}%）低於保守的「每面 0.25% bh」詮釋，請 RSE 確認每面防裂鋼筋要求。`
    );
    warningsEn.push(
      `Cl. 6.9.3.5 each-face note: combined ratio ${rhoProvidedBothFacesPct.toFixed(3)}% >= 0.25%, but single-face ratio (bot ${rhoBotProvidedPct.toFixed(3)}% / top ${rhoTopProvidedPct.toFixed(3)}%) is below conservative 0.25% per face.`
    );
  }
  if (!thetaWithin25To60) {
    warnings.push(
      `三維壓拉桿試算傾角 θ = ${thetaDeg.toFixed(1)}° 超出屋宇署 Cl. 6.9.2 範圍 25° ≤ θ ≤ 60°。`
    );
    warningsEn.push(
      `3D STM trial strut angle theta = ${thetaDeg.toFixed(1)} deg outside HK BD Cl. 6.9.2 range 25..60 deg.`
    );
  }
  if (isMassConcrete) {
    warnings.push(
      `大體積混凝土早期水化熱控制提示（h = ${h} mm ≥ 1000 mm，Cl. 7.2.4 & Cl. 5.5）：須規劃分段澆築順序、控制核心與表面溫差 ΔT ≤ 20°C、峰值溫度 ≤ 70°C。`
    );
    warningsEn.push(
      `Mass concrete early thermal advisory (h = ${h} mm >= 1000 mm, Cl. 7.2.4 & Cl. 5.5): control deltaT <= 20 C, peak <= 70 C.`
    );
  }

  warnings.push(
    `轉換板範圍聲明（NOT ASSESSED）：本模組局部驗算結果為 ${localCheckStatus}，但整板支承反力分佈、3D STM 節點／錨固、沖切箍筋詳圖及 Cl. 5.5 長期側移均超出本工具範圍，整體不發出全局 PASS。`
  );
  warningsEn.push(
    `Transfer plate scope notice (NOT ASSESSED): local check status is ${localCheckStatus}; global support reaction distribution, 3D STM nodes/anchorage, provided punching links, and Cl. 5.5 drift/creep are unassessed, so no global PASS is issued.`
  );

  const steps: TraceableStep[] = [
    {
      stepId: 'slab.transfer.loads_depth',
      category: 'LOAD',
      title: '轉換板厚板自重、上層柱荷載與上下獨立多層有效高度（Cl. 5.5）',
      titleEn: 'Transfer Plate Loads & Independent Bottom / Top Multi-Layer Effective Depths',
      symbol: 'N_{up,u}, d_{bot} / d_{top}',
      value: `${N_up_ULS_kN.toFixed(0)} kN · ${dBotAvgMm.toFixed(0)}/${dTopAvgMm.toFixed(0)} mm`,
      unit: `${barLayers}L`,
      formulaKind: 'geometry-load',
      sourcePages: [11, 43],
      formulaLatex: String.raw`g_{sw} = 24.5\,h,\; w_u = 1.4(g_{sw}+g_{\text{fin}}) + 1.6q_k,\; N_{\text{up},u} = 1.4G_{k,\text{up}} + 1.6Q_{k,\text{up}},\; V_{\text{low},u} = N_{\text{up},u} + w_u L_x L_y`,
      substitutionLatex: String.raw`w_u = ${wUlsKPa.toFixed(2)}\text{ kPa},\; N_{\text{up},u} = ${N_up_ULS_kN.toFixed(1)}\text{ kN},\; V_{\text{low},u} = ${V_lower_ULS_kN.toFixed(1)}\text{ kN},\; d_{\text{bot}} = ${dBotAvgMm.toFixed(1)}\text{ mm},\; d_{\text{top}} = ${dTopAvgMm.toFixed(1)}\text{ mm}`,
      workingGroups: [
        {
          id: 'tp-depth',
          title: '① 板底（上柱向下沖切／正彎矩）與板頂（下柱向上沖切／負彎矩）獨立多層有效高度',
          lines: [
            String.raw`\text{Bottom (${barLayers}L T${inputs.barDiaX}/T${inputs.barDiaY}): } d_{x,\text{bot}} = ${dxMm.toFixed(1)},\; d_{y,\text{bot}} = ${dyMm.toFixed(1)} \Rightarrow d_{\text{bot,avg}} = ${dBotAvgMm.toFixed(1)}\text{ mm}`,
            String.raw`\text{Top (${barLayers}L T${inputs.topBarDia}): } p_{\text{top}} = ${layerPitchTopMm.toFixed(0)}\text{ mm},\; d_{x,\text{top}} = ${dxTopMultiMm.toFixed(1)},\; d_{y,\text{top}} = ${dyTopMultiMm.toFixed(1)} \Rightarrow d_{\text{top,avg}} = ${dTopAvgMm.toFixed(1)}\text{ mm}`,
          ],
        },
        {
          id: 'tp-loads',
          title: '② 重複內柱附屬面積假設荷載（非整棟 3D FEA 反力）',
          lines: [
            String.raw`N_{\text{up},u} = 1.4(${N_up_Gk_kN.toFixed(1)}) + 1.6(${N_up_Qk_kN.toFixed(1)}) = ${N_up_ULS_kN.toFixed(1)}\text{ kN}`,
            String.raw`V_{\text{low},u,\text{trib}} = ${N_up_ULS_kN.toFixed(1)} + ${wUlsKPa.toFixed(2)} \times ${lx.toFixed(2)} \times ${ly.toFixed(2)} = ${V_lower_ULS_kN.toFixed(1)}\text{ kN}`,
            String.raw`\text{Cl. 5.5(g) 側向位移限值 } \Delta_{\text{lat}} \le H_s / 700 = ${storeyBelowM.toFixed(2)}\text{ m} / 700 = ${lateralDriftLimitMm.toFixed(1)}\text{ mm}\;(\text{實際側移未評估})`,
          ],
        },
      ],
      status: 'INFO',
      note: `上下層鋼筋直徑不同時分別計算 d_bot,avg（${dBotAvgMm.toFixed(1)} mm，用於上柱向下沖切）及 d_top,avg（${dTopAvgMm.toFixed(1)} mm，用於下柱向上沖切）。下柱反力採用重複內柱附屬面積假設，須由獨立整棟結構分析核實。`,
      noteEn: `Bottom (d_bot=${dBotAvgMm.toFixed(1)} mm) and top (d_top=${dTopAvgMm.toFixed(1)} mm) multi-layer centroids are computed independently. Lower support reaction uses a repeated interior tributary-cell assumption and requires independent global analysis.`,
      copSource: makeTpCopRef(
        'Section 5 — Transfer Structures',
        'Cl. 5.5(a)–(i) & Table 2.1',
        57,
        undefined,
        'Cl. 5.5 (printed p.43 / PDF p.57)',
        false
      ),
    },
    {
      stepId: 'slab.transfer.dual_punching',
      category: 'SHEAR',
      title: '雙重沖切抗剪檢核：上柱向下 + 下柱向上（Eq. 6.40–6.45, Fig. 6.14–6.15）',
      titleEn: 'Dual Punching Shear: Upper DOWN & Lower UP (Eq. 6.40–6.45, Fig. 6.14–6.15)',
      symbol: 'v_0, v_1 / v_c',
      value: `Up ${upperPunching.v1MPa.toFixed(3)} · Low v₀=${lowerPunching.v0FaceMPa.toFixed(2)} / v₁=${lowerPunching.v1MPa.toFixed(3)}`,
      unit: 'MPa',
      sourcePages: [49, 71, 73],
      formulaLatex: String.raw`v_0 = \frac{V_{\text{eff,face}}}{u_0 d} \le \min(0.8\sqrt{f_{cu}}, 7.0)\;(\text{Eq. 6.42}),\quad v_1 = \frac{V_{\text{eff},1.5d}}{u_{1,\text{eff}} d} \le v_c\;(\text{Table 6.3}),\quad V_{\text{eff}} = V_t\!\left(k_0 + \frac{1.5 M_t}{V_t x_{sp}}\right)\;(\text{Eq. 6.40/6.41})`,
      substitutionLatex: String.raw`\text{Up}(d=${dBotAvgMm.toFixed(0)}): v_0=${upperPunching.v0FaceMPa.toFixed(3)},\; v_1=${upperPunching.v1MPa.toFixed(4)}/v_c=${upperPunching.vcMPa.toFixed(4)};\; \text{Low}(d=${dTopAvgMm.toFixed(0)}, \text{${inputs.columnLocation}}): v_0=${lowerPunching.v0FaceMPa.toFixed(3)}/${lowerPunching.vMaxLimitMPa.toFixed(3)},\; v_1=${lowerPunching.v1MPa.toFixed(4)}/v_c=${lowerPunching.vcMPa.toFixed(4)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tp-punch-up',
          title: `① 上層轉換柱向下沖切（板底 d_bot = ${dBotAvgMm.toFixed(1)} mm，計入同向面載 +w·A_inside）`,
          lines: [
            String.raw`u_{0,\text{up}} = ${upperPunching.u0Mm.toFixed(1)}\text{ mm},\; u_{1,\text{up}} = ${upperPunching.u1Mm.toFixed(1)}\text{ mm},\; A_{\text{in}} = ${upperPunching.AinsideM2.toFixed(3)}\text{ m}^2`,
            String.raw`V_{1,\text{up}} = N_{\text{up}} + w_u A_{\text{in}} = ${N_up_ULS_kN.toFixed(2)} + ${wUlsKPa.toFixed(2)}\times ${upperPunching.AinsideM2.toFixed(3)} = ${upperPunching.Vcut1_kN.toFixed(2)}\text{ kN}`,
            String.raw`v_{0,\text{up}} = ${upperPunching.v0FaceMPa.toFixed(4)} \text{ vs } ${upperPunching.vMaxLimitMPa.toFixed(4)}\text{ MPa},\; v_{1,\text{up}} = ${upperPunching.v1MPa.toFixed(4)} \text{ vs } v_c = ${upperPunching.vcMPa.toFixed(4)}\text{ MPa}\;(\text{Ratio } ${upperPunching.v1OverVc.toFixed(4)})`,
          ],
        },
        {
          id: 'tp-punch-low',
          title: `② 下層支承柱向上沖切（${inputs.columnLocation}，板頂 d_top = ${dTopAvgMm.toFixed(1)} mm，${lowerPunching.useExactMomentTransfer ? `Eq. 6.40/6.41 Mt = ${lowerPunching.Mt_kNm.toFixed(1)} kNm` : `β = ${lowerPunching.betaFace.toFixed(2)}`}）`,
          lines: [
            String.raw`u_{0,\text{low}} = ${lowerPunching.u0Mm.toFixed(1)}\text{ mm},\; u_{1,\text{gross}} = ${lowerPunching.u1GrossMm.toFixed(1)}\text{ mm},\; \Delta u_{\text{open}} = ${lowerPunching.u1OpeningDeductMm.toFixed(2)}\text{ mm} \Rightarrow u_{1,\text{eff}} = ${lowerPunching.u1Mm.toFixed(2)}\text{ mm}`,
            String.raw`V_{\text{eff,face}} = ${lowerPunching.VeffFace_kN.toFixed(2)}\text{ kN},\; V_{1,\text{cut}} = R - w_u A_{\text{in}} = ${lowerPunching.Vcut1_kN.toFixed(2)}\text{ kN},\; V_{\text{eff},1.5d} = ${lowerPunching.Veff15d_kN.toFixed(2)}\text{ kN}`,
            String.raw`v_{0,\text{low}} = ${lowerPunching.v0FaceMPa.toFixed(4)} \text{ vs } ${lowerPunching.vMaxLimitMPa.toFixed(4)}\text{ MPa},\; v_{1,\text{low}} = ${lowerPunching.v1MPa.toFixed(4)} \text{ vs } v_c = ${lowerPunching.vcMPa.toFixed(4)}\text{ MPa}\;(\text{Ratio } ${lowerPunching.v1OverVc.toFixed(4)})`,
          ],
        },
      ],
      status: punchingStatus,
      note: `雙重沖切分別採用板底有效高度 d_bot（上柱向下＋同向面荷載）與板頂有效高度 d_top（下柱向上－反向面荷載），支援 Fig. 6.15 邊／角柱截斷周界、Eq. 6.40/6.41 柱端彎矩傳遞與 Fig. 6.14 開孔放射扣減；採嚴格原值比較（無 1e-6 平移）。`,
      noteEn: `Dual punching uses independent bottom depth d_bot (upper column DOWN + enclosed downward load) and top depth d_top (lower column UP - opposing load), with Fig. 6.15 edge/corner truncation, Eq. 6.40/6.41 moment transfer, Fig. 6.14 opening deduction, and strict raw thresholds.`,
      copSource: makeTpCopRef(
        'Section 6 — Transfer Plate Dual Punching Shear',
        'Cl. 6.1.5.6 – Cl. 6.1.5.7 & Table 6.3',
        87,
        'Eq. 6.40 – 6.45',
        'Table 6.3 (p. 49), Fig. 6.11–6.15 (printed p. 71–76)',
        false
      ),
    },
    {
      stepId: 'slab.transfer.stm_3d',
      category: 'AXIAL',
      title: '轉換板三維壓拉桿試算與承壓檢核（Cl. 6.9, 2024 年 4 月修訂）',
      titleEn: 'Transfer Plate Trial 3D STM & Bearing Check (Cl. 6.9, Apr 2024 Amend.)',
      symbol: 'θ, σ_s, A_{s,tie}',
      value: `${thetaDeg.toFixed(1)}° · ${sigmaStrutMPa.toFixed(2)}/${fceStrutMPa.toFixed(1)} MPa`,
      unit:
        strutUtilRatio > 1.0 ||
        sigmaBearUpperMPa > fcbBeddedMPa ||
        sigmaBearLowerMPa > fcbBeddedMPa ||
        tieUtilRatio > 1.0 ||
        !stmMinSteelOk
          ? 'FAIL'
          : 'TRIAL STM',
      formulaKind: 'numerical',
      formulaLatex: String.raw`\theta = \arctan\!\left(\frac{0.85 d_{\text{bot}}}{a_h}\right) \in [25^\circ, 60^\circ],\; f_{ce,\text{strut}} = 0.32 m f_{cu},\; f_{cb} = 0.40 m f_{cu},\; A_{s,\text{tie}} = \frac{T_{\text{tie}}}{0.87 f_y}`,
      substitutionLatex: String.raw`\theta = ${thetaDeg.toFixed(1)}^\circ,\; \sigma_{\text{strut}} = ${sigmaStrutMPa.toFixed(2)} \text{ vs } ${fceStrutMPa.toFixed(2)}\text{ MPa},\; \sigma_{b,\text{up/low}} = ${sigmaBearUpperMPa.toFixed(2)}/${sigmaBearLowerMPa.toFixed(2)} \text{ vs } ${fcbBeddedMPa.toFixed(2)}\text{ MPa}`,
      workingGroups: [
        {
          id: 'tp-stm-strut',
          title: '① 試定對稱四壓桿平衡與壓應力（Eq. 6.74，不含支點坐標／節點細部認證）',
          lines: [
            String.raw`a_h = ${ahOffsetMm.toFixed(0)}\text{ mm},\quad z_{\text{stm}} = 0.85(${dBotAvgMm.toFixed(1)}) = ${zStmMm.toFixed(1)}\text{ mm} \Rightarrow \theta = ${thetaDeg.toFixed(2)}^\circ`,
            String.raw`C_{s,\text{leg}} = \frac{N_{\text{up},u}}{4\sin\theta} = ${strutForcePerLegKN.toFixed(1)}\text{ kN},\quad \sigma_{\text{strut}} = ${sigmaStrutMPa.toFixed(2)} \text{ vs } f_{ce} = ${fceStrutMPa.toFixed(2)}\text{ MPa}\;(\text{Util } ${(strutUtilRatio * 100).toFixed(1)}\%)`,
          ],
        },
        {
          id: 'tp-stm-tie',
          title: '② 柱面承壓（Eq. 6.79）、底層拉桿（Eq. 6.81）與 Cl. 6.9.3.5 配筋率',
          lines: [
            String.raw`\sigma_{b,\text{up}} = ${sigmaBearUpperMPa.toFixed(2)}\text{ MPa},\; \sigma_{b,\text{low}} = ${sigmaBearLowerMPa.toFixed(2)}\text{ MPa} \text{ vs } f_{cb} = 0.40(${fcu}) = ${fcbBeddedMPa.toFixed(2)}\text{ MPa}`,
            String.raw`T_{\text{tie}} = ${tieForcePerM_kN.toFixed(1)}\text{ kN/m} \Rightarrow A_{s,\text{tie,req}} = ${AsTieReqMm2PerM.toFixed(0)}\text{ mm}^2/\text{m} \text{ vs } A_{s,\text{prov}} = ${AsProvBottomMm2PerM.toFixed(0)}\text{ mm}^2/\text{m}`,
            String.raw`\rho_{\text{both}} = ${rhoProvidedBothFacesPct.toFixed(3)}\%\;(\text{底 } ${rhoBotProvidedPct.toFixed(3)}\% / \text{頂 } ${rhoTopProvidedPct.toFixed(3)}\%) \text{ vs } 0.250\%\;(\text{Cl. 6.9.3.5})`,
          ],
        },
      ],
      status:
        strutUtilRatio > 1.0 ||
        sigmaBearUpperMPa > fcbBeddedMPa ||
        sigmaBearLowerMPa > fcbBeddedMPa ||
        tieUtilRatio > 1.0 ||
        !stmMinSteelOk
          ? 'FAIL'
          : !thetaWithin25To60
          ? 'WARN'
          : 'NOT_ASSESSED',
      note: `此四壓桿計算屬對稱理想桁架試算（節點斷面由試定幾何估算，3D 視口四角柱僅為示意，不等於實體支點座標與 Fig. 6.21 節點認證）；任何局部超限仍即時判 FAIL，其餘保持 NOT ASSESSED 待 RSE 覆核。`,
      noteEn: `Idealized symmetric 4-strut trial model (schematic 3D viewport does not verify actual support coordinates or Fig. 6.21 nodal geometry). Exceedances fail-close as FAIL; non-failing checks remain NOT ASSESSED pending RSE verification.`,
      copSource: makeTpCopRef(
        'Section 6 — Strut-and-Tie System (Apr 2024 Amend.)',
        'Cl. 6.9.2, Cl. 6.9.3.1 – Cl. 6.9.3.5',
        7,
        'Eq. 6.74 – 6.81',
        'Fig. 6.21 – 6.25 (Apr 2024 Amend. p. 6–11)',
        true
      ),
    },
    {
      stepId: 'slab.transfer.scope_gate',
      category: 'DETAILING',
      title: '轉換板全局判定邊界與未評估項目（P0 誠實聲明）',
      titleEn: 'Transfer Plate Global Scope Gate & Unassessed Items (P0 Honesty Gate)',
      symbol: 'Verdict',
      value: globalVerdict === 'NOT_ASSESSED' ? `LOCAL ${localCheckStatus} · GLOBAL NOT ASSESSED` : globalVerdict,
      unit: '-',
      formulaKind: 'numerical',
      sourcePages: [43],
      formulaLatex: String.raw`\text{Global Verdict} = \begin{cases} \text{FAIL} & \text{if any required local check fails} \\ \text{NOT\_ASSESSED} & \text{otherwise (global FEA reactions, STM nodes, links \& Cl. 5.5 drift outside scope)} \end{cases}`,
      substitutionLatex: String.raw`\text{Local checks} = \text{${localCheckStatus.replace('_', '\\_')}},\quad \text{Global verdict} = \text{${globalVerdict.replace('_', '\\_')}}`,
      status: globalVerdict,
      note: `未由本工具驗證而須由 RSE 另行覆核項目：${unassessedItems.join('；')}。`,
      noteEn: `Items outside this solver requiring independent RSE verification: ${unassessedItemsEn.join('; ')}.`,
      copSource: makeTpCopRef(
        'Section 5 & 6 — Transfer Plate Scope',
        'Cl. 5.5(a)–(i), Cl. 6.1.5.7 & Cl. 6.9.2',
        57,
        undefined,
        'Cl. 5.5 (printed p.43 / PDF p.57)',
        false
      ),
    },
  ];

  const greatestOpeningWidthMm = Math.max(inputs.openingWidthXmm, inputs.openingWidthYmm);
  const smallOpeningLimitMm = Math.min(cxLow / 4, cyLow / 4, h / 2);
  const widthEligible = greatestOpeningWidthMm < smallOpeningLimitMm;
  const clearXmm = Math.max(0, Math.abs(inputs.openingOffsetXmm) - cxLow/2 - inputs.openingWidthXmm/2);
  const clearYmm = Math.max(0, Math.abs(inputs.openingOffsetYmm) - cyLow/2 - inputs.openingWidthYmm/2);
  const nearestOpeningDistanceMm = Math.hypot(clearXmm, clearYmm);
  steps.push({
    stepId: 'slab.transfer.opening.width_guard', category: 'SHEAR',
    title: '單孔例外寬度條件：h≠d，未核實鄰柱不豁免',
    titleEn: 'Single-Hole Width Condition: h Is Not d; Unverified Adjacency Is Not Exempt',
    symbol: 'w_max < min(c/4,h/2)', value: greatestOpeningWidthMm, unit: 'mm',
    sourcePages: [75],
    formulaLatex: String.raw`w_{max}=\max(w_x,w_y)<\min(c_x/4,c_y/4,h/2)`,
    substitutionLatex: String.raw`\max(${inputs.openingWidthXmm},${inputs.openingWidthYmm})=${greatestOpeningWidthMm}\text{ mm},\quad \min(${cxLow}/4,${cyLow}/4,${h}/2)=${smallOpeningLimitMm}\text{ mm};\quad d_{top}=${dTopAvgMm}\text{ mm}`,
    status: 'INFO',
    note: `原文為單孔、鄰柱、strict <、總厚h。寬度條件=${widthEligible}；孔數宣告=${openingCount}。本模型沒有經核實的鄰柱定義／證據，寬度符合也不採豁免；多孔聯集未評估。`,
    noteEn: `Width ${widthEligible ? 'eligible' : 'ineligible'} under strict < and overall h, not effective d. Single hole AND adjacent to column are also required. No verified adjacency contract/evidence: exception NOT CREDITED. Declared count=${openingCount}; multiple-hole union not assessed.`,
    copSource: { ...makeTpCopRef('Section 6 — Punching Openings', 'Cl. 6.1.5.7(g)', 89),
      applicabilityGuard: 'Single hole adjacent to column; greatest width strictly less than min(column side/4, slab overall depth/2). No exception without verified conditions.' },
  }, {
    stepId: 'slab.transfer.opening.radial', category: 'SHEAR',
    title: '孔洞最近邊距及徑向扣減（幾何數值算法）',
    titleEn: 'Nearest-Edge Opening Distance and Radial Deduction (Numerical Geometry)',
    symbol: 'Delta u', value: openingEval.deductMm, unit: 'mm', formulaKind: 'numerical', sourcePages: [76],
    formulaLatex: String.raw`r_{clear}<6d_{top},\quad u_{1,eff}=u_{1,gross}-\Delta u_{radial}`,
    substitutionLatex: String.raw`r_{clear}=\sqrt{${clearXmm}^2+${clearYmm}^2}=${nearestOpeningDistanceMm}\text{ mm};\quad 6d=${6*dTopAvgMm}\text{ mm};\quad u_{1,eff}=${lowerPunching.u1GrossMm}-${lowerPunching.u1OpeningDeductMm}=${lowerPunching.u1Mm}\text{ mm}`,
    workingGroups: [{ id: 'tp-opening-method', title: 'CoP trigger versus software geometry', lines: [
      String.raw`O=(0,0):\ \text{loaded-area centroid; rays to rectangle corners}`,
      String.raw`\text{nearest edge-to-edge distance, not centroid distance; trigger is strict }<6d`,
    ] }],
    status: unsupportedOpenings ? 'NOT_ASSESSED' : 'INFO',
    note: `${unsupportedOpenings ? lowerPunching.notAssessedReason + '。' : ''}觸發條文Cl.(g)在印刷75／PDF89；Fig6.14在印刷76／PDF90。射線與矩形周界交段是軟件數值算法，非BD提供的通用polygon／多孔重疊原式。6d等號不觸發。未扣面荷載孔洞空洞。`,
    noteEn: `${unsupportedOpenings ? lowerPunching.notAssessedReasonEn + '. ' : ''}Cl.(g): printed75/PDF89; Fig6.14: printed76/PDF90. Rectangle ray/segment clipping is a software algorithm. Strict <6d from nearest loaded-area edge; equality is outside trigger. No multi-hole union or area-load void subtraction is verified.`,
    copSource: { ...makeTpCopRef('Section 6 — Punching Openings', 'Cl. 6.1.5.7(g)', 90, undefined, 'Fig. 6.14'),
      applicabilityGuard: 'One rectangular opening; rays originate at loaded-area centroid; trigger from nearest edge-to-edge distance <6d. Multiple openings NOT_ASSESSED.' },
  }, {
    stepId: 'slab.transfer.punching.face', category: 'SHEAR',
    title: '上／下柱面應力原式（Eq.6.42，u0）', titleEn: 'Upper/Lower Face Stress Equation (Eq.6.42, u0)',
    symbol: 'v0', value: lowerPunching.v0FaceMPa, unit: 'MPa', sourcePages: [73],
    formulaLatex: String.raw`v_0=1000V_{eff,face}/(u_0d)\le\min(0.8\sqrt{f_{cu}},7)`,
    substitutionLatex: String.raw`v_{0,up}=1000(${upperPunching.VeffFace_kN})/(${upperPunching.u0Mm}\times${dBotAvgMm})=${upperPunching.v0FaceMPa};\quad v_{0,low}=1000(${lowerPunching.VeffFace_kN})/(${lowerPunching.u0Mm}\times${dTopAvgMm})=${lowerPunching.v0FaceMPa}\text{ MPa}`,
    status: upperPunching.v0FaceMPa > upperPunching.vMaxLimitMPa || lowerPunching.v0FaceMPa > lowerPunching.vMaxLimitMPa ? 'FAIL' : 'PASS',
    note: 'Eq6.42（印刷73／PDF87）只綁柱面周長u0；Veff彎矩傳遞需求另依Cl.6.1.5.6，孔洞扣減另行顯示。',
    noteEn: 'Eq6.42 is face u0 stress only; moment-transfer demand and opening geometry have separate provenance.',
    copSource: { ...makeTpCopRef('Section 6 — ULS Punching', 'Cl. 6.1.5.7(b)', 87, 'Eq. 6.42'),
      applicabilityGuard: 'Column-face perimeter; appropriate coexistent Veff from Cl.6.1.5.6; no capacity padding.' },
  }, {
    stepId: 'slab.transfer.punching.outer', category: 'SHEAR',
    title: '上／下外周應力原式（Eq.6.43，u1,eff）', titleEn: 'Upper/Lower Outer Stress Equation (Eq.6.43, u1,eff)',
    symbol: 'v1', value: lowerPunching.v1MPa, unit: 'MPa', sourcePages: [73],
    formulaLatex: String.raw`v_1=1000V_{eff,1.5d}/(u_{1,eff}d)`,
    substitutionLatex: String.raw`v_{1,up}=1000(${upperPunching.Veff15d_kN})/(${upperPunching.u1Mm}\times${dBotAvgMm})=${upperPunching.v1MPa};\quad v_{1,low}=1000(${lowerPunching.Veff15d_kN})/(${lowerPunching.u1Mm}\times${dTopAvgMm})=${lowerPunching.v1MPa}\text{ MPa}`,
    status: punchingStatus,
    note: 'Eq6.43（印刷73／PDF87）只綁有效外周應力；vc在Table6.3／PDF63，1.5d在Cl.(f)／PDF88，孔洞／PDF89–90另行。上下受載區重疊是模型guard，不是Fig6.15算法。',
    noteEn: 'Eq6.43 is outer effective-perimeter stress. Table6.3 vc: PDF63; first 1.5d: PDF88; openings: PDF89–90. Loaded-area overlap is a model guard, not Fig6.15.',
    copSource: { ...makeTpCopRef('Section 6 — ULS Punching', 'Cl. 6.1.5.7(c)', 87, 'Eq. 6.43'),
      applicabilityGuard: 'Supported single-column free body; distinct top/bottom depths and opposing/same-sign surface load; multi-hole or loaded-area overlap NOT_ASSESSED.' },
  });

  const transferSlab: TransferSlabResult = {
    applicable: true,
    barLayers,
    layerPitchMm: layerPitchBotX,
    layerPitchTopMm,
    dxMultiMm: dxMm,
    dyMultiMm: dyMm,
    dAvgMm,
    dBotAvgMm,
    dxTopMultiMm,
    dyTopMultiMm,
    dTopAvgMm,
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
    rhoEachFaceMinPct,
    rhoBotProvidedPct,
    rhoTopProvidedPct,
    eachFaceMinSteelOk,
    openingWithin6d: openingEval.within6d,
    openingIgnoredSmall: openingEval.ignoredSmall,
    openingDeductMm: openingEval.deductMm,
    overlappingFootprints,
    isMassConcrete,
    lateralDriftLimitMm,
    localCheckStatus,
    globalVerdict,
    unassessedItems,
    unassessedItemsEn,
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
