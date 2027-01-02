import type { StairInputs } from './stairSolver';
import { analyzeStair } from './stairSolver';
import type { CopSourceRef, HkBarDia, TraceableStep } from '../types/structural';
import { evaluateTable63Vc } from './hkcpMaterials';

export type StairSupportCondition = 'simply_supported' | 'monolithic';

export interface StairDesignOptions {
  lowerLandingM: number; // 0 = no lower landing (straight flight)
  upperLandingM: number; // 0 = no upper landing
  landingThicknessMm: number; // slab thickness of landings
  supportCondition: StairSupportCondition;
  transverseDiaMm: HkBarDia;
  transverseSpacingMm: number;
}

export const DEFAULT_STAIR_DESIGN_OPTIONS: StairDesignOptions = {
  lowerLandingM: 0,
  upperLandingM: 0,
  landingThicknessMm: 175,
  supportCondition: 'simply_supported',
  transverseDiaMm: 10,
  transverseSpacingMm: 200,
};

export type StairCheckStatus = 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED';

export interface StairDesignStation {
  xM: number;
  zone: 'LOWER_LANDING' | 'FLIGHT' | 'UPPER_LANDING';
  mKNm: number;
  vGlobalKN: number;
  vLocalKN: number;
  nLocalKN: number;
}

export interface StairDesignResult {
  valid: boolean;
  blocked: boolean;
  blockReasons: string[];
  hasLandings: boolean;
  // Span & geometry (Cl. 6.6.1.2 Eq. 6.70 or Cl. 6.6.1.3)
  flightRunM: number;
  lowerLandingM: number;
  upperLandingM: number;
  totalHorizontalSpanM: number;
  effectiveSpanM: number;
  flightOccupancyRatio: number;
  wLandingULS_kPa: number;
  wFlightULS_kPa: number;
  rLeftKNPerM: number;
  rRightKNPerM: number;
  xMaxMomentM: number;
  maxMomentKNmPerM: number;
  maxLocalShearKNPerM: number;
  stations: StairDesignStation[];
  // Flexure (Cl. 6.1.2.4 & Cl. 9.3.1.1)
  dMm: number;
  K: number;
  Klimit: number;
  zMm: number;
  asReqMm2PerM: number;
  asMinMm2PerM: number;
  asDesignMm2PerM: number;
  asProvMm2PerM: number;
  flexureUtilization: number;
  flexureStatus: StairCheckStatus;
  // Transverse distribution steel (Cl. 9.3.1.1(a))
  asTransProvMm2PerM: number;
  asTransReqMm2PerM: number;
  transverseStatus: StairCheckStatus;
  // Shear without links (Cl. 6.1.2.5, Table 6.3 Note 2 floor 0.67, fcu cap 80 MPa)
  vShearMPa: number;
  vcMPa: number;
  vMaxMPa: number;
  shearUtilization: number;
  shearStatus: StairCheckStatus;
  // Deflection (Cl. 7.3.4 Tables 7.3–7.4 + Cl. 6.6.2.1 +15% flight bonus)
  basicLD: number;
  fsMPa: number;
  mfTension: number;
  flightBonusFactor: number;
  longSpanFactor: number;
  allowableLD: number;
  actualLD: number;
  deflectionUtilization: number;
  deflectionStatus: StairCheckStatus;
  // Re-entrant corner tension detailing (HKCP Cl. 8.4.4 / HKHA RC Manual §8)
  reentrantCornerActive: boolean;
  cornerTensionKNPerM: number;
  anchorageLengthMm: number;
  reentrantNote: string;
  overallStatus: StairCheckStatus;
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

function statusFromUtil(util: number): StairCheckStatus {
  if (!Number.isFinite(util) || util > 1.0) return 'FAIL';
  if (util > 0.85) return 'WARN';
  return 'PASS';
}

/**
 * Computes exact piecewise-UDL bending moment & shear over [0, L_eff]
 * with lower landing [0, a1] at wL, flight [a1, a2] at wF, upper landing [a2, L_eff] at wL.
 */
function solvePiecewiseSpan(
  lEff: number,
  a1: number,
  a2: number,
  wL: number,
  wF: number,
  cos: number,
  sin: number
): {
  rLeft: number;
  rRight: number;
  xMaxM: number;
  maxM: number;
  stations: StairDesignStation[];
} {
  const seg1 = Math.max(0, Math.min(a1, lEff));
  const seg2End = Math.max(seg1, Math.min(a2, lEff));
  const seg3 = Math.max(0, lEff - seg2End);
  const seg2 = seg2End - seg1;

  const p1 = wL * seg1;
  const p2 = wF * seg2;
  const p3 = wL * seg3;
  const totalW = p1 + p2 + p3;
  // Moments about left support (x = 0)
  const mAboutLeft = p1 * (seg1 / 2) + p2 * (seg1 + seg2 / 2) + p3 * (seg2End + seg3 / 2);
  const rRight = lEff > 0 ? mAboutLeft / lEff : 0;
  const rLeft = totalW - rRight;

  const evalAt = (x: number): StairDesignStation => {
    let loadBefore = 0;
    let momentOfLoad = 0;
    const x1 = Math.min(x, seg1);
    if (x1 > 0) {
      loadBefore += wL * x1;
      momentOfLoad += wL * x1 * (x - x1 / 2);
    }
    if (x > seg1) {
      const x2 = Math.min(x, seg2End) - seg1;
      loadBefore += wF * x2;
      momentOfLoad += wF * x2 * (x - (seg1 + x2 / 2));
    }
    if (x > seg2End) {
      const x3 = x - seg2End;
      loadBefore += wL * x3;
      momentOfLoad += wL * x3 * (x - (seg2End + x3 / 2));
    }
    const vGlobal = rLeft - loadBefore;
    const m = Math.max(0, rLeft * x - momentOfLoad);
    const zone: StairDesignStation['zone'] =
      x < seg1 - 1e-9 ? 'LOWER_LANDING' : x > seg2End + 1e-9 ? 'UPPER_LANDING' : 'FLIGHT';
    const isFlight = zone === 'FLIGHT';
    return {
      xM: x,
      zone,
      mKNm: m,
      vGlobalKN: vGlobal,
      vLocalKN: isFlight ? vGlobal * cos : vGlobal,
      nLocalKN: isFlight ? vGlobal * sin : 0,
    };
  };

  // Exact zero-shear point xMaxM
  let xMaxM = lEff / 2;
  if (rLeft <= p1 && wL > 0) {
    xMaxM = rLeft / wL;
  } else if (rLeft <= p1 + p2 && wF > 0) {
    xMaxM = seg1 + (rLeft - p1) / wF;
  } else if (wL > 0) {
    xMaxM = seg2End + (rLeft - p1 - p2) / wL;
  }
  xMaxM = Math.max(0, Math.min(lEff, xMaxM));
  const maxM = evalAt(xMaxM).mKNm;

  const xs = new Set<number>(Array.from({ length: 41 }, (_, idx) => (lEff * idx) / 40));
  xs.add(seg1);
  xs.add(seg2End);
  xs.add(xMaxM);
  const stations = [...xs].sort((a, b) => a - b).map(evalAt);
  return { rLeft, rRight, xMaxM, maxM, stations };
}

export function analyzeStairDesign(
  inputs: StairInputs,
  options: StairDesignOptions = DEFAULT_STAIR_DESIGN_OPTIONS
): StairDesignResult {
  const base = analyzeStair(inputs);
  const blockReasons: string[] = [];
  if (!base.valid) blockReasons.push(...base.errors);
  if (!Number.isFinite(options.lowerLandingM) || options.lowerLandingM < 0 || options.lowerLandingM > 4.0) {
    blockReasons.push('下平台長度須介乎 0–4.0 m。 / Lower landing length must be in [0, 4.0] m.');
  }
  if (!Number.isFinite(options.upperLandingM) || options.upperLandingM < 0 || options.upperLandingM > 4.0) {
    blockReasons.push('上平台長度須介乎 0–4.0 m。 / Upper landing length must be in [0, 4.0] m.');
  }
  if (!Number.isFinite(options.landingThicknessMm) || options.landingThicknessMm < 100 || options.landingThicknessMm > 450) {
    blockReasons.push('平台板厚須介乎 100–450 mm。 / Landing thickness must be in [100, 450] mm.');
  }
  if (!Number.isFinite(options.transverseSpacingMm) || options.transverseSpacingMm <= options.transverseDiaMm) {
    blockReasons.push('分布筋間距須大於直徑。 / Transverse bar spacing must exceed bar diameter.');
  }

  if (blockReasons.length > 0) {
    return {
      valid: false,
      blocked: true,
      blockReasons,
      hasLandings: false,
      flightRunM: NaN,
      lowerLandingM: options.lowerLandingM,
      upperLandingM: options.upperLandingM,
      totalHorizontalSpanM: NaN,
      effectiveSpanM: NaN,
      flightOccupancyRatio: NaN,
      wLandingULS_kPa: NaN,
      wFlightULS_kPa: NaN,
      rLeftKNPerM: NaN,
      rRightKNPerM: NaN,
      xMaxMomentM: NaN,
      maxMomentKNmPerM: NaN,
      maxLocalShearKNPerM: NaN,
      stations: [],
      dMm: NaN,
      K: NaN,
      Klimit: NaN,
      zMm: NaN,
      asReqMm2PerM: NaN,
      asMinMm2PerM: NaN,
      asDesignMm2PerM: NaN,
      asProvMm2PerM: NaN,
      flexureUtilization: NaN,
      flexureStatus: 'BLOCKED',
      asTransProvMm2PerM: NaN,
      asTransReqMm2PerM: NaN,
      transverseStatus: 'BLOCKED',
      vShearMPa: NaN,
      vcMPa: NaN,
      vMaxMPa: NaN,
      shearUtilization: NaN,
      shearStatus: 'BLOCKED',
      basicLD: NaN,
      fsMPa: NaN,
      mfTension: NaN,
      flightBonusFactor: NaN,
      longSpanFactor: NaN,
      allowableLD: NaN,
      actualLD: NaN,
      deflectionUtilization: NaN,
      deflectionStatus: 'BLOCKED',
      reentrantCornerActive: false,
      cornerTensionKNPerM: NaN,
      anchorageLengthMm: NaN,
      reentrantNote: '',
      overallStatus: 'BLOCKED',
      steps: [],
    };
  }

  const hasLandings = options.lowerLandingM > 0 || options.upperLandingM > 0;
  const flightRunM = base.runM;
  const dMm = base.dMm;
  const totalHorizontalSpanM = options.lowerLandingM + flightRunM + options.upperLandingM;

  // Effective span: Cl. 6.6.1.2 Eq. 6.70 (monolithic with landings) vs Cl. 6.6.1.3 (simply supported)
  let effectiveSpanM: number;
  if (!hasLandings && options.supportCondition === 'simply_supported') {
    effectiveSpanM = base.spanM;
  } else if (options.supportCondition === 'monolithic' && hasLandings) {
    // HKCP-2020 Cl. 6.6.1.2 Eq. 6.70 (printed p.96 / PDF p.110):
    // l_eff = l_a + 0.5 * (min(l_b1, 1.8) + min(l_b2, 1.8))
    effectiveSpanM =
      flightRunM + 0.5 * (Math.min(options.lowerLandingM, 1.8) + Math.min(options.upperLandingM, 1.8));
  } else {
    const clearTotal = totalHorizontalSpanM - (inputs.supportLeftMm + inputs.supportRightMm) / 2000;
    effectiveSpanM = Math.min(totalHorizontalSpanM, Math.max(0.1, clearTotal + dMm / 1000));
  }

  const landingSwKPa = inputs.includeSelfWeight ? 24.5 * (options.landingThicknessMm / 1000) : 0;
  const wLandingULS_kPa = 1.4 * (landingSwKPa + inputs.finishesKPa) + 1.6 * inputs.imposedKPa;
  const wFlightULS_kPa = base.wULS;

  // Proportion landing spans onto effectiveSpanM
  const scaleSpan = totalHorizontalSpanM > 0 ? effectiveSpanM / totalHorizontalSpanM : 1;
  const effLower = options.lowerLandingM * scaleSpan;
  const effFlight = flightRunM * scaleSpan;
  const solved = solvePiecewiseSpan(
    effectiveSpanM,
    effLower,
    effLower + effFlight,
    wLandingULS_kPa,
    wFlightULS_kPa,
    base.cos,
    base.sin
  );

  const maxMomentKNmPerM = !hasLandings && options.supportCondition === 'simply_supported'
    ? base.maxMoment
    : solved.maxM;
  const maxLocalShearKNPerM = !hasLandings && options.supportCondition === 'simply_supported'
    ? base.maxLocalShearKN
    : Math.max(...solved.stations.map((s) => Math.abs(s.vLocalKN)));

  // Flexure (Cl. 6.1.2.4 Eq. 6.7–6.12)
  const K = (maxMomentKNmPerM * 1e6) / (1000 * dMm * dMm * inputs.fcu);
  const Klimit = inputs.fcu <= 45 ? 0.156 : inputs.fcu <= 70 ? 0.12 : 0.094;
  const singlyValid = K <= Klimit;
  const zMm = singlyValid ? Math.min(0.95 * dMm, dMm * (0.5 + Math.sqrt(Math.max(0, 0.25 - K / 0.9)))) : 0.775 * dMm;
  const asReqMm2PerM = (maxMomentKNmPerM * 1e6) / (0.87 * 500 * zMm);
  const asMinMm2PerM = base.asMinMm2 ?? 0.0013 * Math.max((40 * Math.pow(inputs.fcu, 2 / 3)) / 500, 1) * 1000 * inputs.waistMm;
  const asDesignMm2PerM = Math.max(asReqMm2PerM, asMinMm2PerM);
  const asProvMm2PerM = base.asProvMm2 ?? ((Math.PI * inputs.barDiaMm ** 2) / 4) * (1000 / inputs.barSpacingMm);
  const flexureUtilization = singlyValid ? asDesignMm2PerM / asProvMm2PerM : Infinity;
  const flexureStatus: StairCheckStatus = !singlyValid ? 'FAIL' : statusFromUtil(flexureUtilization);

  // Transverse distribution reinforcement (Cl. 9.3.1.1(a): >= max(20% of principal steel, As_min))
  const asTransProvMm2PerM = ((Math.PI * options.transverseDiaMm ** 2) / 4) * (1000 / options.transverseSpacingMm);
  const asTransReqMm2PerM = Math.max(0.2 * asProvMm2PerM, asMinMm2PerM);
  const transverseStatus: StairCheckStatus = asTransProvMm2PerM >= asTransReqMm2PerM ? 'PASS' : 'FAIL';

  // Shear without links (HKCP-2020 Cl. 6.1.2.5, Table 6.3 Note 2: (400/d)^0.25 >= 0.67 without links, fcu cap 80 MPa)
  const stairT63 = evaluateTable63Vc({
    rhoPct: (100 * asProvMm2PerM) / (1000 * dMm),
    dMm,
    fcu: inputs.fcu,
    hasMinShearLinks: false,
  });
  const rhoPct = stairT63.rhoEffPct;
  const depthFactorNoLinks = stairT63.depthFactor;
  const fcuShearFactor = stairT63.strengthFactor;
  const vcMPa = stairT63.vcMPa;
  const vMaxMPa = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0);
  const vShearMPa = (maxLocalShearKNPerM * 1000) / (1000 * dMm);
  const shearUtilization = vcMPa > 1e-9 ? vShearMPa / vcMPa : Infinity;
  const shearStatus: StairCheckStatus =
    vShearMPa > vMaxMPa || shearUtilization > 1.0 ? 'FAIL' : shearUtilization > 0.85 ? 'WARN' : 'PASS';

  // Deflection (Cl. 7.3.4 Tables 7.3–7.4 + Cl. 6.6.2.1 +15% flight bonus)
  const basicLD = options.supportCondition === 'monolithic' ? 26 : 20;
  const fsMPa = (2 / 3) * 500 * Math.min(1.0, asReqMm2PerM / Math.max(1e-6, asProvMm2PerM));
  const mOverBd2 = (maxMomentKNmPerM * 1e6) / (1000 * dMm * dMm);
  const mfTension = Math.min(2.0, Math.max(0.55, 0.55 + (477 - fsMPa) / (120 * (0.9 + mOverBd2))));
  const flightOccupancyRatio = effectiveSpanM > 0 ? Math.min(1.0, flightRunM / effectiveSpanM) : 0;
  const flightBonusFactor = flightOccupancyRatio >= 0.6 ? 1.15 : 1.0; // Cl. 6.6.2.1
  const longSpanFactor = effectiveSpanM > 10 ? 10 / effectiveSpanM : 1.0; // Cl. 7.3.4.3
  const allowableLD = basicLD * mfTension * flightBonusFactor * longSpanFactor;
  const actualLD = (effectiveSpanM * 1000) / dMm;
  const deflectionUtilization = allowableLD > 1e-9 ? actualLD / allowableLD : Infinity;
  const deflectionStatus = statusFromUtil(deflectionUtilization);

  // Re-entrant corner opening-tension detailing (HKCP Cl. 8.4.4 Table 8.4 tension anchorage & HKHA RC Manual §8)
  const reentrantCornerActive = hasLandings;
  // Tension anchorage length L_anc = (0.87*fy / (4 * beta * sqrt(fcu))) * phi, beta=0.50 for Type 2 deformed tension bars (Table 8.4)
  const fbuMPa = 0.5 * Math.sqrt(Math.min(inputs.fcu, 60));
  const anchorageLengthMm = Math.ceil(((0.87 * 500) / (4 * fbuMPa)) * inputs.barDiaMm / 10) * 10;
  const cornerTensionKNPerM = (0.87 * 500 * asReqMm2PerM) / 1000;
  const reentrantNote = reentrantCornerActive
    ? `含上下平台轉折陰角：底部受拉主筋嚴禁於陰角連續彎折（避免產生向外拉脫混凝土保護層的徑向合力 T=${cornerTensionKNPerM.toFixed(1)} kN/m），須於轉折處交叉延伸並伸入受壓區錨固至少 L_anc=${anchorageLengthMm} mm（HKCP Cl. 8.4.4 / Table 8.4）。`
    : '無平台直梯段：不涉及平台轉折陰角拉脫問題（但支座處仍須滿足 Cl. 8.4.4 錨固要求）。';

  const statuses: StairCheckStatus[] = [flexureStatus, transverseStatus, shearStatus, deflectionStatus];
  const overallStatus: StairCheckStatus = statuses.includes('FAIL')
    ? 'FAIL'
    : statuses.includes('WARN')
    ? 'WARN'
    : 'PASS';

  const steps: TraceableStep[] = [
    {
      stepId: 'stair-ext-span',
      category: 'LOAD',
      title: '樓梯有效水平跨度（含可選平台）',
      titleEn: 'Staircase Effective Span (with Optional Landings)',
      symbol: 'l_{eff}',
      value: Number(effectiveSpanM.toFixed(3)),
      unit: 'm',
      formulaLatex:
        options.supportCondition === 'monolithic' && hasLandings
          ? 'l_{eff} = l_a + 0.5(\\min(l_{b1}, 1.8) + \\min(l_{b2}, 1.8))'
          : 'l_{eff} = \\min(L_{total},\\; L_{clear} + d/1000)',
      substitutionLatex: `l_a=${flightRunM.toFixed(2)},\\; l_{b1}=${options.lowerLandingM.toFixed(2)},\\; l_{b2}=${options.upperLandingM.toFixed(2)} \\Rightarrow l_{eff}=${effectiveSpanM.toFixed(3)}\\text{ m}`,
      status: 'INFO',
      sourcePages: [96],
      copSource: copRef(
        'Section 6.6',
        options.supportCondition === 'monolithic' && hasLandings ? 'Cl. 6.6.1.2' : 'Cl. 6.6.1.3',
        96,
        'Monolithic stairs without stringers use Eq. 6.70; simply supported stairs use Cl. 6.6.1.3.',
        options.supportCondition === 'monolithic' && hasLandings ? 'Eq. 6.70' : undefined
      ),
      note: `梯段佔有效跨比例 = ${(flightOccupancyRatio * 100).toFixed(1)}%（w_flight=${wFlightULS_kPa.toFixed(2)}, w_landing=${wLandingULS_kPa.toFixed(2)} kPa）。`,
      noteEn: `Flight occupies ${(flightOccupancyRatio * 100).toFixed(1)}% of effective span.`,
    },
    {
      stepId: 'stair-ext-shear',
      category: 'SHEAR',
      title: '腰板無箍筋抗剪承載力檢核',
      titleEn: 'Waist Slab Shear Capacity Check (No Links)',
      symbol: 'v / v_c',
      value: Number(shearUtilization.toFixed(3)),
      unit: 'ratio',
      formulaLatex: 'v = \\frac{V_{local}}{1000 d} \\le v_c = \\frac{0.79}{1.25}\\rho^{1/3}\\max\\!\\left(\\left(\\frac{400}{d}\\right)^{1/4}, 0.67\\right)\\left(\\frac{\\min(f_{cu},80)}{25}\\right)^{1/3}',
      substitutionLatex: `v = \\frac{${maxLocalShearKNPerM.toFixed(2)}\\times10^3}{1000\\times${dMm.toFixed(1)}} = ${vShearMPa.toFixed(3)}\\text{ MPa} \\le v_c = ${vcMPa.toFixed(3)}\\text{ MPa}\\;(\\rho=${rhoPct.toFixed(2)}\\%,\\; v_{max}=${vMaxMPa.toFixed(2)})`,
      status: shearStatus,
      sourcePages: [49],
      copSource: copRef('Section 6.1.2.5', 'Cl. 6.1.2.5 & Table 6.3 Note 2–3', 49, 'Without shear links: (400/d)^0.25 floor is 0.67; fcu cap is 80 MPa.', 'Eq. 6.19', 'Table 6.3'),
      note: '依 Table 6.3 Note 2，無箍筋板體尺寸係數下限為 0.67（非 1.0），且高強混凝土增益上限為 80 MPa。',
      noteEn: 'Per Table 6.3 Note 2, without links the depth factor floor is 0.67 and fcu cap is 80 MPa.',
    },
    {
      stepId: 'stair-ext-deflection',
      category: 'SLS',
      title: '跨厚比撓度檢核（含 Cl. 6.6.2.1 梯段 +15% 增益）',
      titleEn: 'Span/Effective-Depth Deflection Check (+15% Flight Bonus)',
      symbol: '(l/d) / (l/d)_{allow}',
      value: Number(deflectionUtilization.toFixed(3)),
      unit: 'ratio',
      formulaLatex: '\\left(\\frac{l}{d}\\right)_{allow} = \\left(\\frac{l}{d}\\right)_{basic} \\cdot MF_t \\cdot k_{flight}',
      substitutionLatex: `\\text{Actual } \\frac{${(effectiveSpanM * 1000).toFixed(0)}}{${dMm.toFixed(1)}} = ${actualLD.toFixed(2)} \\le ${basicLD}\\times${mfTension.toFixed(3)}\\times${flightBonusFactor.toFixed(2)} = ${allowableLD.toFixed(2)}\\;(f_s=${fsMPa.toFixed(1)}\\text{ MPa})`,
      status: deflectionStatus === 'BLOCKED' ? 'FAIL' : deflectionStatus,
      sourcePages: [96, 107, 108],
      copSource: copRef('Section 7.3.4 & 6.6.2.1', 'Cl. 7.3.4.2 & 6.6.2.1', 107, 'Basic l/d from Table 7.3; tension MF from Table 7.4; +15% bonus if flight >= 60% of span.', undefined, 'Tables 7.3–7.4'),
      note:
        flightBonusFactor > 1
          ? `梯段佔比 ${(flightOccupancyRatio * 100).toFixed(1)}% >= 60%，已依法套用 Cl. 6.6.2.1 的 +15% 容許跨厚比增益。`
          : `梯段佔比 ${(flightOccupancyRatio * 100).toFixed(1)}% < 60%，未觸發 Cl. 6.6.2.1 的 +15% 增益。`,
      noteEn:
        flightBonusFactor > 1
          ? `Flight occupies ${(flightOccupancyRatio * 100).toFixed(1)}% >= 60%; Cl. 6.6.2.1 +15% bonus applied.`
          : `Flight occupies ${(flightOccupancyRatio * 100).toFixed(1)}% < 60%; +15% bonus not applied.`,
    },
    {
      stepId: 'stair-ext-transverse',
      category: 'DETAILING',
      title: '橫向分布筋配筋面積檢核',
      titleEn: 'Transverse Distribution Steel Check',
      symbol: 'A_{s,trans}',
      value: Number(asTransProvMm2PerM.toFixed(1)),
      unit: 'mm²/m',
      formulaLatex: 'A_{s,trans,prov} \\ge \\max(0.20 A_{s,main,prov},\\; A_{s,min})',
      substitutionLatex: `\\text{T}${options.transverseDiaMm}@${options.transverseSpacingMm} = ${asTransProvMm2PerM.toFixed(1)}\\text{ mm}^2/\\text{m} \\ge ${asTransReqMm2PerM.toFixed(1)}\\text{ mm}^2/\\text{m}`,
      status: transverseStatus,
      sourcePages: [139],
      copSource: copRef('Section 9.3', 'Cl. 9.3.1.1(a)', 139, 'Secondary transverse reinforcement >= 20% of principal steel and >= minimum slab steel.'),
      note: '橫向分布鋼筋須不少於主筋 20% 及板最小配筋量（Cl. 9.3.1.1）。',
      noteEn: 'Secondary transverse steel >= 20% of main steel and >= minimum steel.',
    },
    {
      stepId: 'stair-ext-reentrant',
      category: 'DETAILING',
      title: '陰角受拉主筋交叉錨固細部要求',
      titleEn: 'Re-entrant Corner Crossed-Bar Detailing & Anchorage',
      symbol: 'L_{anc}',
      value: anchorageLengthMm,
      unit: 'mm',
      formulaLatex: 'L_{anc} = \\frac{0.87 f_y}{4\\,\\beta\\sqrt{f_{cu}}}\\phi \\quad (\\beta = 0.50\\text{ Type 2 tension})',
      substitutionLatex: `L_{anc} = \\frac{435}{4\\times0.50\\sqrt{${Math.min(inputs.fcu, 60)}}}\\times${inputs.barDiaMm} \\Rightarrow ${anchorageLengthMm}\\text{ mm}`,
      status: reentrantCornerActive ? 'WARN' : 'INFO',
      sourcePages: [120],
      copSource: copRef('Section 8.4', 'Cl. 8.4.4', 120, 'Tension anchorage length for deformed Type 2 bars in re-entrant stair-landing opening corners.', undefined, 'Table 8.4'),
      note: reentrantNote,
      noteEn: reentrantCornerActive
        ? `Opening corner active: cross bottom bars and anchor L_anc=${anchorageLengthMm} mm into compression face (T=${cornerTensionKNPerM.toFixed(1)} kN/m).`
        : 'Straight flight without landings; standard support anchorage applies.',
    },
  ];

  return {
    valid: true,
    blocked: false,
    blockReasons: [],
    hasLandings,
    flightRunM,
    lowerLandingM: options.lowerLandingM,
    upperLandingM: options.upperLandingM,
    totalHorizontalSpanM,
    effectiveSpanM,
    flightOccupancyRatio,
    wLandingULS_kPa,
    wFlightULS_kPa,
    rLeftKNPerM: solved.rLeft,
    rRightKNPerM: solved.rRight,
    xMaxMomentM: solved.xMaxM,
    maxMomentKNmPerM,
    maxLocalShearKNPerM,
    stations: solved.stations,
    dMm,
    K,
    Klimit,
    zMm,
    asReqMm2PerM,
    asMinMm2PerM,
    asDesignMm2PerM,
    asProvMm2PerM,
    flexureUtilization,
    flexureStatus,
    asTransProvMm2PerM,
    asTransReqMm2PerM,
    transverseStatus,
    vShearMPa,
    vcMPa,
    vMaxMPa,
    shearUtilization,
    shearStatus,
    basicLD,
    fsMPa,
    mfTension,
    flightBonusFactor,
    longSpanFactor,
    allowableLD,
    actualLD,
    deflectionUtilization,
    deflectionStatus,
    reentrantCornerActive,
    cornerTensionKNPerM,
    anchorageLengthMm,
    reentrantNote,
    overallStatus,
    steps,
  };
}
