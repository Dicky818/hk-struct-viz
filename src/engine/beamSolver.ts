import { assertSectionGeometry } from './geometryValidation';
import type {
  BeamAnalysisResult,
  BeamEndSupport,
  BeamInputs,
  BeamLoadCase,
  BeamLoadCaseSummary,
  BeamSectionType,
  ConcreteGrade,
  CopSourceRef,
  DeflectionCheckOutput,
  FlexureDesignOutput,
  HkBarDia,
  ShearDesignOutput,
  StationResult,
  SteelGrade,
  TdlShape,
  TraceableStep,
  TransferBeamResult,
} from '../types/structural';
import { buildBeamFlangeTrace } from './beamFlangeTrace';
import { createBeamDepthTrace, resolveBeamDepthGeometry } from './beamDepthTrace';
import { beamUlsDsmStep, buildBeamUlsWorkingGroups, populateBeamUlsExtrema, unifyBeamUlsStations } from './beamLoadTrace';
import { createBeamConcreteShearTrace, resolveBeamConcreteShear } from './beamShearTrace';
import { evaluateTransferBeam } from './transferBeamDesign';

const COP_CONCRETE_2013 = {
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
};

/**
 * Official HK BD CoP for Dead and Imposed Loads 2011 (2021 Edition), Appendix A (p. 20):
 * Normal-weight reinforced / prestressed concrete density = 24.5 kN/m³.
 */
export const CONCRETE_UNIT_WEIGHT_KN_M3 = 24.5;

/**
 * Full Hong Kong CS2:2012 / HKCP-2020 nominal reinforcing bar diameters (mm).
 */
export const HKCP_BAR_SIZES: HkBarDia[] = [6, 8, 10, 12, 16, 20, 25, 32, 40, 50];

export const CONCRETE_GRADES: ConcreteGrade[] = [
  30, 35, 40, 45, 50, 60, 70, 80, 90, 100,
];

export const STEEL_GRADES: { id: SteelGrade; fy: 250 | 500; prefix: 'R' | 'T'; label: string }[] = [
  { id: '500B', fy: 500, prefix: 'T', label: 'Grade 500B (T · 500 MPa)' },
  { id: '500C', fy: 500, prefix: 'T', label: 'Grade 500C (T · 500 MPa)' },
  { id: '250', fy: 250, prefix: 'R', label: 'Grade 250 (R · 250 MPa)' },
];

export function gradeToFy(grade: SteelGrade): 250 | 500 {
  return grade === '250' ? 250 : 500;
}

export function gradeToPrefix(grade: SteelGrade): 'R' | 'T' {
  return grade === '250' ? 'R' : 'T';
}

export function barAreaMm2(dia: number): number {
  return (Math.PI * dia * dia) / 4;
}

function makeRef(
  section: string,
  clause: string,
  pdfPage: number,
  equationNo?: string,
  tableOrFigure?: string,
  applicabilityGuard?: string
): CopSourceRef {
  return {
    ...COP_CONCRETE_2013,
    section,
    clause,
    equationNo,
    tableOrFigure,
    // Existing call-site locators are PRINTED pages; official PDF has 14 front pages.
    pdfPage: pdfPage + 14,
    applicabilityGuard,
  };
}

/**
 * HK BD CoP Concrete 2013 Cl. 3.1.5, Table 3.2 (p. 16):
 * E_c,28 = 3.46 * sqrt(f_cu) + 3.21 (kN/mm2)
 */
export function concreteElasticModulus(fcu: number): number {
  return 3.46 * Math.sqrt(fcu) + 3.21;
}

/**
 * HK BD CoP Concrete 2013 Cl. 5.2.1.2(a), Eq. 5.1–5.3, Figs. 5.1/5.2a
 * (printed p. 37, PDF p. 51). Legacy slabClearDistMm maps DIRECTLY to b_i:
 * available width from web face to allocation boundary, not the full inter-web gap.
 * No halving/migration is applied to old inputs. lpi factors and 500 mm floor below
 * are the existing SOFTWARE approximation, not an exact zero-moment analysis.
 */
export function calcEffectiveFlangeWidthHK2013(params: {
  sectionType: BeamSectionType;
  bwMm: number;
  flangeWidthMode: 'auto' | 'manual';
  manualFlangeWidthMm: number;
  slabClearDistMm: number;
  govSpanM: number;
  leftSupport: 'fixed' | 'pinned' | 'roller';
  rightSupport: BeamEndSupport;
  spanCount: number;
}): {
  beffMm: number; lpiMm: number; beffEachSideMm: number;
  biMm: number; candidatesMm: [number, number, number];
  autoBeffMm: number; geometryCapMm: number; sideCount: number; lpiFactor: number;
} {
  const {
    sectionType,
    bwMm,
    flangeWidthMode,
    manualFlangeWidthMm,
    slabClearDistMm,
    govSpanM,
    leftSupport,
    rightSupport,
    spanCount,
  } = params;

  if (sectionType === 'rectangular') {
    return { beffMm: bwMm, lpiMm: govSpanM * 1000, beffEachSideMm: 0,
      biMm: 0, candidatesMm: [0, 0, 0], autoBeffMm: bwMm,
      geometryCapMm: bwMm, sideCount: 0, lpiFactor: 1 };
  }

  let lpiFactor = 1.0;
  if (spanCount === 1) {
    if (rightSupport === 'free') {
      lpiFactor = 0.15;
    } else if (leftSupport === 'fixed' && rightSupport === 'fixed') {
      lpiFactor = 0.7;
    } else if (leftSupport === 'fixed' || rightSupport === 'fixed') {
      lpiFactor = 0.85;
    } else {
      lpiFactor = 1.0;
    }
  } else {
    lpiFactor = spanCount >= 3 ? 0.7 : 0.85;
  }

  const lpiMm = Math.max(500, govSpanM * 1000 * lpiFactor);
  const bi = Number.isFinite(slabClearDistMm) ? Math.max(0, slabClearDistMm) : 0;
  const candidatesMm: [number, number, number] = [0.2 * bi + 0.1 * lpiMm, 0.2 * lpiMm, bi];
  const beffEachSideMm = Math.min(...candidatesMm);
  const sideCount = sectionType === 't-beam' ? 2 : 1;
  // Fig. 5.2a: b = bw + b1 + b2. This modeled cap is NOT a self-weight width.
  const geometryCapMm = bwMm + sideCount * bi;
  const autoBeff = Math.min(bwMm + sideCount * beffEachSideMm, geometryCapMm);

  const beffMm =
    flangeWidthMode === 'manual'
      ? (Number.isFinite(manualFlangeWidthMm) ? Math.max(bwMm, manualFlangeWidthMm) : bwMm)
      : Math.max(bwMm, autoBeff);

  return { beffMm, lpiMm, beffEachSideMm, biMm: bi, candidatesMm,
    autoBeffMm: autoBeff, geometryCapMm, sideCount, lpiFactor };
}

/**
 * Default HKCP-2020 Table 2.1 / Cl. 5.2.5 load cases for beams.
 */
export function createDefaultBeamLoadCases(
  isMultiSpan: boolean
): BeamLoadCase[] {
  if (isMultiSpan) {
    return [
      {
        id: 'LC1',
        name: 'LC1: 全跨滿載 All Spans (1.4G + 1.6Q)',
        enabled: true,
        gammaG: 1.4,
        gammaGMin: 1.0,
        gammaQ: 1.6,
        patternMode: 'all-spans',
        extraUdl_kNm: 0,
        extraPoint_kN: 0,
        axialScale: 1.4,
      },
      {
        id: 'LC2',
        name: 'LC2: 棋盤奇跨 Odd Spans (1.4G+1.6Q / 1.0G)',
        enabled: true,
        gammaG: 1.4,
        gammaGMin: 1.0,
        gammaQ: 1.6,
        patternMode: 'odd-spans',
        extraUdl_kNm: 0,
        extraPoint_kN: 0,
        axialScale: 1.4,
      },
      {
        id: 'LC3',
        name: 'LC3: 棋盤偶跨 Even Spans (1.0G / 1.4G+1.6Q)',
        enabled: true,
        gammaG: 1.4,
        gammaGMin: 1.0,
        gammaQ: 1.6,
        patternMode: 'even-spans',
        extraUdl_kNm: 0,
        extraPoint_kN: 0,
        axialScale: 1.4,
      },
      {
        id: 'LC4',
        name: 'LC4: 鄰跨1-2支座負彎 Adj. Spans 1-2 Max M-',
        enabled: true,
        gammaG: 1.4,
        gammaGMin: 1.0,
        gammaQ: 1.6,
        patternMode: 'adj-pair-12',
        extraUdl_kNm: 0,
        extraPoint_kN: 0,
        axialScale: 1.4,
      },
    ];
  }

  return [
    {
      id: 'LC1',
      name: 'LC1: 重力極限 Gravity ULS (1.4G + 1.6Q)',
      enabled: true,
      gammaG: 1.4,
      gammaGMin: 1.0,
      gammaQ: 1.6,
      patternMode: 'all-spans',
      extraUdl_kNm: 0,
      extraPoint_kN: 0,
      axialScale: 1.4,
    },
    {
      id: 'LC2',
      name: 'LC2: 風載組合 Combined (1.2G + 1.2Q + Extra)',
      enabled: true,
      gammaG: 1.2,
      gammaGMin: 1.0,
      gammaQ: 1.2,
      patternMode: 'all-spans',
      extraUdl_kNm: 0,
      extraPoint_kN: 0,
      axialScale: 1.2,
    },
    {
      id: 'LC3',
      name: 'LC3: 最小恆載 Min Dead (1.0G)',
      enabled: true,
      gammaG: 1.0,
      gammaGMin: 1.0,
      gammaQ: 0,
      patternMode: 'all-spans',
      extraUdl_kNm: 0,
      extraPoint_kN: 0,
      axialScale: 1.0,
    },
  ];
}

/**
 * Evaluate TDL load intensity q(xi) at local coordinate xi in [0, L].
 */
export function tdlIntensityAt(xi: number, L: number, wPeak: number, shape: TdlShape): number {
  if (wPeak <= 0 || L <= 0) return 0;
  const u = Math.max(0, Math.min(1, xi / L));
  if (shape === 'ascending') return wPeak * u;
  if (shape === 'descending') return wPeak * (1 - u);
  return u <= 0.5 ? wPeak * 2 * u : wPeak * 2 * (1 - u);
}

/**
 * Exact fixed-end moments (CCW+ at left A and right B) and simply-supported M0(xi), V0(xi)
 * for a single span of length L under UDL w, TDL (wTdlPeak, shape), and optional point load (P at a).
 */
function singleSpanLoadResponse(
  L: number,
  wUdl: number,
  wTdlPeak: number,
  tdlShape: TdlShape,
  pointP: number,
  pointLocalA: number | null
) {
  let mFA = (wUdl * L * L) / 12;
  let mFB = -(wUdl * L * L) / 12;

  if (wTdlPeak !== 0) {
    if (tdlShape === 'ascending') {
      mFA += (wTdlPeak * L * L) / 30;
      mFB -= (wTdlPeak * L * L) / 20;
    } else if (tdlShape === 'descending') {
      mFA += (wTdlPeak * L * L) / 20;
      mFB -= (wTdlPeak * L * L) / 30;
    } else {
      mFA += (5 * wTdlPeak * L * L) / 96;
      mFB -= (5 * wTdlPeak * L * L) / 96;
    }
  }

  if (pointP !== 0 && pointLocalA !== null) {
    const a = Math.max(0, Math.min(L, pointLocalA));
    const b = L - a;
    mFA += (pointP * a * b * b) / (L * L);
    mFB -= (pointP * a * a * b) / (L * L);
  }

  let R0A = (wUdl * L) / 2;
  if (wTdlPeak !== 0) {
    if (tdlShape === 'ascending') R0A += (wTdlPeak * L) / 6;
    else if (tdlShape === 'descending') R0A += (wTdlPeak * L) / 3;
    else R0A += (wTdlPeak * L) / 4;
  }
  if (pointP !== 0 && pointLocalA !== null) {
    const a = Math.max(0, Math.min(L, pointLocalA));
    R0A += (pointP * (L - a)) / L;
  }

  const evalM0V0 = (xi: number): { M0: number; V0: number } => {
    const x = Math.max(0, Math.min(L, xi));
    let V0 = R0A - wUdl * x;
    let M0 = R0A * x - 0.5 * wUdl * x * x;

    if (wTdlPeak !== 0) {
      if (tdlShape === 'ascending') {
        V0 -= (wTdlPeak * x * x) / (2 * L);
        M0 -= (wTdlPeak * x * x * x) / (6 * L);
      } else if (tdlShape === 'descending') {
        V0 -= wTdlPeak * x - (wTdlPeak * x * x) / (2 * L);
        M0 -= 0.5 * wTdlPeak * x * x - (wTdlPeak * x * x * x) / (6 * L);
      } else {
        if (x <= L / 2) {
          V0 -= (wTdlPeak * x * x) / L;
          M0 -= (wTdlPeak * x * x * x) / (3 * L);
        } else {
          const halfLoad = (wTdlPeak * L) / 4;
          const u = x - L / 2;
          const load2 = wTdlPeak * (u - (u * u) / L);
          const mom2 = wTdlPeak * ((u * u) / 2 - (u * u * u) / (3 * L));
          V0 -= halfLoad + load2;
          M0 -= halfLoad * (x - L / 3) + mom2;
        }
      }
    }

    if (pointP !== 0 && pointLocalA !== null) {
      const a = Math.max(0, Math.min(L, pointLocalA));
      if (x >= a && a < L) {
        V0 -= pointP;
        M0 -= pointP * (x - a);
      }
    }

    return { M0, V0 };
  };

  return { mFA, mFB, evalM0V0 };
}

/**
 * Gaussian elimination with partial pivoting for small N x N linear systems (N <= 6).
 */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) pivotRow = r;
    }
    [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    const piv = M[col][col];
    if (Math.abs(piv) < 1e-12) continue;
    for (let j = col; j <= n; j++) M[col][j] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= f * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

/**
 * General Direct Stiffness Method solver for 1-to-5 span beams with:
 * - arbitrary equal or unequal span lengths `spanLengthsM[]`
 * - per-span UDL & TDL loads (supporting HKCP pattern loading)
 * - movable global point load
 * - independent left & right end rotational restraint (fixed vs pinned/roller).
 */
function solveGeneralBeamDSM(params: {
  spanLengthsM: number[];
  wUdlPerSpan: number[];
  wTdlPeakPerSpan: number[];
  tdlShape: TdlShape;
  pointP: number;
  pointGlobalX: number;
  leftFixed: boolean;
  rightFixed: boolean;
  redistFactor: number;
}) {
  const {
    spanLengthsM,
    wUdlPerSpan,
    wTdlPeakPerSpan,
    tdlShape,
    pointP,
    pointGlobalX,
    leftFixed,
    rightFixed,
    redistFactor,
  } = params;

  const nSpans = spanLengthsM.length;
  const nNodes = nSpans + 1;
  const K: number[][] = Array.from({ length: nNodes }, () => Array(nNodes).fill(0));
  const F: number[] = Array(nNodes).fill(0);

  // Locate which span receives the global point load
  const supportPositions: number[] = [0];
  for (let i = 0; i < nSpans; i++) {
    supportPositions.push(supportPositions[i] + spanLengthsM[i]);
  }
  const totalL = supportPositions[nSpans];
  const clampedP = Math.max(0, Math.min(totalL, pointGlobalX));
  let targetSpanIdx = nSpans - 1;
  for (let i = 0; i < nSpans; i++) {
    if (clampedP <= supportPositions[i + 1] + 1e-9) {
      targetSpanIdx = i;
      break;
    }
  }
  const localA = clampedP - supportPositions[targetSpanIdx];

  const spanResponses = [];
  for (let i = 0; i < nSpans; i++) {
    const Li = spanLengthsM[i];
    const kElem = 1 / Li; // uniform EI cancels
    const pOnSpan = i === targetSpanIdx ? pointP : 0;
    const aOnSpan = i === targetSpanIdx ? localA : null;
    const resp = singleSpanLoadResponse(
      Li,
      wUdlPerSpan[i],
      wTdlPeakPerSpan[i],
      tdlShape,
      pOnSpan,
      aOnSpan
    );
    spanResponses.push(resp);

    K[i][i] += 4 * kElem;
    K[i][i + 1] += 2 * kElem;
    K[i + 1][i] += 2 * kElem;
    K[i + 1][i + 1] += 4 * kElem;

    F[i] -= resp.mFA;
    F[i + 1] -= resp.mFB;
  }

  // Enforce fixed-end rotational boundary conditions: theta = 0
  const fixDof = (idx: number) => {
    for (let j = 0; j < nNodes; j++) {
      K[idx][j] = 0;
      K[j][idx] = 0;
    }
    K[idx][idx] = 1;
    F[idx] = 0;
  };
  if (leftFixed) fixDof(0);
  if (rightFixed) fixDof(nNodes - 1);

  const theta = solveLinearSystem(K, F);

  const M_left: number[] = [];
  const M_right: number[] = [];
  for (let i = 0; i < nSpans; i++) {
    const kElem = 1 / spanLengthsM[i];
    const mL = spanResponses[i].mFA + 2 * kElem * (2 * theta[i] + theta[i + 1]);
    const mR = spanResponses[i].mFB + 2 * kElem * (theta[i] + 2 * theta[i + 1]);
    let mLeftSag = -mL;
    let mRightSag = mR;

    // Apply HK CoP Cl. 5.2.9.1 moment redistribution at hogging supports (interior or fixed ends)
    if ((i > 0 || leftFixed) && mLeftSag < 0) mLeftSag *= redistFactor;
    if ((i < nSpans - 1 || rightFixed) && mRightSag < 0) mRightSag *= redistFactor;

    M_left.push(Math.abs(mLeftSag) < 1e-9 ? 0 : mLeftSag);
    M_right.push(Math.abs(mRightSag) < 1e-9 ? 0 : mRightSag);
  }

  return { spanResponses, M_left, M_right, supportPositions, K, F, theta };
}

/**
 * Exact cantilever shear & moment at x in [0, L] (fixed at x = 0, free tip at x = L).
 */
function evalCantileverMV(
  x: number,
  L: number,
  wUdl: number,
  wTdlPeak: number,
  tdlShape: TdlShape,
  pointP: number,
  pointA: number
): { M: number; V: number } {
  const rem = Math.max(0, L - x);
  let V = wUdl * rem;
  let M = -0.5 * wUdl * rem * rem;

  if (pointP !== 0 && x <= pointA + 1e-9) {
    V += pointP;
    M -= pointP * Math.max(0, pointA - x);
  }

  if (wTdlPeak !== 0 && rem > 0) {
    if (tdlShape === 'ascending') {
      V += (wTdlPeak / (2 * L)) * (L * L - x * x);
      M -=
        (wTdlPeak / L) *
        ((Math.pow(L, 3) - Math.pow(x, 3)) / 3 - (x * (L * L - x * x)) / 2);
    } else if (tdlShape === 'descending') {
      const vAsc = (wTdlPeak / (2 * L)) * (L * L - x * x);
      const mAsc =
        (wTdlPeak / L) *
        ((Math.pow(L, 3) - Math.pow(x, 3)) / 3 - (x * (L * L - x * x)) / 2);
      V += wTdlPeak * rem - vAsc;
      M -= 0.5 * wTdlPeak * rem * rem - mAsc;
    } else {
      const mid = L / 2;
      if (x < mid) {
        const v1 = (wTdlPeak / L) * (mid * mid - x * x);
        const m1 =
          ((2 * wTdlPeak) / L) *
          ((Math.pow(mid, 3) - Math.pow(x, 3)) / 3 - (x * (mid * mid - x * x)) / 2);
        V += v1;
        M -= m1;
      }
      const s0 = Math.max(x, mid);
      const u = L - s0;
      const v2 = (wTdlPeak / L) * u * u;
      const m2 = v2 * (s0 + u / 3 - x);
      V += v2;
      M -= m2;
    }
  }

  return { M, V };
}

/**
 * Numerical double integration of curvature kappa = -M_sls / EI along a span [0, L]
 * with boundary conditions delta(0) = 0 and delta(L) = 0. Exact for fixed/pinned/continuous spans
 * because M_sls(x) already incorporates exact statically indeterminate end moments.
 */
function integrateSpanDeflectionMm(
  xs: number[],
  mSls: number[],
  EI_kNm2: number
): number[] {
  const n = xs.length;
  if (n < 2) return xs.map(() => 0);
  const theta = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const dx = xs[i] - xs[i - 1];
    const k0 = mSls[i - 1] / EI_kNm2;
    const k1 = mSls[i] / EI_kNm2;
    theta[i] = theta[i - 1] + 0.5 * (k0 + k1) * dx;
  }
  const yTilde = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const dx = xs[i] - xs[i - 1];
    yTilde[i] = yTilde[i - 1] + 0.5 * (theta[i - 1] + theta[i]) * dx;
  }
  const L = xs[n - 1] - xs[0];
  const yEnd = yTilde[n - 1];
  return xs.map((x, i) => {
    const frac = L > 0 ? (x - xs[0]) / L : 0;
    return (-yTilde[i] + yEnd * frac) * 1000;
  });
}

function integrateCantileverDeflectionMm(
  xs: number[],
  mSls: number[],
  EI_kNm2: number
): number[] {
  const n = xs.length;
  const theta = new Array<number>(n).fill(0);
  const y = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const dx = xs[i] - xs[i - 1];
    const k0 = -mSls[i - 1] / EI_kNm2;
    const k1 = -mSls[i] / EI_kNm2;
    theta[i] = theta[i - 1] + 0.5 * (k0 + k1) * dx;
    y[i] = y[i - 1] + 0.5 * (theta[i - 1] + theta[i]) * dx;
  }
  return y.map((val) => val * 1000);
}

export interface ProvidedFlexuralCapacityResult {
  Mu_cap_kNm: number;
  x_cap_mm: number;
  s_cap_mm: number;
  z_cap_mm: number;
  fsc_cap_MPa: number;
  governingMode: 'tension' | 'compression_balanced';
}

/**
 * Exact section flexural capacity Mu for provided reinforcement per HK BD CoP Concrete 2013
 * Cl. 6.1.2.4(c) & Fig. 6.1 (0.45*fcu uniform rectangular stress block, depth s = lambda*x,
 * neutral axis capped at x_max consistent with K' and redistribution beta_b).
 *
 * - Singly-reinforced sections pass As_prime_eff_mm2 = 0 (nominal top carrier/hanger bars are
 *   excluded per IVE CON4339 CH4 §4.2.3(a) / Cl. 9.2.1 unless designed and restrained).
 * - Doubly-reinforced sections evaluate strain-compatible compression steel stress
 *   f_sc = clamp(Es * eps_cu * (1 - d'/x), -0.87*fy, 0.87*fy) with Es = 200,000 MPa.
 */
export function calcProvidedFlexuralCapacityHK2013(params: {
  bw: number;
  beff: number;
  hf: number;
  d: number;
  d_prime: number;
  fcu: number;
  fy: number;
  As_prov_mm2: number;
  As_prime_eff_mm2: number;
  K_prime: number;
  stressBlockFactor: number;
  alpha_z: number;
  eps_cu: number;
}): ProvidedFlexuralCapacityResult {
  const {
    bw,
    beff,
    hf,
    d,
    d_prime,
    fcu,
    fy,
    As_prov_mm2,
    As_prime_eff_mm2,
    K_prime,
    stressBlockFactor,
    alpha_z,
    eps_cu,
  } = params;

  const fyd = 0.87 * fy;
  const T_prov = fyd * Math.max(0, As_prov_mm2);
  if (T_prov <= 0 || bw <= 0 || d <= 0 || fcu <= 0 || stressBlockFactor <= 0 || alpha_z <= 0) {
    return {
      Mu_cap_kNm: 0,
      x_cap_mm: 0,
      s_cap_mm: 0,
      z_cap_mm: 0,
      fsc_cap_MPa: 0,
      governingMode: 'tension',
    };
  }

  const Es = 200_000;
  const z_lim = d * (0.5 + Math.sqrt(Math.max(0.25 - K_prime / 0.9, 0)));
  const x_max = Math.max(1e-6, (d - z_lim) / alpha_z);
  const flangeInComp = beff > bw && hf > 0;
  const effAsPrime = Math.max(0, As_prime_eff_mm2);

  const evalConcrete = (x: number): { Cc: number; Mc: number; s: number } => {
    const s = Math.min(Math.max(0, stressBlockFactor * x), d);
    if (!flangeInComp || s <= hf) {
      const bActive = flangeInComp ? beff : bw;
      const Cc = 0.45 * fcu * bActive * s;
      return { Cc, Mc: Cc * (d - 0.5 * s), s };
    }
    const Cc_ovh = 0.45 * fcu * (beff - bw) * hf;
    const Cc_web = 0.45 * fcu * bw * s;
    return {
      Cc: Cc_ovh + Cc_web,
      Mc: Cc_ovh * (d - 0.5 * hf) + Cc_web * (d - 0.5 * s),
      s,
    };
  };

  const evalFsc = (x: number): number => {
    if (effAsPrime <= 0 || x <= 0) return 0;
    const eps_sc = eps_cu * (1 - d_prime / x);
    return Math.max(-fyd, Math.min(fyd, Es * eps_sc));
  };

  const concMax = evalConcrete(x_max);
  const fscMax = evalFsc(x_max);
  const C_tot_max = concMax.Cc + fscMax * effAsPrime;

  // Compression-controlled / balanced neutral-axis ceiling x = x_max
  if (T_prov >= C_tot_max) {
    const M_Nmm = Math.max(0, concMax.Mc + fscMax * effAsPrime * Math.max(0, d - d_prime));
    return {
      Mu_cap_kNm: M_Nmm / 1e6,
      x_cap_mm: x_max,
      s_cap_mm: concMax.s,
      z_cap_mm: C_tot_max > 0 ? M_Nmm / C_tot_max : z_lim,
      fsc_cap_MPa: fscMax,
      governingMode: 'compression_balanced',
    };
  }

  // Tension-controlled: solve C_tot(x) = T_prov
  let x_cap: number;
  if (effAsPrime === 0) {
    // Exact closed-form singly-reinforced equilibrium
    const C_flange_full = flangeInComp ? 0.45 * fcu * beff * hf : Infinity;
    if (!flangeInComp || T_prov <= C_flange_full) {
      const bActive = flangeInComp ? beff : bw;
      const s_cap = T_prov / (0.45 * fcu * bActive);
      x_cap = s_cap / stressBlockFactor;
    } else {
      const Cc_ovh = 0.45 * fcu * (beff - bw) * hf;
      const s_cap = (T_prov - Cc_ovh) / (0.45 * fcu * bw);
      x_cap = s_cap / stressBlockFactor;
    }
    x_cap = Math.min(Math.max(x_cap, 1e-6), x_max);
  } else {
    // Doubly-reinforced: C_tot(x) is strictly monotonically increasing on (0, x_max]
    let lo = 1e-6;
    let hi = x_max;
    for (let i = 0; i < 64; i++) {
      const mid = 0.5 * (lo + hi);
      const cTot = evalConcrete(mid).Cc + evalFsc(mid) * effAsPrime;
      if (cTot < T_prov) lo = mid;
      else hi = mid;
    }
    x_cap = 0.5 * (lo + hi);
  }

  const concCap = evalConcrete(x_cap);
  const fscCap = evalFsc(x_cap);
  const M_raw_Nmm = Math.max(0, concCap.Mc + fscCap * effAsPrime * Math.max(0, d - d_prime));
  // Enforce pure-bending lever arm cap z <= 0.95d (Cl. 6.1.2.4(a)(v))
  const M_cap_Nmm = Math.min(M_raw_Nmm, T_prov * 0.95 * d);
  const z_cap_mm = T_prov > 0 ? M_cap_Nmm / T_prov : 0;

  return {
    Mu_cap_kNm: M_cap_Nmm / 1e6,
    x_cap_mm: x_cap,
    s_cap_mm: concCap.s,
    z_cap_mm,
    fsc_cap_MPa: fscCap,
    governingMode: 'tension',
  };
}

/**
 * Pure section flexural design strictly per HK BD CoP Concrete 2013
 * Cl. 6.1.2.4(b)-(d), Figure 6.1, Equations 6.1 to 6.18 & Table 9.1 (pp. 45-48, 136).
 * Supports Rectangular, T-Beam, and L-Beam (both sagging flange-in-compression and hogging flange-in-tension).
 */
export function designBeamFlexureHK2013(params: {
  M_kNm: number;
  b: number;
  d: number;
  d_prime: number;
  h?: number;
  fcu: number;
  fy?: number;
  steelPrefix?: 'R' | 'T';
  redistributionPct?: number;
  mainBarDia?: number;
  compBarDia?: number;
  asProvMode?: 'auto' | 'manual';
  manualBarCount?: number;
  manualCompBarCount?: number;
  sectionType?: BeamSectionType;
  beff?: number;
  hf?: number;
  momentSign?: 'sagging' | 'hogging';
}): FlexureDesignOutput {
  const {
    M_kNm,
    b: bw,
    d,
    d_prime,
    fcu,
    fy = 500,
    steelPrefix = fy <= 250 ? 'R' : 'T',
    redistributionPct = 0,
    mainBarDia = 25,
    compBarDia = mainBarDia,
    asProvMode = 'auto',
    manualBarCount = 4,
    manualCompBarCount = 2,
    sectionType = 'rectangular',
    beff = bw,
    hf = 0,
    momentSign = 'sagging',
  } = params;
  const h = params.h ?? d + 65;

  const isFlanged = sectionType !== 'rectangular' && beff > bw && hf > 0;
  const effectiveBeff = isFlanged ? beff : bw;
  const effectiveHf = isFlanged ? Math.min(hf, h - 50) : 0;

  // Enforce Cl. 6.1.2.4(b): No redistribution permitted for 70 < fcu <= 100
  const effectiveRedist = fcu > 70 ? 0 : Math.min(Math.max(redistributionPct, 0), 30);
  const beta_b = 1 - effectiveRedist / 100;

  // Determine K', alpha_z (Eq. 6.11/6.14), stress block factor (Fig. 6.1), and flanged k1, k2 (Eq. 6.17)
  let K_prime: number;
  let alpha_z: number;
  let stressBlockFactor: number;
  let k1: number;
  let k2: number;

  if (fcu <= 45) {
    stressBlockFactor = 0.9;
    alpha_z = 0.45;
    k1 = 0.1;
    k2 = 0.45;
    K_prime =
      effectiveRedist <= 10
        ? 0.156
        : 0.402 * (beta_b - 0.4) - 0.18 * Math.pow(beta_b - 0.4, 2);
  } else if (fcu <= 70) {
    stressBlockFactor = 0.8;
    alpha_z = 0.4;
    k1 = 0.072;
    k2 = 0.32;
    K_prime =
      effectiveRedist <= 10
        ? 0.12
        : 0.357 * (beta_b - 0.5) - 0.143 * Math.pow(beta_b - 0.5, 2);
  } else {
    stressBlockFactor = 0.72;
    alpha_z = 0.36;
    k1 = 0.054;
    k2 = 0.24;
    K_prime = 0.094;
  }

  // Table 9.1 minimum tension steel (Cl. 9.2.1.1, p. 136)
  const alpha_min = Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0);
  let baseMinPct: number;
  if (!isFlanged) {
    baseMinPct = fy <= 250 ? 0.24 : 0.13;
  } else if (momentSign === 'hogging') {
    // Table 9.1 (ii) flanged beams, flange in tension
    baseMinPct =
      sectionType === 't-beam'
        ? fy <= 250
          ? 0.48
          : 0.26
        : fy <= 250
        ? 0.36
        : 0.2;
  } else {
    // Table 9.1 (i) flanged beams, web in tension
    baseMinPct =
      bw / effectiveBeff < 0.4
        ? fy <= 250
          ? 0.32
          : 0.18
        : fy <= 250
        ? 0.24
        : 0.13;
  }
  const As_min_mm2 = (baseMinPct / 100) * alpha_min * bw * h;

  const M_Nmm = Math.abs(M_kNm) * 1e6;
  let bComp_mm = bw;
  let K = M_Nmm / (bw * d * d * fcu);
  let z_mm = 0.95 * d;
  let x_mm = 0;
  let As_req_mm2 = 0;
  let As_prime_req_mm2 = 0;
  let mode: 'singly_reinforced' | 'doubly_reinforced' = 'singly_reinforced';
  let flangeCondition: FlexureDesignOutput['flangeCondition'] = 'rectangular';
  let beta_f: number | null = null;
  let Mf_lim_kNm: number | null = null;

  const solveRectangular = (bWidth: number, cond: 'rectangular' | 'na-in-flange' | 'flange-in-tension') => {
    bComp_mm = bWidth;
    flangeCondition = cond;
    K = M_Nmm / (bWidth * d * d * fcu);
    if (K <= K_prime) {
      mode = 'singly_reinforced';
      const disc = Math.max(0.25 - K / 0.9, 0);
      z_mm = Math.min(d * (0.5 + Math.sqrt(disc)), 0.95 * d);
      x_mm = (d - z_mm) / alpha_z;
      As_req_mm2 = M_Nmm > 0 ? M_Nmm / (0.87 * fy * z_mm) : 0;
      As_prime_req_mm2 = 0;
    } else {
      mode = 'doubly_reinforced';
      const disc = Math.max(0.25 - K_prime / 0.9, 0);
      z_mm = d * (0.5 + Math.sqrt(disc));
      x_mm = (d - z_mm) / alpha_z;
      As_prime_req_mm2 = ((K - K_prime) * fcu * bWidth * d * d) / (0.87 * fy * (d - d_prime));
      As_req_mm2 = (K_prime * fcu * bWidth * d * d) / (0.87 * fy * z_mm) + As_prime_req_mm2;
    }
  };

  if (!isFlanged) {
    solveRectangular(bw, 'rectangular');
  } else if (momentSign === 'hogging') {
    // Hogging: top flange in tension -> bottom web in compression (rectangular with b = bw)
    solveRectangular(bw, 'flange-in-tension');
  } else {
    // Sagging: top flange in compression (b = effectiveBeff)
    const K_trial = M_Nmm / (effectiveBeff * d * d * fcu);
    let s_trial = Infinity;
    if (K_trial <= K_prime) {
      const z_t = Math.min(d * (0.5 + Math.sqrt(Math.max(0.25 - K_trial / 0.9, 0))), 0.95 * d);
      const x_t = (d - z_t) / alpha_z;
      s_trial = stressBlockFactor * x_t;
    }

    if (s_trial <= effectiveHf) {
      // Stress block entirely inside flange -> Cl. 6.1.2.4(c) rectangular with b = beff
      solveRectangular(effectiveBeff, 'na-in-flange');
    } else {
      // Stress block falls below flange into web -> Cl. 6.1.2.4(d) Eq. 6.17 & Eq. 6.18
      bComp_mm = effectiveBeff;
      K = K_trial;
      beta_f =
        0.45 *
          (effectiveHf / d) *
          (1 - bw / effectiveBeff) *
          (1 - effectiveHf / (2 * d)) +
        K_prime * (bw / effectiveBeff);
      const Mf_lim_Nmm = beta_f * fcu * effectiveBeff * d * d;
      Mf_lim_kNm = Mf_lim_Nmm / 1e6;

      const Fc_flange = 0.45 * fcu * (effectiveBeff - bw) * effectiveHf;
      const M_flange = Fc_flange * (d - 0.5 * effectiveHf);

      if (M_Nmm <= Mf_lim_Nmm && effectiveRedist <= 10 && k2 * d - effectiveHf > 0) {
        // Exact HKCP-2020 Equation 6.17 (p. 47)
        flangeCondition = 'na-in-web-singly';
        mode = 'singly_reinforced';
        As_req_mm2 =
          (M_Nmm + k1 * fcu * bw * d * (k2 * d - effectiveHf)) /
          (0.87 * fy * (d - 0.5 * effectiveHf));
        As_prime_req_mm2 = 0;

        const M_web = Math.max(0, M_Nmm - M_flange);
        const K_web = M_web / (bw * d * d * fcu);
        const z_web = Math.min(
          d * (0.5 + Math.sqrt(Math.max(0.25 - K_web / 0.9, 0))),
          0.95 * d
        );
        x_mm = Math.max(effectiveHf / stressBlockFactor, (d - z_web) / alpha_z);
        z_mm =
          As_req_mm2 > 0
            ? Math.min(0.95 * d, M_Nmm / (0.87 * fy * As_req_mm2))
            : 0.95 * d;
      } else if (M_Nmm <= Mf_lim_Nmm) {
        // Direct Cl. 6.1.2.4(a) two-part equilibrium (when k2*d <= hf or >10% redist)
        flangeCondition = 'na-in-web-singly';
        mode = 'singly_reinforced';
        const M_web = Math.max(0, M_Nmm - M_flange);
        const K_web = M_web / (bw * d * d * fcu);
        const z_web = Math.min(
          d * (0.5 + Math.sqrt(Math.max(0.25 - K_web / 0.9, 0))),
          0.95 * d
        );
        x_mm = (d - z_web) / alpha_z;
        As_req_mm2 = Fc_flange / (0.87 * fy) + M_web / (0.87 * fy * z_web);
        As_prime_req_mm2 = 0;
        z_mm =
          As_req_mm2 > 0
            ? Math.min(0.95 * d, M_Nmm / (0.87 * fy * As_req_mm2))
            : 0.95 * d;
      } else {
        // M > beta_f * fcu * beff * d^2 -> Doubly reinforced flanged section (Cl. 6.1.2.4(a))
        flangeCondition = 'na-in-web-doubly';
        mode = 'doubly_reinforced';
        const z_lim = d * (0.5 + Math.sqrt(Math.max(0.25 - K_prime / 0.9, 0)));
        x_mm = (d - z_lim) / alpha_z;
        z_mm = z_lim;
        As_prime_req_mm2 = (M_Nmm - Mf_lim_Nmm) / (0.87 * fy * (d - d_prime));
        As_req_mm2 =
          Fc_flange / (0.87 * fy) +
          (K_prime * fcu * bw * d * d) / (0.87 * fy * z_lim) +
          As_prime_req_mm2;
      }
    }
  }

  // Compression bar yielding check (Cl. 6.1.2.4(c), p. 47)
  const eps_cu = fcu <= 60 ? 0.0035 : 0.0035 - 0.00006 * Math.sqrt(fcu - 60);
  const dPrimeOverXLimit = 1 - 2.175e-3 / eps_cu;
  const compSteelYieldOk =
    mode === 'singly_reinforced' || x_mm <= 0 || d_prime / x_mm <= dPrimeOverXLimit;

  const mainArea = barAreaMm2(mainBarDia);
  const compArea = barAreaMm2(compBarDia);
  const targetAs = Math.max(As_req_mm2, As_min_mm2);

  const barCount =
    asProvMode === 'manual'
      ? Math.max(2, Math.round(manualBarCount))
      : Math.max(2, Math.ceil(targetAs / mainArea));
  const As_prov_mm2 = barCount * mainArea;

  const compBarCount =
    asProvMode === 'manual'
      ? Math.max(2, Math.round(manualCompBarCount))
      : As_prime_req_mm2 > 0
      ? Math.max(2, Math.ceil(As_prime_req_mm2 / compArea))
      : 2;
  const As_prime_prov_mm2 = compBarCount * compArea;

  const asProvOk = As_prov_mm2 >= targetAs - 1e-4;
  const asPrimeProvOk = As_prime_prov_mm2 >= As_prime_req_mm2 - 1e-4;
  const asProvRatio = targetAs > 0 ? As_prov_mm2 / targetAs : 1;

  // Provided ultimate moment capacity Mu via exact HKCP-2013 Cl. 6.1.2.4(c) 0.45*fcu
  // rectangular stress-block equilibrium:
  // - Singly-reinforced (As'_req == 0): nominal top carrier/hanger bars are NOT counted
  //   as compression reinforcement (IVE CON4339 CH4 §4.2.3(a) / Cl. 9.2.1).
  // - Doubly-reinforced (As'_req > 0): compression steel uses strain-compatible stress
  //   f_sc = clamp(Es * eps_cu * (1 - d'/x), -0.87*fy, 0.87*fy) with neutral axis x <= x_max.
  const Mu_cap_kNm = calcProvidedFlexuralCapacityHK2013({
    bw,
    beff: isFlanged && momentSign === 'sagging' ? effectiveBeff : bw,
    hf: isFlanged && momentSign === 'sagging' ? effectiveHf : 0,
    d,
    d_prime,
    fcu,
    fy,
    As_prov_mm2,
    As_prime_eff_mm2: mode === 'doubly_reinforced' ? As_prime_prov_mm2 : 0,
    K_prime,
    stressBlockFactor,
    alpha_z,
    eps_cu,
  }).Mu_cap_kNm;

  return {
    M_kNm: Math.abs(M_kNm),
    K,
    K_prime,
    beta_b,
    alpha_z,
    stressBlockFactor,
    z_mm,
    x_mm,
    x_over_d: x_mm / d,
    sectionType,
    bComp_mm,
    bw_mm: bw,
    hf_mm: effectiveHf,
    flangeCondition,
    beta_f,
    Mf_lim_kNm,
    As_req_mm2,
    As_prime_req_mm2,
    As_min_mm2,
    mode,
    barCount,
    compBarCount,
    As_prov_mm2,
    As_prime_prov_mm2,
    asProvOk,
    asPrimeProvOk,
    asProvRatio,
    mainBarLabel: `${barCount}${steelPrefix}${mainBarDia}`,
    compBarLabel: `${compBarCount}${steelPrefix}${compBarDia}`,
    Mu_cap_kNm,
    compSteelYieldOk,
  };
}

/**
 * Pure shear design strictly per HK BD CoP Concrete 2013
 * Cl. 6.1.2.5, Equation 6.19, Table 6.2 & Table 6.3 (pp. 48-49).
 */
export type BeamShearDesignOutput = ShearDesignOutput & {
  linkProvisionOk: boolean;
  requiredLinkRatio: number;
  providedLinkRatio: number;
  peakShearStress_MPa: number;
};

export function designBeamShearHK2013(params: {
  V_kN: number;
  V_max_kN?: number;
  bv: number;
  d: number;
  As_prov: number;
  fcu: number;
  fyv?: number;
  linkPrefix?: 'R' | 'T';
  linkDia?: number;
  maxLinkSpacingCapMm?: number;
}): BeamShearDesignOutput {
  const {
    V_kN,
    bv,
    d,
    As_prov,
    fcu,
    fyv = 500,
    linkPrefix = fyv <= 250 ? 'R' : 'T',
    linkDia = 10,
    maxLinkSpacingCapMm,
  } = params;
  const V_max_kN = params.V_max_kN ?? V_kN;

  const v_MPa = (Math.abs(V_kN) * 1e3) / (bv * d);
  const peakShearStress_MPa = Math.max(Math.abs(V_max_kN), Math.abs(V_kN)) * 1e3 / (bv * d);
  const v_max_MPa = Math.min(0.8 * Math.sqrt(fcu), 7.0);

  // Resolve Table 6.3 applicability/guards before vc, then classify links.
  const { vc_MPa } = resolveBeamConcreteShear({ bv, d, As_prov, fcu });

  const vr_MPa =
    fcu <= 40 ? 0.4 : 0.4 * Math.pow(Math.min(fcu, 80) / 40, 2 / 3);

  let status: ShearDesignOutput['status'];
  let Asv_over_sv: number | null;

  // Cl.6.1.2.5(a): ceiling applies at ANY cross-section, not just reduced V at d.
  if (peakShearStress_MPa > v_max_MPa) {
    status = 'FAIL_WEB_CRUSHING';
    Asv_over_sv = null;
  } else if (v_MPa < 0.5 * vc_MPa) {
    status = 'NOMINAL_OR_NONE';
    Asv_over_sv = 0;
  } else if (v_MPa < vc_MPa + vr_MPa) {
    status = 'MIN_LINKS';
    Asv_over_sv = (vr_MPa * bv) / (0.87 * fyv);
  } else {
    status = 'DESIGN_LINKS';
    Asv_over_sv = (bv * (v_MPa - vc_MPa)) / (0.87 * fyv);
  }

  const Asv_2legs = 2 * barAreaMm2(linkDia);
  const minLinkRatio = (vr_MPa * bv) / (0.87 * fyv);
  const governingRatio =
    Asv_over_sv && Asv_over_sv > 0 ? Asv_over_sv : minLinkRatio;
  const maxSpacingCode = Math.min(0.75 * d, 300, maxLinkSpacingCapMm ?? 300);
  const rawSpacing = governingRatio > 0 ? Asv_2legs / governingRatio : maxSpacingCode;
  const sv_mm = Math.max(75, Math.floor(Math.min(rawSpacing, maxSpacingCode) / 25) * 25);
  const providedLinkRatio = Asv_2legs / sv_mm;
  const linkProvisionOk = status !== 'FAIL_WEB_CRUSHING' &&
    Number.isFinite(providedLinkRatio) && providedLinkRatio + 1e-12 >= governingRatio &&
    sv_mm <= maxSpacingCode;

  const linkLabel =
    status === 'FAIL_WEB_CRUSHING'
      ? 'FAIL (peak v > vmax)'
      : !linkProvisionOk ? 'FAIL (no feasible link pitch / 箍筋不足)' : `${linkPrefix}${linkDia}-${sv_mm} (2L)`;

  return {
    V_max_kN: Math.abs(V_max_kN),
    V_crit_kN: Math.abs(V_kN),
    v_MPa,
    v_max_MPa,
    vc_MPa,
    vr_MPa,
    Asv_over_sv,
    sv_mm,
    linkLabel,
    status,
    linkProvisionOk,
    requiredLinkRatio: governingRatio,
    providedLinkRatio,
    peakShearStress_MPa,
  };
}

/**
 * Resolve whether span index `sp` (0-based) carries full adverse live load under a pattern mode.
 */
function isSpanLoadedInPattern(sp: number, pattern: BeamLoadCase['patternMode']): boolean {
  if (pattern === 'all-spans') return true;
  if (pattern === 'odd-spans') return sp % 2 === 0; // Span 1, 3, 5
  if (pattern === 'even-spans') return sp % 2 === 1; // Span 2, 4
  if (pattern === 'adj-pair-12') return sp === 0 || sp === 1; // Adjacent spans 1 & 2 (max 1st interior hogging)
  return true;
}

/**
 * Solve a single beam load case along the exact unified station grid.
 */
function solveSingleBeamLoadCase(params: {
  lc: BeamLoadCase;
  spanLengthsM: number[];
  leftSupport: 'fixed' | 'pinned' | 'roller';
  rightSupport: BeamEndSupport;
  gkTotal: number;
  selfWeight: number;
  extraPermanent: number;
  selfWeightIncluded: boolean;
  qk: number;
  tdlShape: TdlShape;
  tdlGkPeak: number;
  tdlQkPeak: number;
  pointLoadGk: number;
  pointLoadQk: number;
  pointLoadPosClampedM: number;
  axialNk: number;
  redistFactor: number;
  EI_kNm2: number;
}): BeamLoadCaseSummary {
  const {
    lc,
    spanLengthsM,
    leftSupport,
    rightSupport,
    gkTotal,
    qk,
    tdlShape,
    tdlGkPeak,
    tdlQkPeak,
    pointLoadGk,
    pointLoadQk,
    pointLoadPosClampedM,
    axialNk,
    redistFactor,
    EI_kNm2,
  } = params;

  const nSpans = spanLengthsM.length;
  const stepsPerSpan = 60;
  const isCantilever = nSpans === 1 && rightSupport === 'free';

  const wUdlPerSpan: number[] = [];
  const wTdlPerSpan: number[] = [];
  const wSlsPerSpan: number[] = [];
  const wTdlSlsPerSpan: number[] = [];

  for (let sp = 0; sp < nSpans; sp++) {
    const loaded = isSpanLoadedInPattern(sp, lc.patternMode);
    const gFac = loaded ? lc.gammaG : lc.gammaGMin;
    const qFac = loaded ? lc.gammaQ : 0;
    wUdlPerSpan.push(gFac * gkTotal + qFac * qk + lc.extraUdl_kNm);
    wTdlPerSpan.push(gFac * tdlGkPeak + qFac * tdlQkPeak);
    wSlsPerSpan.push(gkTotal + (loaded ? qk : 0));
    wTdlSlsPerSpan.push(tdlGkPeak + (loaded ? tdlQkPeak : 0));
  }

  // Locate point load span for pattern check
  let ptSpanIdx = 0;
  let accum = 0;
  for (let sp = 0; sp < nSpans; sp++) {
    accum += spanLengthsM[sp];
    if (pointLoadPosClampedM <= accum + 1e-9) {
      ptSpanIdx = sp;
      break;
    }
  }
  const ptLoaded = isSpanLoadedInPattern(ptSpanIdx, lc.patternMode);
  const Pd_kN =
    (ptLoaded ? lc.gammaG : lc.gammaGMin) * pointLoadGk +
    (ptLoaded ? lc.gammaQ : 0) * pointLoadQk +
    lc.extraPoint_kN;
  const PSls_kN = pointLoadGk + (ptLoaded ? pointLoadQk : 0);
  const Nd_kN = lc.axialScale * axialNk;

  const stations: { x: number; M: number; V: number; N: number; deltaMm: number }[] = [];
  const reactions_kN: number[] = [];

  const endMomentsLeft: number[] = [];
  const endMomentsRight: number[] = [];
  const analysisSteps: TraceableStep[] = [];
  if (isCantilever) {
    const L = spanLengthsM[0];
    const xs: number[] = [];
    const mUls: number[] = [];
    const vUls: number[] = [];
    const mSls: number[] = [];
    for (let i = 0; i <= stepsPerSpan; i++) {
      const x = (L * i) / stepsPerSpan;
      const u = evalCantileverMV(x, L, wUdlPerSpan[0], wTdlPerSpan[0], tdlShape, Pd_kN, pointLoadPosClampedM);
      const s = evalCantileverMV(x, L, wSlsPerSpan[0], wTdlSlsPerSpan[0], tdlShape, PSls_kN, pointLoadPosClampedM);
      xs.push(x);
      mUls.push(u.M);
      vUls.push(u.V);
      mSls.push(s.M);
    }
    const deltas = integrateCantileverDeflectionMm(xs, mSls, EI_kNm2);
    reactions_kN.push(wUdlPerSpan[0] * L + 0.5 * wTdlPerSpan[0] * L + Pd_kN);
    endMomentsLeft.push(mUls[0]);
    endMomentsRight.push(0);
    for (let i = 0; i <= stepsPerSpan; i++) {
      stations.push({ x: xs[i], M: mUls[i], V: vUls[i], N: Nd_kN, deltaMm: deltas[i] });
    }
  } else {
    const leftFixed = leftSupport === 'fixed';
    const rightFixed = rightSupport === 'fixed';

    const ulsDsm = solveGeneralBeamDSM({
      spanLengthsM,
      wUdlPerSpan,
      wTdlPeakPerSpan: wTdlPerSpan,
      tdlShape,
      pointP: Pd_kN,
      pointGlobalX: pointLoadPosClampedM,
      leftFixed,
      rightFixed,
      redistFactor,
    });

    endMomentsLeft.push(...ulsDsm.M_left);
    endMomentsRight.push(...ulsDsm.M_right);
    const fmt = (v: number) => Number(v.toPrecision(9)).toString();
    analysisSteps.push(beamUlsDsmStep(lc.id, [{
      id: `uls.${lc.id}.dsm`, title: `${lc.name} · 直接剛度求解 Direct stiffness solve`,
      note: 'Uniform EI; t=EIθ (not rotation itself). Fixed DOF t=0; released ends/joints satisfy moment equilibrium. Software method, not numbered CoP equation. 均勻 EI；固定端 t=0，節點彎矩平衡。',
      lines: [
        'k_e=L^{-1}\\begin{bmatrix}4&2\\\\2&4\\end{bmatrix}',
        'Kt=F,\\quad F=-\\sum f_{FE}',
        ...ulsDsm.K.flatMap((row, j) => [
          row.map((v, k) => v === 0 ? '' : `(${fmt(v)})t_{${k}}`).filter(Boolean).join('+') + `=${fmt(ulsDsm.F[j])}`,
          `t_{${j}}=${fmt(ulsDsm.theta[j])}`,
        ]),
        ...ulsDsm.spanResponses.flatMap((r, j) => [
          `f_{A,${j + 1}}=${fmt(r.mFA)},\\quad f_{B,${j + 1}}=${fmt(r.mFB)}\\;\\mathrm{kNm}`,
          `M_A=-[f_A+2(2t_A+t_B)/L]`,
          `M_{A,${j + 1},el}=-[${fmt(r.mFA)}+2(2(${fmt(ulsDsm.theta[j])})+(${fmt(ulsDsm.theta[j + 1])}))/${fmt(spanLengthsM[j])}]`,
          `M_B=f_B+2(t_A+2t_B)/L`,
          `M_{B,${j + 1},el}=${fmt(r.mFB)}+2((${fmt(ulsDsm.theta[j])})+2(${fmt(ulsDsm.theta[j + 1])}))/${fmt(spanLengthsM[j])}`,
          `r_{redist}=${fmt(redistFactor)}`,
          `M_{A,${j + 1},final}=${fmt(ulsDsm.M_left[j])},\\quad M_{B,${j + 1},final}=${fmt(ulsDsm.M_right[j])}\\;\\mathrm{kNm}`,
        ]),
      ],
    }]));
    const slsDsm = solveGeneralBeamDSM({
      spanLengthsM,
      wUdlPerSpan: wSlsPerSpan,
      wTdlPeakPerSpan: wTdlSlsPerSpan,
      tdlShape,
      pointP: PSls_kN,
      pointGlobalX: pointLoadPosClampedM,
      leftFixed,
      rightFixed,
      redistFactor: 1.0,
    });

    const vJustRight: number[] = new Array(nSpans + 1).fill(0);
    const vJustLeft: number[] = new Array(nSpans + 1).fill(0);

    let xOffset = 0;
    for (let sp = 0; sp < nSpans; sp++) {
      const Li = spanLengthsM[sp];
      const mL = ulsDsm.M_left[sp];
      const mR = ulsDsm.M_right[sp];
      const mLSls = slsDsm.M_left[sp];
      const mRSls = slsDsm.M_right[sp];

      const xsLocal: number[] = [];
      const mUlsSpan: number[] = [];
      const vUlsSpan: number[] = [];
      const mSlsSpan: number[] = [];

      for (let i = 0; i <= stepsPerSpan; i++) {
        const xi = (Li * i) / stepsPerSpan;
        const u0 = ulsDsm.spanResponses[sp].evalM0V0(xi);
        const s0 = slsDsm.spanResponses[sp].evalM0V0(xi);
        const M = u0.M0 + mL * (1 - xi / Li) + mR * (xi / Li);
        const V = u0.V0 + (mR - mL) / Li;
        const Ms = s0.M0 + mLSls * (1 - xi / Li) + mRSls * (xi / Li);
        xsLocal.push(xi);
        mUlsSpan.push(M);
        vUlsSpan.push(V);
        mSlsSpan.push(Ms);
      }

      const eps = 1e-6;
      vJustRight[sp] = ulsDsm.spanResponses[sp].evalM0V0(eps).V0 + (mR - mL) / Li;
      vJustLeft[sp + 1] = ulsDsm.spanResponses[sp].evalM0V0(Li - eps).V0 + (mR - mL) / Li;

      const deltas = integrateSpanDeflectionMm(xsLocal, mSlsSpan, EI_kNm2);
      const startIdx = sp === 0 ? 0 : 1;
      for (let i = startIdx; i <= stepsPerSpan; i++) {
        stations.push({
          x: xOffset + xsLocal[i],
          M: mUlsSpan[i],
          V: vUlsSpan[i],
          N: Nd_kN,
          deltaMm: deltas[i],
        });
      }
      xOffset += Li;
    }

    for (let k = 0; k <= nSpans; k++) {
      let rk = vJustRight[k] - vJustLeft[k];
      if (Pd_kN !== 0 && Math.abs(pointLoadPosClampedM - ulsDsm.supportPositions[k]) < 1e-5) {
        rk += Pd_kN;
      }
      reactions_kN.push(rk);
    }
  }

  let maxSagging_kNm = 0;
  let maxHogging_kNm = 0;
  let maxShear_kN = 0;
  let maxDeflection_mm = 0;

  for (const s of stations) {
    if (s.M > maxSagging_kNm) maxSagging_kNm = s.M;
    if (s.M < maxHogging_kNm) maxHogging_kNm = s.M;
    if (Math.abs(s.V) > maxShear_kN) maxShear_kN = Math.abs(s.V);
    if (Math.abs(s.deltaMm) > maxDeflection_mm) maxDeflection_mm = Math.abs(s.deltaMm);
  }

  const ulsTrace: NonNullable<BeamLoadCaseSummary['ulsTrace']> = {
    spans: spanLengthsM.map((L, sp) => {
      const loaded = isSpanLoadedInPattern(sp, lc.patternMode);
      const gammaG = loaded ? lc.gammaG : lc.gammaGMin;
      const gammaQ = loaded ? lc.gammaQ : 0;
      const startXM = spanLengthsM.slice(0, sp).reduce((a, b) => a + b, 0);
      const point_kN = sp === ptSpanIdx ? Pd_kN : 0;
      const pointLocalXM = sp === ptSpanIdx ? pointLoadPosClampedM - startXM : null;
      const tdlCentroid = tdlShape === 'ascending' ? 2 * L / 3 : tdlShape === 'descending' ? L / 3 : L / 2;
      const totalVerticalLoad_kN = wUdlPerSpan[sp] * L + wTdlPerSpan[sp] * L / 2 + point_kN;
      const reactionLeft_kN = (endMomentsRight[sp] - endMomentsLeft[sp] + wUdlPerSpan[sp] * L * L / 2 + wTdlPerSpan[sp] * L / 2 * (L - tdlCentroid) + point_kN * (L - (pointLocalXM ?? 0))) / L;
      return {
        spanIndex: sp, startXM, lengthM: L, patternLoaded: loaded, gammaG, gammaQ, characteristicQk_kNm: qk,
        characteristicGk_kNm: gkTotal,
        characteristicSelfWeight_kNm: params.selfWeight,
        characteristicExtraPermanent_kNm: params.extraPermanent,
        selfWeightIncluded: params.selfWeightIncluded,
        gammaGSource: loaded ? 'gammaG' as const : 'gammaGMin' as const,
        gammaQSource: loaded ? 'gammaQ' as const : 'pattern-excluded' as const,
        appliedSelfWeight_kNm: gammaG * params.selfWeight,
        extraPermanent_kNm: gammaG * params.extraPermanent,
        imposed_kNm: gammaQ * qk, extraFactoredUdl_kNm: lc.extraUdl_kNm,
        totalUdl_kNm: wUdlPerSpan[sp], tdlPeak_kNm: wTdlPerSpan[sp], tdlShape,
        point_kN, pointLocalXM, totalVerticalLoad_kN,
        endMomentLeft_kNm: endMomentsLeft[sp], endMomentRight_kNm: endMomentsRight[sp],
        reactionLeft_kN, reactionRight_kN: totalVerticalLoad_kN - reactionLeft_kN,
      };
    }), extrema: { sagging: null, hogging: null, shear: null }, steps: analysisSteps,
  };
  populateBeamUlsExtrema(lc.id, lc.name, ulsTrace);
  // Reactions from exact span equilibrium (including point loads exactly on supports).
  reactions_kN.length = 0;
  if (isCantilever) reactions_kN.push(ulsTrace.spans[0].totalVerticalLoad_kN);
  else for (let node = 0; node <= nSpans; node++) reactions_kN.push(
    (ulsTrace.spans[node]?.reactionLeft_kN ?? 0) + (ulsTrace.spans[node - 1]?.reactionRight_kN ?? 0)
  );
  return {
    id: lc.id,
    name: lc.name,
    maxSagging_kNm,
    maxHogging_kNm,
    maxShear_kN,
    maxDeflection_mm,
    Nd_kN,
    reactions_kN,
    ulsTrace,
    stations,
  };
}

/**
 * Full beam structural analysis (Rectangular / T-Beam / L-Beam, Equal/Unequal 1–5 Spans,
 * Independent Left/Right Fixed/Pinned/Roller/Free Supports, Multi-Load-Case Envelope)
 * strictly per HK BD CoP Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (24.5 kN/m³).
 */
export function analyzeBeam(inputs: BeamInputs): BeamAnalysisResult {
  assertSectionGeometry('beam', inputs);
  const {
    supportType,
    spanCount: requestedSpans,
    spanM,
    spanMode = 'equal',
    spanLengthsM: rawSpanLengths,
    widthMm: bw,
    depthMm: h,
    coverMm,
    fcu,
    mainSteelGrade,
    linkSteelGrade,
    mainBarDia,
    compBarDia,
    linkDia,
    asProvMode,
    mainBarCount,
    compBarCount,
    includeSelfWeight,
    gkExtra,
    qk,
    tdlShape,
    tdlGkPeak,
    tdlQkPeak,
    pointLoadGk,
    pointLoadQk,
    pointLoadPosM,
    axialNk,
    redistributionPct,
    sectionType = 'rectangular',
    flangeWidthMode = 'auto',
    flangeWidthMm = Math.max(bw * 3, 1000),
    flangeThicknessMm = 150,
    slabClearDistMm = 2000,
    loadCases: inputLoadCases,
    activeLoadCaseId = 'envelope',
  } = inputs;

  // Resolve end supports with full backward compatibility
  let leftSupport: 'fixed' | 'pinned' | 'roller' =
    inputs.leftSupport ?? (supportType === 'cantilever' ? 'fixed' : 'pinned');
  let rightSupport: BeamEndSupport =
    inputs.rightSupport ?? (supportType === 'cantilever' ? 'free' : 'roller');

  const spanCount = supportType === 'continuous' ? Math.max(2, Math.min(5, requestedSpans)) : 1;
  if (spanCount > 1 && rightSupport === 'free') {
    rightSupport = 'roller';
  }
  if (spanCount === 1 && supportType === 'cantilever') {
    leftSupport = 'fixed';
    rightSupport = 'free';
  }
  if (spanCount === 1 && rightSupport === 'free' && leftSupport !== 'fixed') {
    leftSupport = 'fixed';
  }

  // Build span lengths array (equal or unequal)
  const spanLengthsM: number[] = [];
  for (let i = 0; i < spanCount; i++) {
    const val =
      spanCount > 1 && spanMode === 'unequal' && rawSpanLengths && Number.isFinite(rawSpanLengths[i])
        ? Math.max(1.0, Math.min(18.0, rawSpanLengths[i]))
        : spanM;
    spanLengthsM.push(val);
  }

  const supportPositionsM: number[] = [0];
  if (spanCount === 1 && rightSupport === 'free') {
    // Cantilever has single support at x = 0
  } else {
    let acc = 0;
    for (let i = 0; i < spanCount; i++) {
      acc += spanLengthsM[i];
      supportPositionsM.push(acc);
    }
  }

  const totalLengthM = spanLengthsM.reduce((a, b) => a + b, 0);
  const maxSpanM = Math.max(...spanLengthsM);
  const pointLoadPosClampedM = Math.max(0, Math.min(totalLengthM, pointLoadPosM));

  const fy = gradeToFy(mainSteelGrade);
  const fyv = gradeToFy(linkSteelGrade);
  const mainPrefix = gradeToPrefix(mainSteelGrade);
  const linkPrefix = gradeToPrefix(linkSteelGrade);

  // Effective DESIGN width per Cl. 5.2.1.2(a) Eq. 5.1–5.3; not physical weight width.
  const effectiveHf = sectionType === 'rectangular' ? 0 : Math.min(flangeThicknessMm, h - 50);
  const flangeGeom = calcEffectiveFlangeWidthHK2013({
    sectionType,
    bwMm: bw,
    flangeWidthMode,
    manualFlangeWidthMm: flangeWidthMm,
    slabClearDistMm,
    govSpanM: maxSpanM,
    leftSupport,
    rightSupport,
    spanCount,
  });
  const effectiveFlangeWidthMm = flangeGeom.beffMm;
  const flangeTrace = buildBeamFlangeTrace({ geometry: flangeGeom, sectionType,
    bwMm: bw, manual: flangeWidthMode === 'manual', manualInputMm: flangeWidthMm, maxSpanM });
  const grossAreaMm2 =
    sectionType === 'rectangular'
      ? bw * h
      : bw * h + Math.max(0, effectiveFlangeWidthMm - bw) * effectiveHf;

  // DIL Cl. 2.2.1.1: use known/design concrete dimensions, never infer allocation from bi.
  // Preserve grossAreaMm2's legacy effective DESIGN semantics for axial/stiffness checks.
  const suppliedWeightWidth = inputs.selfWeightFlangeWidthMm;
  const weightWidthValid = typeof suppliedWeightWidth === 'number' &&
    Number.isFinite(suppliedWeightWidth) && suppliedWeightWidth >= bw &&
    Number.isFinite(bw * (h - effectiveHf) + effectiveHf * suppliedWeightWidth);
  const selfWeightWidthSource: BeamAnalysisResult['selfWeightWidthSource'] =
    sectionType === 'rectangular' ? 'rectangular' : weightWidthValid ? 'explicit' :
    suppliedWeightWidth === undefined ? 'legacy-effective-width' : 'invalid-effective-width-fallback';
  const selfWeightWidthAssumed = sectionType !== 'rectangular' && !weightWidthValid;
  const selfWeightFlangeWidthMm = sectionType === 'rectangular' ? bw :
    weightWidthValid ? suppliedWeightWidth! : effectiveFlangeWidthMm;
  const selfWeightWebAreaMm2 = bw * (h - effectiveHf);
  const selfWeightFlangeAreaMm2 = effectiveHf * selfWeightFlangeWidthMm;
  const selfWeightAreaMm2 = sectionType === 'rectangular' ? bw * h :
    selfWeightWebAreaMm2 + selfWeightFlangeAreaMm2;

  // Gross moment of inertia Ig (exact for T/L flange or rectangular)
  const depthGeometry = resolveBeamDepthGeometry({ depthMm: h, coverMm, linkDia, mainBarDia, compBarDia });
  const d_mm = depthGeometry.d;
  const d_prime_mm = depthGeometry.dPrime;
  const depthTrace = createBeamDepthTrace(depthGeometry);
  const Ec_kNmm2 = concreteElasticModulus(fcu);

  let Ig_mm4: number;
  if (sectionType === 'rectangular' || effectiveFlangeWidthMm <= bw || effectiveHf <= 0) {
    Ig_mm4 = (bw * Math.pow(h, 3)) / 12;
  } else {
    const aWeb = bw * h;
    const yWeb = h / 2;
    const aFlange = (effectiveFlangeWidthMm - bw) * effectiveHf;
    const yFlange = effectiveHf / 2;
    const yBar = (aWeb * yWeb + aFlange * yFlange) / (aWeb + aFlange);
    Ig_mm4 =
      (bw * Math.pow(h, 3)) / 12 +
      aWeb * Math.pow(yWeb - yBar, 2) +
      ((effectiveFlangeWidthMm - bw) * Math.pow(effectiveHf, 3)) / 12 +
      aFlange * Math.pow(yFlange - yBar, 2);
  }
  const EI_kNm2 = Ec_kNmm2 * 1e6 * (0.5 * Ig_mm4 * 1e-12);

  // DIL Cl. 2.2.1.1 + Appendix A (printed p. 20): 24.5 kN/m³ times weight area.
  const selfWeight_kNm = includeSelfWeight
    ? CONCRETE_UNIT_WEIGHT_KN_M3 * (selfWeightAreaMm2 / 1e6)
    : 0;
  const gkTotal = selfWeight_kNm + gkExtra;
  const wd_kNm = 1.4 * gkTotal + 1.6 * qk;
  const tdlPeakWd_kNm = 1.4 * tdlGkPeak + 1.6 * tdlQkPeak;
  const Pd_kN = 1.4 * pointLoadGk + 1.6 * pointLoadQk;

  // Redistribution permitted on indeterminate systems (continuous or fixed-end single span) when fcu <= 70
  const isIndeterminate =
    spanCount > 1 ||
    (rightSupport !== 'free' && (leftSupport === 'fixed' || rightSupport === 'fixed'));
  const appliedRedistPct =
    isIndeterminate && fcu <= 70 ? Math.min(Math.max(redistributionPct, 0), 30) : 0;
  const redistFactor = 1 - appliedRedistPct / 100;

  // Resolve load cases: if caller didn't supply loadCases (e.g. legacy unit tests), run single standard LC1 (1.4G+1.6Q)
  const effectiveLoadCases: BeamLoadCase[] =
    inputLoadCases && inputLoadCases.some((c) => c.enabled)
      ? inputLoadCases.filter((c) => c.enabled)
      : [
          {
            id: 'LC1',
            name: 'LC1: 1.4Gk + 1.6Qk (ULS Gravity)',
            enabled: true,
            gammaG: 1.4,
            gammaGMin: 1.0,
            gammaQ: 1.6,
            patternMode: 'all-spans',
            extraUdl_kNm: 0,
            extraPoint_kN: 0,
            axialScale: 1.4,
          },
        ];

  const loadCaseResults: BeamLoadCaseSummary[] = effectiveLoadCases.map((lc) =>
    {
      const requiredCaseFields: (keyof BeamLoadCase)[] = [
        'gammaG',
        'gammaGMin',
        'gammaQ',
        'extraUdl_kNm',
        'extraPoint_kN',
        'axialScale',
      ];
      for (const field of requiredCaseFields) {
        const val = lc[field];
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          throw new Error(
            `BeamLoadCase "${lc.id}" 缺少或包含無效數值欄位 "${String(field)}"（舊版存檔請先完成欄位遷移，不得靜默傳播 NaN）。 / Missing or non-finite numeric field "${String(field)}" in BeamLoadCase "${lc.id}".`
          );
        }
      }
      return solveSingleBeamLoadCase({
      lc,
      spanLengthsM,
      leftSupport,
      rightSupport,
      gkTotal,
      selfWeight: selfWeight_kNm,
      extraPermanent: gkExtra,
      selfWeightIncluded: includeSelfWeight,
      qk,
      tdlShape,
      tdlGkPeak,
      tdlQkPeak,
      pointLoadGk,
      pointLoadQk,
      pointLoadPosClampedM,
      axialNk,
      redistFactor,
      EI_kNm2,
      });
    }
  );

  unifyBeamUlsStations(loadCaseResults);
  const primaryCase = loadCaseResults[0];
  const resolvedActiveId =
    activeLoadCaseId === 'envelope' || loadCaseResults.some((c) => c.id === activeLoadCaseId)
      ? activeLoadCaseId
      : 'envelope';
  const displayedCase =
    resolvedActiveId === 'envelope'
      ? primaryCase
      : loadCaseResults.find((c) => c.id === resolvedActiveId) ?? primaryCase;

  // Build unified envelope across all enabled load cases
  const nPts = primaryCase.stations.length;
  const stations: StationResult[] = [];
  for (let i = 0; i < nPts; i++) {
    let mMax = -Infinity;
    let mMin = Infinity;
    let vMax = -Infinity;
    let vMin = Infinity;
    let nMax = -Infinity;
    let nMin = Infinity;
    let deltaAbsMax = 0;
    let deltaSigned = displayedCase.stations[i].deltaMm;

    for (const lcr of loadCaseResults) {
      const st = lcr.stations[i];
      if (st.M > mMax) mMax = st.M;
      if (st.M < mMin) mMin = st.M;
      if (st.V > vMax) vMax = st.V;
      if (st.V < vMin) vMin = st.V;
      if (st.N > nMax) nMax = st.N;
      if (st.N < nMin) nMin = st.N;
      if (Math.abs(st.deltaMm) > deltaAbsMax) {
        deltaAbsMax = Math.abs(st.deltaMm);
        if (resolvedActiveId === 'envelope') deltaSigned = st.deltaMm;
      }
    }

    const activeSt = displayedCase.stations[i];
    // In envelope mode, store governing signed M/V/N at each station for heatmap & legacy reads
    const repM =
      resolvedActiveId === 'envelope'
        ? Math.abs(mMax) >= Math.abs(mMin)
          ? mMax
          : mMin
        : activeSt.M;
    const repV =
      resolvedActiveId === 'envelope'
        ? Math.abs(vMax) >= Math.abs(vMin)
          ? vMax
          : vMin
        : activeSt.V;
    const repN =
      resolvedActiveId === 'envelope'
        ? Math.abs(nMax) >= Math.abs(nMin)
          ? nMax
          : nMin
        : activeSt.N;

    stations.push({
      x: activeSt.x,
      side: activeSt.side,
      M: repM,
      V: repV,
      N: repN,
      M_envMax: mMax,
      M_envMin: mMin,
      V_envMax: vMax,
      V_envMin: vMin,
      N_envMax: nMax,
      N_envMin: nMin,
      deltaMm: deltaSigned,
      utilFlexure: 0,
      utilShear: 0,
    });
  }

  // Envelope global extrema & governing load cases
  let maxSagging_kNm = 0;
  let maxHogging_kNm = 0;
  let maxShear_kN = 0;
  let maxDeflection_mm = 0;
  let maxAbsNd_kN = 0;
  let signedGovNd_kN = primaryCase.Nd_kN;
  let governingCaseSagging = primaryCase.id;
  let governingCaseHogging = primaryCase.id;
  let governingCaseShear = primaryCase.id;

  for (const lcr of loadCaseResults) {
    if (lcr.maxSagging_kNm > maxSagging_kNm) {
      maxSagging_kNm = lcr.maxSagging_kNm;
      governingCaseSagging = lcr.id;
    }
    if (lcr.maxHogging_kNm < maxHogging_kNm) {
      maxHogging_kNm = lcr.maxHogging_kNm;
      governingCaseHogging = lcr.id;
    }
    if (lcr.maxShear_kN > maxShear_kN) {
      maxShear_kN = lcr.maxShear_kN;
      governingCaseShear = lcr.id;
    }
    if (lcr.maxDeflection_mm > maxDeflection_mm) {
      maxDeflection_mm = lcr.maxDeflection_mm;
    }
    if (Math.abs(lcr.Nd_kN) > maxAbsNd_kN) {
      maxAbsNd_kN = Math.abs(lcr.Nd_kN);
      signedGovNd_kN = lcr.Nd_kN;
    }
  }

  const governingMoment_kNm = Math.max(maxSagging_kNm, Math.abs(maxHogging_kNm));
  const governingFlexureZone: 'sagging' | 'hogging' =
    Math.abs(maxHogging_kNm) > maxSagging_kNm ? 'hogging' : 'sagging';

  // Design BOTH sagging (flange in compression) and hogging (flange in tension)
  const saggingFlexure = designBeamFlexureHK2013({
    M_kNm: maxSagging_kNm,
    b: bw,
    d: d_mm,
    d_prime: d_prime_mm,
    h,
    fcu,
    fy,
    steelPrefix: mainPrefix,
    redistributionPct: appliedRedistPct,
    mainBarDia,
    compBarDia,
    asProvMode,
    manualBarCount: mainBarCount,
    manualCompBarCount: compBarCount,
    sectionType,
    beff: effectiveFlangeWidthMm,
    hf: effectiveHf,
    momentSign: 'sagging',
  });

  const hoggingFlexure = designBeamFlexureHK2013({
    M_kNm: Math.abs(maxHogging_kNm),
    b: bw,
    d: d_mm,
    d_prime: d_prime_mm,
    h,
    fcu,
    fy,
    steelPrefix: mainPrefix,
    redistributionPct: appliedRedistPct,
    mainBarDia,
    compBarDia,
    asProvMode,
    manualBarCount: mainBarCount,
    manualCompBarCount: compBarCount,
    sectionType,
    beff: effectiveFlangeWidthMm,
    hf: effectiveHf,
    momentSign: 'hogging',
  });

  // Governing flexure is whichever zone demands larger tension steel (or larger M when equal)
  const flexure =
    hoggingFlexure.M_kNm > 0 &&
    (hoggingFlexure.As_req_mm2 > saggingFlexure.As_req_mm2 ||
      governingFlexureZone === 'hogging')
      ? hoggingFlexure
      : saggingFlexure;

  // Envelope critical shear at distance d from every support across ALL enabled load cases
  const d_m = d_mm / 1000;
  const nearSupportMask = (x: number) =>
    supportPositionsM.every((sx) => Math.abs(x - sx) >= d_m - 1e-4);
  const critShears: number[] = [];
  for (const s of stations) {
    if (nearSupportMask(s.x)) {
      critShears.push(Math.max(Math.abs(s.V_envMax), Math.abs(s.V_envMin)));
    }
  }
  const V_crit_kN =
    critShears.length > 0
      ? Math.max(...critShears)
      : Math.max(0, maxShear_kN - wd_kNm * d_m);

  // Cl. 6.1.2.5(a): for flanged beams, bv = web width bw!
  const shear = designBeamShearHK2013({
    V_kN: V_crit_kN,
    V_max_kN: maxShear_kN,
    bv: bw,
    d: d_mm,
    As_prov: flexure.As_prov_mm2,
    fcu,
    fyv,
    linkPrefix,
    linkDia,
    maxLinkSpacingCapMm: inputs.isTransferBeam
      ? Math.min(150, 8 * inputs.mainBarDia)
      : undefined,
  });

  // Populate envelope utilization ratios on every station for 3D heatmap
  for (const s of stations) {
    const mPeak = Math.max(Math.abs(s.M_envMax), Math.abs(s.M_envMin));
    const vPeak = Math.max(Math.abs(s.V_envMax), Math.abs(s.V_envMin));
    s.utilFlexure = flexure.Mu_cap_kNm > 0 ? mPeak / flexure.Mu_cap_kNm : 0;
    const localV = (vPeak * 1e3) / (bw * d_mm);
    s.utilShear = shear.v_max_MPa > 0 ? localV / shear.v_max_MPa : 0;
  }

  // Axial threshold retains effective DESIGN area A_c,eff, not physical/allocated weight area.
  const axialIgnoreLimit_kN = (0.1 * fcu * grossAreaMm2) / 1e3;
  const axialIgnoredOk = maxAbsNd_kN <= axialIgnoreLimit_kN;

  // SLS Deflection check per Cl. 7.3.4, Tables 7.3, 7.4, 7.5 (with Flanged beam interpolation!)
  const isCantilever = spanCount === 1 && rightSupport === 'free';
  let rectBasicRatio: number;
  let flangeBasicRatio: number;
  if (isCantilever) {
    rectBasicRatio = 7;
    flangeBasicRatio = 5.5;
  } else if (spanCount === 1) {
    if (leftSupport === 'fixed' && rightSupport === 'fixed') {
      rectBasicRatio = 26;
      flangeBasicRatio = 21;
    } else if (leftSupport === 'fixed' || rightSupport === 'fixed') {
      rectBasicRatio = 23;
      flangeBasicRatio = 18.5;
    } else {
      rectBasicRatio = 20;
      flangeBasicRatio = 16;
    }
  } else {
    rectBasicRatio = spanCount === 2 ? 23 : 26;
    flangeBasicRatio = spanCount === 2 ? 18.5 : 21;
  }

  // Table 7.3 Note: linear interpolation between bw/beff = 0.3 and bw/beff = 1.0 for flanged beams
  let basicRatio = rectBasicRatio;
  if (sectionType !== 'rectangular' && effectiveFlangeWidthMm > bw) {
    const ratioBwB = bw / effectiveFlangeWidthMm;
    if (ratioBwB <= 0.3) {
      basicRatio = flangeBasicRatio;
    } else if (ratioBwB < 1.0) {
      const t = (ratioBwB - 0.3) / 0.7;
      basicRatio = flangeBasicRatio + t * (rectBasicRatio - flangeBasicRatio);
    }
  }

  const longSpanFactor = !isCantilever && maxSpanM > 10 ? 10 / maxSpanM : 1.0;

  const M_defl_kNm = isCantilever
    ? Math.abs(maxHogging_kNm)
    : Math.max(maxSagging_kNm, 1);
  const bForDefl = isCantilever ? bw : effectiveFlangeWidthMm;
  const deflFlexRef = isCantilever ? hoggingFlexure : saggingFlexure;
  const fs_MPa =
    (2 / 3) *
    fy *
    (Math.max(deflFlexRef.As_req_mm2, 1) / deflFlexRef.As_prov_mm2) *
    (1 / deflFlexRef.beta_b);
  const M_over_bd2 = (M_defl_kNm * 1e6) / (bForDefl * d_mm * d_mm);
  const tensionMF = Math.min(
    Math.max(0.55 + (477 - fs_MPa) / (120 * (0.9 + M_over_bd2)), 0.55),
    2.0
  );
  const rhoCompPct = (100 * deflFlexRef.As_prime_prov_mm2) / (bForDefl * d_mm);
  const compMF = Math.min(1 + rhoCompPct / (3 + rhoCompPct), 1.5);

  const allowableRatio = basicRatio * longSpanFactor * tensionMF * compMF;
  const actualRatio = (maxSpanM * 1000) / d_mm;
  const deflection: DeflectionCheckOutput = {
    basicRatio,
    tensionMF,
    compMF,
    longSpanFactor,
    allowableRatio,
    actualRatio,
    fs_MPa,
    pass: actualRatio <= allowableRatio,
  };

  // Collect bilingual engineering warnings
  const warnings: string[] = [];
  const warningsEn: string[] = [];
  if (!depthGeometry.valid) {
    warnings.push(depthTrace.note!);
    warningsEn.push(depthTrace.noteEn!);
  }

  const effectiveWidthNoteEn = sectionType === 'rectangular' ? 'Rectangular section: b_eff = bw.' :
    flangeWidthMode === 'manual'
      ? `b_eff = ${effectiveFlangeWidthMm} mm is the manual effective DESIGN width (not physical weight width).`
      : `b_eff = ${effectiveFlangeWidthMm} mm is the auto-calculated effective DESIGN width per Concrete Cl. 5.2.1.2(a), Eq. 5.1–5.3 (not physical weight width).`;
  const effectiveWidthNoteZh = sectionType === 'rectangular' ? '矩形截面：b_eff = bw。' :
    flangeWidthMode === 'manual'
      ? `b_eff = ${effectiveFlangeWidthMm} mm 為手動有效設計寬度，並非實體自重寬度。`
      : `b_eff = ${effectiveFlangeWidthMm} mm 為依 Concrete Cl. 5.2.1.2(a), Eq. 5.1–5.3 自動計算之有效設計寬度，並非實體自重寬度。`;
  const weightWidthNoteEn = selfWeightWidthSource === 'rectangular'
    ? 'Rectangular weight geometry uses bw × h; any flange weight width input is ignored.'
    : selfWeightWidthSource === 'explicit'
    ? `Explicit user-supplied TOTAL physical/allocated strip width b_sw = ${selfWeightFlangeWidthMm} mm includes the web; allocation must be checked against drawings and slab loads to avoid double counting.`
    : `${selfWeightWidthSource === 'invalid-effective-width-fallback' ? 'Invalid self-weight width rejected (must be finite, >= bw and give finite area). ' : 'Self-weight strip width is unspecified. '}UNCONFIRMED PROVISIONAL FALLBACK: b_sw = b_eff = ${selfWeightFlangeWidthMm} mm; effective width is NOT proven physical/allocated width. No physical width is inferred from bi.`;
  const weightWidthNoteZh = selfWeightWidthSource === 'rectangular'
    ? '矩形自重幾何採用 bw × h；任何翼緣自重寬度輸入均不採用。'
    : selfWeightWidthSource === 'explicit'
    ? `明確輸入之實體／分配混凝土條帶總寬 b_sw = ${selfWeightFlangeWidthMm} mm 包括肋腹；須按圖則及樓板荷載核實分配以免重複計算。`
    : `${selfWeightWidthSource === 'invalid-effective-width-fallback' ? '無效自重寬度已拒用（須為有限數值、≥ bw 且面積有限）。' : '未指定自重條帶寬度。'}未確認臨時回退假設：b_sw = b_eff = ${selfWeightFlangeWidthMm} mm；有效寬度並非已證實之實體／分配寬度，不會從 bi 推定。`;
  if ((includeSelfWeight && selfWeightWidthAssumed) || selfWeightWidthSource === 'invalid-effective-width-fallback') {
    warnings.push(weightWidthNoteZh);
    warningsEn.push(weightWidthNoteEn);
  }

  if (leftSupport === 'roller' && rightSupport === 'roller') {
    warnings.push(
      '左右兩端同時設為滾軸支座 (Roller–Roller) 欠缺水平約束，實務上至少一端須為鉸支座 (Pinned) 或固定端 (Fixed)。'
    );
    warningsEn.push(
      'Both ends are Roller supports (horizontally unstable). Provide at least one Pinned or Fixed end support.'
    );
  }
  if (!flexure.asProvOk) {
    warnings.push(
      `實配受拉鋼筋 As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm² (${flexure.mainBarLabel}) 低於需求 max(As,req, As,min) = ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(2)} mm²，請增加主筋支數或直徑。`
    );
    warningsEn.push(
      `Provided tension steel As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm² (${flexure.mainBarLabel}) is below required max(As,req, As,min) = ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(2)} mm².`
    );
  }
  if (!flexure.asPrimeProvOk) {
    warnings.push(
      `實配受壓鋼筋 As′,prov = ${flexure.As_prime_prov_mm2.toFixed(2)} mm² (${flexure.compBarLabel}) 低於需求 As′,req = ${flexure.As_prime_req_mm2.toFixed(2)} mm²（Eq. 6.15）。`
    );
    warningsEn.push(
      `Provided compression steel As′,prov = ${flexure.As_prime_prov_mm2.toFixed(2)} mm² (${flexure.compBarLabel}) is below required As′,req = ${flexure.As_prime_req_mm2.toFixed(2)} mm² (Eq. 6.15).`
    );
  }
  if (fcu > 70 && redistributionPct > 0) {
    warnings.push(
      `混凝土等級 C${fcu} > 70 N/mm²：依 CoP Cl. 6.1.2.4(b) Eq. 6.3 禁止進行彎矩重分佈，系統已自動鎖定重分佈為 0%。`
    );
    warningsEn.push(
      `Concrete grade C${fcu} > 70 N/mm²: Moment redistribution is prohibited per CoP Cl. 6.1.2.4(b) Eq. 6.3; locked to 0%.`
    );
  }
  if (!axialIgnoredOk) {
    warnings.push(
      `設計軸力 |Nd| = ${maxAbsNd_kN.toFixed(2)} kN 超過 0.1·fcu·A_c,eff = ${axialIgnoreLimit_kN.toFixed(2)} kN（Cl. 6.1.2.4(a)），不可按純受彎梁忽略軸力影響。`
    );
    warningsEn.push(
      `Design axial force |Nd| = ${maxAbsNd_kN.toFixed(2)} kN exceeds 0.1·fcu·A_c,eff = ${axialIgnoreLimit_kN.toFixed(2)} kN (Cl. 6.1.2.4(a)).`
    );
  }
  if (!flexure.compSteelYieldOk) {
    warnings.push(
      `d'/x = ${(d_prime_mm / flexure.x_mm).toFixed(2)} 超出受壓鋼筋屈服限值（Cl. 6.1.2.4(c)），建議加深截面或依 Figure 3.9 折減壓筋應力。`
    );
    warningsEn.push(
      `d'/x = ${(d_prime_mm / flexure.x_mm).toFixed(2)} exceeds compression steel yielding limit (Cl. 6.1.2.4(c)); deepen section or reduce fsc per Fig. 3.9.`
    );
  }
  if (shear.status === 'FAIL_WEB_CRUSHING') {
    warnings.push(
      `峰值剪應力 v_peak = ${shear.peakShearStress_MPa.toFixed(2)} MPa 超出香港屋宇署上限 min(0.8√fcu, 7.0) = ${shear.v_max_MPa.toFixed(2)} MPa（Cl. 6.1.2.5(a) Eq. 6.19）；不能以距支座d的減低剪力規避上限。`
    );
    warningsEn.push(
      `Peak shear stress = ${shear.peakShearStress_MPa.toFixed(2)} MPa exceeds HK BD ceiling ${shear.v_max_MPa.toFixed(2)} MPa (Cl.6.1.2.5(a), Eq.6.19); reduced critical shear cannot bypass this limit.`
    );
  }
  if (!shear.linkProvisionOk && shear.status !== 'FAIL_WEB_CRUSHING') {
    warnings.push(`所選箍筋無可行間距：75mm軟件下限下實配 Asv/s=${shear.providedLinkRatio.toFixed(4)} < 所需${shear.requiredLinkRatio.toFixed(4)} mm²/mm，或超出0.75d；須增大箍筋／箍腳或修正截面。不得採用此箍筋方案。`);
    warningsEn.push(`No feasible selected link pitch: provision ${shear.providedLinkRatio.toFixed(4)} versus required ${shear.requiredLinkRatio.toFixed(4)} mm²/mm, or pitch exceeds 0.75d. Increase link size/legs or revise section; do not use this cage.`);
  }
  if (!deflection.pass) {
    warnings.push(
      `實際跨高比 L/d = ${deflection.actualRatio.toFixed(2)} 超出容許值 ${deflection.allowableRatio.toFixed(2)}（Cl. 7.3.4 Table 7.3–7.5），請增加梁深 h 或增加 As,prov。`
    );
    warningsEn.push(
      `Actual span/depth L/d = ${deflection.actualRatio.toFixed(2)} exceeds allowable ${deflection.allowableRatio.toFixed(2)} (Cl. 7.3.4 Tables 7.3–7.5).`
    );
  }
  if ((maxSpanM * 1000) / h < 3.0 && !inputs.isTransferBeam) {
    warnings.push(
      `跨深比 L/h = ${((maxSpanM * 1000) / h).toFixed(2)} < 3.0（深梁區間）：建議按 2024 年 4 月修訂新增之 Cl. 6.9 拉壓桿模型覆核。`
    );
    warningsEn.push(
      `Span/depth L/h = ${((maxSpanM * 1000) / h).toFixed(2)} < 3.0 (Deep Beam zone): Verify with Strut-and-Tie Model (Cl. 6.9, Apr 2024 Amend.).`
    );
  }

  const overallStatus: BeamAnalysisResult['overallStatus'] =
    !depthGeometry.valid ||
    !flexure.asProvOk ||
    !flexure.asPrimeProvOk ||
    shear.status === 'FAIL_WEB_CRUSHING' ||
    !shear.linkProvisionOk ||
    !deflection.pass ||
    !axialIgnoredOk
      ? 'FAIL'
      : warnings.length > 0
      ? 'WARN'
      : 'PASS';

  // Dynamic K vs K' / Flanged Eq. 6.17-6.18 Formula Latex (FIXES K > K' static Singly display bug!)
  let kStepFormulaLatex: string;
  let kStepSubstLatex: string;
  let kStepNoteZh: string;
  let kStepNoteEn: string;
  let kStepEqNo: string;

  if (flexure.flangeCondition === 'na-in-web-singly' && flexure.beta_f !== null && flexure.Mf_lim_kNm !== null) {
    kStepFormulaLatex =
      "\\beta_f = 0.45\\frac{h_f}{d}\\left(1-\\frac{b_w}{b_{\\text{eff}}}\\right)\\left(1-\\frac{h_f}{2d}\\right) + K'\\frac{b_w}{b_{\\text{eff}}}, \\quad M \\le \\beta_f f_{cu} b_{\\text{eff}} d^2";
    kStepSubstLatex = `\\beta_f = ${flexure.beta_f.toFixed(4)},\\; M = ${flexure.M_kNm.toFixed(2)} \\le M_{f,\\lim} = ${flexure.Mf_lim_kNm.toFixed(2)}\\text{ kNm}\\; (\\text{Web Singly})`;
    kStepNoteZh = `中性軸落入肋腹（s > hf = ${effectiveHf} mm），但 M ≤ βf·fcu·beff·d²，屬單筋翼緣截面，依 Eq. 6.17–6.18 計算配筋。`;
    kStepNoteEn = `Neutral axis lies in web (s > hf = ${effectiveHf} mm) with M <= beta_f*fcu*beff*d^2; singly reinforced flanged beam per Eq. 6.17-6.18.`;
    kStepEqNo = 'Eq. 6.17 & Eq. 6.18';
  } else if (flexure.flangeCondition === 'na-in-web-doubly' && flexure.beta_f !== null && flexure.Mf_lim_kNm !== null) {
    kStepFormulaLatex =
      'M > \\beta_f f_{cu} b_{\\text{eff}} d^2 \\Rightarrow \\text{Doubly Reinforced Flanged (Cl. 6.1.2.4(a))}';
    kStepSubstLatex = `\\beta_f = ${flexure.beta_f.toFixed(4)},\\; M = ${flexure.M_kNm.toFixed(2)} > M_{f,\\lim} = ${flexure.Mf_lim_kNm.toFixed(2)}\\text{ kNm}\\; (\\text{Doubly})`;
    kStepNoteZh = `彎矩超出翼緣＋肋腹混凝土承壓上限 βf·fcu·beff·d²，屬雙筋翼緣截面，須配置受壓鋼筋 As′。`;
    kStepNoteEn = `Moment exceeds flange+web concrete capacity beta_f*fcu*beff*d^2; doubly reinforced flanged section requiring As'.`;
    kStepEqNo = 'Eq. 6.18 & Cl. 6.1.2.4(a)';
  } else if (flexure.mode === 'doubly_reinforced') {
    // FIXED: Explicitly display Doubly Reinforced formula when K > K'!
    kStepFormulaLatex =
      "K = \\frac{M}{b d^2 f_{cu}}, \\quad K > K' \\Rightarrow \\text{Doubly Reinforced (Eq. 6.13–6.16)}";
    kStepSubstLatex = `K = \\frac{${flexure.M_kNm.toFixed(2)}\\times 10^6}{${flexure.bComp_mm.toFixed(0)}\\times ${d_mm.toFixed(2)}^2 \\times ${fcu}} = ${flexure.K.toFixed(4)} > K' = ${flexure.K_prime.toFixed(3)}\\; (\\text{Doubly})`;
    kStepNoteZh = `K = ${flexure.K.toFixed(4)} > K′ = ${flexure.K_prime.toFixed(3)}，屬雙筋截面（Doubly Reinforced），須按 Eq. 6.13–6.16 配置受壓鋼筋 As′。`;
    kStepNoteEn = `K = ${flexure.K.toFixed(4)} > K' = ${flexure.K_prime.toFixed(3)}: Doubly reinforced section; compression steel As' required per Eq. 6.13-6.16.`;
    kStepEqNo = appliedRedistPct > 10 ? 'Eq. 6.7, 6.9 & 6.13–6.16' : 'Eq. 6.7, 6.8 & 6.13–6.16';
  } else {
    kStepFormulaLatex =
      "K = \\frac{M}{b d^2 f_{cu}}, \\quad K \\le K' \\Rightarrow \\text{Singly Reinforced (Eq. 6.10–6.12)}";
    kStepSubstLatex = `K = \\frac{${flexure.M_kNm.toFixed(2)}\\times 10^6}{${flexure.bComp_mm.toFixed(0)}\\times ${d_mm.toFixed(2)}^2 \\times ${fcu}} = ${flexure.K.toFixed(4)} \\le K' = ${flexure.K_prime.toFixed(3)}\\; (\\text{Singly})`;
    kStepNoteZh =
      flexure.flangeCondition === 'na-in-flange'
        ? `K ≤ K′ 且應力塊深 s ≤ hf（中性軸在翼緣內），按寬度 beff = ${effectiveFlangeWidthMm.toFixed(0)} mm 單筋截面設計。`
        : flexure.flangeCondition === 'flange-in-tension'
        ? `負彎矩區頂部翼緣受拉、底部肋腹受壓（b = bw = ${bw} mm），K ≤ K′ 屬單筋截面。`
        : 'K ≤ K′，屬單筋矩形截面（Singly Reinforced，不需配置受壓鋼筋）。';
    kStepNoteEn =
      flexure.flangeCondition === 'na-in-flange'
        ? `K <= K' and stress block lies within flange (s <= hf); singly reinforced using beff = ${effectiveFlangeWidthMm.toFixed(0)} mm.`
        : 'K <= K\': Singly reinforced section; compression steel not required.';
    kStepEqNo = appliedRedistPct > 10 ? 'Eq. 6.7 & Eq. 6.9' : 'Eq. 6.7 & Eq. 6.8';
  }

  const supportDesc = `${leftSupport.toUpperCase()} – ${rightSupport.toUpperCase()}`;
  const spanListText = spanLengthsM.map((l) => `${l.toFixed(2)}m`).join(' + ');

  // Geometry is elementary dimensional arithmetic, NOT Concrete Eq. 5.1.
  // Display 12 significant digits to suppress FP tails; solver values remain unrounded.
  const displayNumber = (value: number) => Number(value.toPrecision(12)).toString();
  const bwM = bw / 1000;
  const hM = h / 1000;
  const hfM = effectiveHf / 1000;
  const bswM = selfWeightFlangeWidthMm / 1000;
  const weightAreaM2 = selfWeightAreaMm2 / 1e6;
  const calculatedWeight = CONCRETE_UNIT_WEIGHT_KN_M3 * weightAreaM2;
  const webAreaDisplay = displayNumber(selfWeightWebAreaMm2 / 1e6);
  const flangeAreaDisplay = displayNumber(selfWeightFlangeAreaMm2 / 1e6);
  const areaDisplay = displayNumber(weightAreaM2);
  const weightGeometryLatex = sectionType === 'rectangular'
    ? `A_{sw}=${displayNumber(bwM)}\\times ${displayNumber(hM)}=${areaDisplay}\\text{ m}^2`
    : `A_{web}=b_w(h-h_f)\\\\=${displayNumber(bwM)}\\times(${displayNumber(hM)}-${displayNumber(hfM)})\\\\=${webAreaDisplay}\\text{ m}^2\\\\A_{flange}=h_f b_{sw}\\\\=${displayNumber(hfM)}\\times ${displayNumber(bswM)}=${flangeAreaDisplay}\\text{ m}^2\\\\A_{sw}=${webAreaDisplay}+${flangeAreaDisplay}\\\\=${areaDisplay}\\text{ m}^2`;
  const weightSubstitutionLatex = `\\begin{gathered}b_w=${displayNumber(bwM)}\\text{ m},\\ h=${displayNumber(hM)}\\text{ m}\\\\h_f=${displayNumber(hfM)}\\text{ m},\\ b_{sw}=${displayNumber(bswM)}\\text{ m}\\\\b_{eff}=${displayNumber(effectiveFlangeWidthMm / 1000)}\\text{ m}\\\\${weightGeometryLatex}\\\\G_{k,self,calc}=24.5\\times ${areaDisplay}\\\\=${displayNumber(calculatedWeight)}\\text{ kN/m}\\\\I_{sw}=${includeSelfWeight ? 1 : 0}\\quad\\text{${includeSelfWeight ? 'INCLUDED' : 'EXCLUDED'}}\\\\G_{k,self}=${includeSelfWeight ? 1 : 0}\\times(24.5\\times ${areaDisplay})\\\\=${displayNumber(selfWeight_kNm)}\\text{ kN/m}\\end{gathered}`;

  const steps: TraceableStep[] = [
    {
      stepId: 'beam.load.uls',
      category: 'LOAD',
      title: '極限荷載組合與多工況包絡 ULS Load Cases & Envelope',
      titleEn: 'ULS Load Cases & Multi-Case Envelope',
      symbol: 'Env M+/M-/V',
      value: `+${maxSagging_kNm.toFixed(1)} / ${maxHogging_kNm.toFixed(1)} kNm · ${maxShear_kN.toFixed(1)} kN`,
      unit: '-',
      formulaLatex: String.raw`w_d=\gamma_g(g_k)+\gamma_q(q_k)`,
      formulaKind: 'geometry-load',
      substitutionLatex: weightSubstitutionLatex,
      workingGroups: buildBeamUlsWorkingGroups({
        cases: loadCaseResults, activeId: resolvedActiveId, selfWeight: selfWeight_kNm,
        extraG: gkExtra, q: qk, tdlG: tdlGkPeak, tdlQ: tdlQkPeak,
        pointG: pointLoadGk, pointQ: pointLoadQk,
        simplySupported: spanCount === 1 && leftSupport !== 'fixed' && rightSupport !== 'fixed' && rightSupport !== 'free',
      }),
      status: (includeSelfWeight && selfWeightWidthAssumed) || selfWeightWidthSource === 'invalid-effective-width-fallback' ? 'WARN' : 'INFO',
      note: `自重${includeSelfWeight ? '包括' : '不包括'}；幾何面積公式並非 Code Eq. 5.1。${weightWidthNoteZh} ${effectiveWidthNoteZh} 支座：${supportDesc}｜跨長：[${spanListText}]（總長 ${totalLengthM.toFixed(2)} m）｜${loadCaseResults.length} 個荷載工況；容重依 DIL Cl. 2.2.1.1 + Appendix A（印刷第 20 頁）；荷載系數依 Concrete Cl. 2.3.2.1, Table 2.1（印刷第 11 頁）。`,
      noteEn: `Self-weight ${includeSelfWeight ? 'INCLUDED' : 'EXCLUDED'}; area formula is geometry, not Code Eq. 5.1. ${weightWidthNoteEn} ${effectiveWidthNoteEn} Supports: ${supportDesc} | Spans: [${spanListText}] | ${loadCaseResults.length} active load case(s). Density: DIL Cl. 2.2.1.1 + Appendix A (printed p. 20); factors: Concrete Cl. 2.3.2.1, Table 2.1 (printed p. 11).`,
      copSource: makeRef(
        'Section 2: Basis of Design & CoP DIL 2011',
        'Concrete Cl. 2.3.2.1 & DIL Cl. 2.2.1.1 + Appendix A (printed p. 20)',
        11,
        undefined,
        'Concrete Table 2.1 (printed p. 11); DIL Appendix A (24.5 kN/m³, printed p. 20)',
        'DIL Cl. 2.2.1.1 uses known/design dimensions and density. Weight area is geometry, not Eq. 5.1; b_eff fallback is unconfirmed. Pattern loading: Concrete Cl. 5.2.5.'
      ),
    },
    depthTrace,
    ...(sectionType !== 'rectangular'
      ? [
          {
            stepId: 'beam.flange.beff',
            category: 'DETAILING' as const,
            title: `翼緣有效寬度 Effective Flange Width (${sectionType.toUpperCase()})`,
            titleEn: `Effective Flange Width (${sectionType.toUpperCase()})`,
            symbol: 'b_eff / h_f',
            value: `${effectiveFlangeWidthMm.toFixed(0)} / ${effectiveHf.toFixed(0)}`,
            unit: 'mm',
            formulaLatex: flangeTrace.formulaLatex,
            formulaKind: flangeWidthMode === 'manual' ? 'numerical' as const : undefined,
            sourcePages: [37],
            substitutionLatex: flangeTrace.substitutionLatex,
            status: flangeTrace.needsReview ? 'WARN' as const : 'INFO' as const,
            note: `${effectiveWidthNoteZh} ${flangeTrace.note} 正彎區取頂翼緣受壓（hf = ${effectiveHf} mm）；負彎支座區取肋腹受壓（bw = ${bw} mm）。`,
            noteEn: `${effectiveWidthNoteEn} ${flangeTrace.noteEn} Sagging uses compressed top flange; hogging uses compressed web bw = ${bw} mm.`,
            copSource: makeRef(
              'Section 5: Structural Analysis',
              'Clause 5.2.1.2(a)',
              37,
              flangeWidthMode === 'auto' ? 'Eq. 5.1 – Eq. 5.3' : undefined,
              'Figure 5.1 & Figure 5.2a',
              'Printed p. 37 / PDF p. 51. b_i is available per-side geometry; l_pi uses legacy software approximation. Note 1(a) interface shear / transverse reinforcement is not checked.'
            ),
          },
        ]
      : []),
    {
      stepId: 'beam.axial.threshold',
      category: 'AXIAL',
      title: '梁軸力忽略門檻 Axial Thrust Limit Check',
      titleEn: 'Beam Axial Thrust Limit Check',
      symbol: '|N_d|',
      value: `${maxAbsNd_kN.toFixed(2)} / ${axialIgnoreLimit_kN.toFixed(2)}`,
      unit: 'kN',
      formulaLatex: '|N_d| \\le 0.1 f_{cu} A_{c,eff}',
      substitutionLatex: `A_{c,eff}=${grossAreaMm2}\\text{ mm}^2,\\quad ${maxAbsNd_kN.toFixed(2)} ${axialIgnoredOk ? '\\le' : '>'} 0.1 \\times ${fcu} \\times ${grossAreaMm2} \\times 10^{-3} = ${axialIgnoreLimit_kN.toFixed(2)}\\text{ kN}`,
      status: axialIgnoredOk ? 'PASS' : 'FAIL',
      note: 'A_c,eff 保留原有效設計截面面積；自重條帶寬度不會增加軸力門檻、剛度或截面抗力。',
      noteEn: 'A_c,eff retains the legacy effective DESIGN section area; weight strip width does not increase the axial threshold, stiffness or section resistance.',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(a)',
        46,
        undefined,
        'Beam section analysis assumptions',
        '當設計極限軸力不超過 0.1·fcu·Ac 時，梁截面抗彎分析可忽略軸力效應。'
      ),
    },
    {
      stepId: 'beam.flexure.k_factor',
      category: 'FLEXURE',
      title: '受彎係數與單／雙筋判別 Flexural K vs K′ / βf',
      titleEn: 'Flexural Moment Factor K vs K′ / βf',
      symbol: flexure.beta_f !== null ? 'M / Mf,lim' : 'K / K′',
      value:
        flexure.beta_f !== null && flexure.Mf_lim_kNm !== null
          ? `${flexure.M_kNm.toFixed(1)} / ${flexure.Mf_lim_kNm.toFixed(1)} kNm`
          : `${flexure.K.toFixed(4)} / ${flexure.K_prime.toFixed(3)}`,
      unit: '-',
      formulaLatex: kStepFormulaLatex,
      substitutionLatex: kStepSubstLatex,
      status: flexure.mode === 'singly_reinforced' ? 'PASS' : 'WARN',
      note: kStepNoteZh,
      noteEn: kStepNoteEn,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        flexure.beta_f !== null ? 'Clause 6.1.2.4(d)' : 'Clause 6.1.2.4(b)-(c)',
        flexure.beta_f !== null ? 47 : 47,
        kStepEqNo,
        'Figure 6.1 (p. 46)',
        '香港強度分檔：fcu ≤ 45 取 K′=0.156；45 < fcu ≤ 70 取 0.120；70 < fcu ≤ 100 取 0.094 且禁用彎矩重分佈。'
      ),
    },
    {
      stepId: 'beam.flexure.lever_arm',
      category: 'FLEXURE',
      title: '內力臂與中性軸深度 Lever Arm z & Neutral Axis x',
      titleEn: 'Lever Arm z & Neutral Axis Depth x',
      symbol: 'z / x',
      value: `${flexure.z_mm.toFixed(2)} / ${flexure.x_mm.toFixed(2)}`,
      unit: 'mm',
      formulaLatex: `z = d\\left(0.5 + \\sqrt{0.25 - \\frac{${flexure.mode === 'singly_reinforced' ? 'K' : "K'" }}{0.9}}\\right) \\le 0.95d, \\quad x = \\frac{d-z}{${flexure.alpha_z.toFixed(2)}}`,
      substitutionLatex: `s = ${flexure.stressBlockFactor.toFixed(2)}x \\Rightarrow \\frac{s}{2} = ${flexure.alpha_z.toFixed(2)}x,\\; z = ${flexure.z_mm.toFixed(2)}\\text{ mm } (${(flexure.z_mm / d_mm).toFixed(2)}d),\\; x = ${flexure.x_mm.toFixed(2)}\\text{ mm } (${flexure.x_over_d.toFixed(2)}d)`,
      status: 'PASS',
      note: `中性軸換算係數 ${flexure.alpha_z.toFixed(2)}（0.45 / 0.40 / 0.36）直接載於 CoP Concrete 2013 Cl. 6.1.2.4(c) Eq. 6.11（單筋）與 Eq. 6.14（雙筋，官方書頁 p. 47），源自 Fig. 6.1（p. 46）矩形壓應力塊深度 s = 0.9x / 0.8x / 0.72x 之合力形心 s/2。`,
      noteEn: `Neutral axis factor ${flexure.alpha_z.toFixed(2)} (0.45 / 0.40 / 0.36) comes from Cl. 6.1.2.4(c) Eq. 6.11 & Eq. 6.14 (p. 47), derived from Fig. 6.1 (p. 46) stress block centroid 0.5*s (s = 0.9x / 0.8x / 0.72x).`,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(c)',
        47,
        flexure.mode === 'singly_reinforced'
          ? 'Eq. 6.10 & Eq. 6.11'
          : 'Eq. 6.13 & Eq. 6.14',
        'Figure 6.1 (p. 46)',
        '純受彎內力臂上限 0.95d（Cl. 6.1.2.4(a)(v)）；Eq. 6.11/6.14 分檔：fcu≤45 取 0.45、45<fcu≤70 取 0.40、70<fcu≤100 取 0.36。'
      ),
    },
    {
      stepId: 'beam.flexure.steel',
      category: 'FLEXURE',
      title: '縱向配筋需求與實配校核 Flexural Steel (As,req vs As,prov)',
      titleEn: 'Tension & Compression Steel (As,req vs As,prov)',
      symbol: 'As,prov',
      value: `${flexure.mainBarLabel} = ${flexure.As_prov_mm2.toFixed(1)} / req ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(1)}`,
      unit: 'mm²',
      formulaLatex:
        flexure.flangeCondition === 'na-in-web-singly'
          ? 'A_{s,\\text{req}} = \\frac{M + k_1 f_{cu} b_w d(k_2 d - h_f)}{0.87 f_y (d - 0.5 h_f)}\\; (\\text{Eq. 6.17})'
          : flexure.mode === 'singly_reinforced'
          ? 'A_{s,\\text{req}} = \\frac{M}{0.87 f_y z}, \\quad A_{s,\\text{prov}} \\ge \\max(A_{s,\\text{req}}, A_{s,\\min})'
          : "A_s' = \\frac{(K-K')f_{cu}bd^2}{0.87 f_y (d-d')}, \\quad A_{s,\\text{req}} = \\frac{K'f_{cu}bd^2}{0.87 f_y z} + A_s'",
      substitutionLatex: `A_{s,\\text{req}} = ${flexure.As_req_mm2.toFixed(1)},\\; A_{s,\\min} = ${flexure.As_min_mm2.toFixed(1)},\\; A_{s,\\text{prov}} (${flexure.mainBarLabel}) = ${flexure.As_prov_mm2.toFixed(1)}\\text{ mm}^2\\; (${(flexure.asProvRatio * 100).toFixed(1)}\\%)`,
      status:
        !flexure.asProvOk || !flexure.asPrimeProvOk
          ? 'FAIL'
          : flexure.compSteelYieldOk
          ? 'PASS'
          : 'WARN',
      note: `主控區：${governingFlexureZone === 'hogging' ? '支座負彎區 Hogging' : '跨中正彎區 Sagging'}｜正彎需筋 ${saggingFlexure.As_req_mm2.toFixed(1)} mm² / 負彎需筋 ${hoggingFlexure.As_req_mm2.toFixed(1)} mm²｜嚴格 0.45 fcu 應力塊平衡承載力 Mu = ${flexure.Mu_cap_kNm.toFixed(2)} kNm（${flexure.mode === 'singly_reinforced' ? '單筋不含頂部架立筋' : '雙筋按應變相容計 fsc'}）｜受壓／架立筋 ${flexure.compBarLabel} = ${flexure.As_prime_prov_mm2.toFixed(1)} mm²。`,
      noteEn: `Governing: ${governingFlexureZone} | Sagging As,req = ${saggingFlexure.As_req_mm2.toFixed(1)} mm², Hogging As,req = ${hoggingFlexure.As_req_mm2.toFixed(1)} mm² | Exact 0.45 fcu stress-block Mu = ${flexure.Mu_cap_kNm.toFixed(2)} kNm (${flexure.mode === 'singly_reinforced' ? 'carrier bars excluded' : 'strain-compatible fsc'}).`,
      copSource: makeRef(
        'Section 3, Section 6 & Section 9',
        'Cl. 3.2.3, Cl. 6.1.2.4(c)-(d) & Cl. 9.2.1.1',
        47,
        flexure.flangeCondition === 'na-in-web-singly'
          ? 'Eq. 6.17'
          : flexure.mode === 'singly_reinforced'
          ? 'Eq. 6.12'
          : 'Eq. 6.15 & Eq. 6.16',
        'Table 3.3 (p. 20) & Table 9.1 (p. 136)',
        '鋼筋規格依 CS2:2012 (φ = 6–50 mm) 及 Table 3.3；翼緣梁最小配筋依 Table 9.1 區分肋腹受拉／翼緣受拉。'
      ),
    },
    {
      stepId: 'beam.shear.stress',
      category: 'SHEAR',
      title: '峰值剪應力上限與臨界剪應力 Peak Ceiling & Critical Shear',
      titleEn: 'Peak Shear Ceiling & Critical Section Shear',
      symbol: 'v_peak / v_max',
      value: `${shear.peakShearStress_MPa.toFixed(3)} / ${shear.v_max_MPa.toFixed(2)}`,
      unit: 'N/mm²',
      formulaLatex: 'v_{peak} = \\frac{V_{max}}{b_v d} \\le \\min\\left(0.8\\sqrt{f_{cu}},\\, 7.0\\text{ N/mm}^2\\right)',
      substitutionLatex: `v_{peak}=\\frac{${displayNumber(shear.V_max_kN)}\\times10^3}{${bw}(${displayNumber(d_mm)})}=${displayNumber(shear.peakShearStress_MPa)} ${shear.peakShearStress_MPa <= shear.v_max_MPa ? '\\le' : '>'} ${displayNumber(shear.v_max_MPa)}\\mathrm{N/mm^2}\\\\v_{crit}=\\frac{${displayNumber(shear.V_crit_kN)}\\times10^3}{${bw}(${displayNumber(d_mm)})}=${displayNumber(shear.v_MPa)}\\mathrm{N/mm^2}`,
      status: shear.status === 'FAIL_WEB_CRUSHING' ? 'FAIL' : 'PASS',
      note: `峰值包絡主控工況：${governingCaseShear}；上限以Vmax檢核。箍筋需求取距支座座標≥d的網格剪力（Vmax=${shear.V_max_kN.toFixed(1)} → Vcrit=${shear.V_crit_kN.toFixed(1)} kN）；此座標不是已輸入的實際支座面，未處理有限支座寬或離網格d位置，臨界工況亦未單獨識別。bv=bw=${bw} mm。`,
      noteEn: `Peak governing case: ${governingCaseShear}; ceiling uses Vmax. Links use sampled shear at distance ≥d from support coordinates (Vmax=${shear.V_max_kN.toFixed(1)} -> Vcrit=${shear.V_crit_kN.toFixed(1)} kN). Coordinates are not verified support faces; finite support width, off-grid d locations and separate critical-case identity are not resolved. bv=bw=${bw} mm.`,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.5(a)',
        48,
        'Eq. 6.19',
        'Table 6.2',
        '香港混凝土守則 2013 上限為 7.0 N/mm²（區別於 BS 8110 之 5.0 N/mm²），翼緣梁 bv 取肋寬 bw。'
      ),
    },
    createBeamConcreteShearTrace({ bv: bw, d: d_mm, As_prov: flexure.As_prov_mm2, fcu }),
    {
      stepId: 'beam.shear.links',
      category: 'SHEAR',
      title: '混凝土抗剪與箍筋配置 Shear Links (vc, vr & fyv)',
      titleEn: 'Concrete Shear vc, vr & Shear Links (fyv)',
      symbol: 'Links',
      value: shear.linkLabel,
      unit: `Grade ${linkSteelGrade}`,
      formulaLatex:
        shear.status === 'DESIGN_LINKS'
          ? '\\frac{A_{sv}}{s_v} \\ge \\frac{b_v (v - v_c)}{0.87 f_{yv}}, \\quad s_v \\le 0.75d'
          : '\\frac{A_{sv}}{s_v} \\ge \\frac{v_r b_v}{0.87 f_{yv}}, \\quad v_r = 0.4\\left(\\frac{\\min(f_{cu},80)}{40}\\right)^{2/3}',
      substitutionLatex: `f_{yv} = ${fyv}\\text{ MPa},\\; v_c = ${shear.vc_MPa.toFixed(3)},\\; v_r = ${shear.vr_MPa.toFixed(3)}\\text{ MPa} \\Rightarrow \\frac{A_{sv}}{s_v} = ${(shear.Asv_over_sv ?? 0).toFixed(3)} \\Rightarrow ${shear.linkLabel}`,
      sourcePages: [48, 49],
      workingGroups: [{
        id: 'beam.shear.links.decision', title: '① 實際抗剪判別 Actual shear classification',
        lines: [
          `v=${displayNumber(shear.v_MPa)},\\quad 0.5v_c=${displayNumber(0.5 * shear.vc_MPa)}`,
          `v_c+v_r=${displayNumber(shear.vc_MPa)}+${displayNumber(shear.vr_MPa)}=${displayNumber(shear.vc_MPa + shear.vr_MPa)}\\;\\mathrm{N/mm^2}`,
          `v_{max}=${displayNumber(shear.v_max_MPa)}\\;\\mathrm{N/mm^2},\\quad\\text{${shear.status.replaceAll('_', ' ')}}`,
          `r_{min}=v_rb_v/(0.87f_{yv})=${displayNumber(shear.vr_MPa)}(${bw})/(0.87(${fyv}))=${displayNumber(shear.vr_MPa * bw / (0.87 * fyv))}\\;\\mathrm{mm^2/mm}`,
          `r_{design}=${shear.Asv_over_sv === null ? '\\text{INVALID}' : displayNumber(shear.Asv_over_sv)}\\;\\mathrm{mm^2/mm}`,
        ],
      }, {
        id: 'beam.shear.links.spacing', title: '② 箍筋面積與間距 Link area & spacing',
        note: '0.75d is the code spanwise limit. 300 mm cap, 25 mm rounding and 75 mm floor are software conventions, not CoP equations; floor may be inadequate for very high demand. Transverse leg spacing/ductility/anchorage not checked. 300mm上限、25mm取整及75mm下限屬軟件慣例，高需求時下限未必足夠；未核實橫向箍腳、延性及錨固。',
        lines: [
          `A_{sv}=2\\pi(${linkDia})^2/4=${displayNumber(2 * barAreaMm2(linkDia))}\\;\\mathrm{mm^2}`,
          `s_{code}=0.75(${displayNumber(d_mm)})=${displayNumber(0.75 * d_mm)}\\;\\mathrm{mm}`,
          `s_{provided}=${shear.sv_mm}\\;\\mathrm{mm},\\quad r_{provided}=${displayNumber(2 * barAreaMm2(linkDia) / shear.sv_mm)}\\;\\mathrm{mm^2/mm}`,
          `r_{required}=${displayNumber(shear.requiredLinkRatio)}\\;\\mathrm{mm^2/mm},\\quad\\text{${shear.linkProvisionOk ? 'PROVISION OK' : 'FAIL: NO FEASIBLE PITCH'}}`,
        ],
      }],
      status: !shear.linkProvisionOk ? 'FAIL' : 'PASS',
      note: `狀態：${shear.status}；vc 守衛及代入見前一步。實配 As,prov = ${flexure.As_prov_mm2.toFixed(1)} mm² 須滿足延伸及錨固。2023 年 6 月修訂 Cl. 9.9.1.3(b) Fig. 9.6a 延性箍筋細節未由此間距計算核實。`,
      noteEn: `Status: ${shear.status}; vc guards are shown in the preceding step. As,prov = ${flexure.As_prov_mm2.toFixed(1)} mm² requires continuity/anchorage. Jun 2023 Cl.9.9.1.3(b) Fig.9.6a ductility detailing is not verified by this spacing calculation.`,
      copSource: makeRef(
        'Section 3 & Section 6',
        'Cl. 3.2.3 & Cl. 6.1.2.5(b)-(d)',
        48,
        undefined,
        'Table 3.3, Table 6.2 & Table 6.3',
        'Table 6.3 Note 3 計算 vc 強度乘數時 fcu 上限為 80 N/mm²（印刷p.49/PDF p.63）；Table 6.2 Note 2 計算 vr 時 fcu > 40 須放大（上限80）。'
      ),
    },
    {
      stepId: 'beam.sls.deflection',
      category: 'SLS',
      title: '正常使用跨高比檢核 SLS Deflection (L/d)',
      titleEn: 'SLS Deflection Span/Effective Depth Check',
      symbol: 'L / d',
      value: `${deflection.actualRatio.toFixed(2)} / ${deflection.allowableRatio.toFixed(2)}`,
      unit: '-',
      formulaLatex:
        '\\left(\\frac{L}{d}\\right)_{\\text{act}} \\le \\left(\\frac{L}{d}\\right)_{\\text{basic}} \\times MF_t \\times MF_c \\times MF_{>10\\text{m}}',
      substitutionLatex: `${deflection.actualRatio.toFixed(2)} ${deflection.pass ? '\\le' : '>'} ${deflection.basicRatio.toFixed(1)} \\times ${deflection.tensionMF.toFixed(2)} \\times ${deflection.compMF.toFixed(2)} \\times ${deflection.longSpanFactor.toFixed(2)} = ${deflection.allowableRatio.toFixed(2)}`,
      status: deflection.pass ? 'PASS' : 'FAIL',
      note: `最長跨 Lmax = ${maxSpanM.toFixed(2)} m｜使用應力 fs = ${deflection.fs_MPa.toFixed(1)} MPa｜最大彈性撓度 δ ≈ ${maxDeflection_mm.toFixed(2)} mm (L/${Math.round((maxSpanM * 1000) / Math.max(maxDeflection_mm, 0.01))})。`,
      noteEn: `Governing span Lmax = ${maxSpanM.toFixed(2)} m | fs = ${deflection.fs_MPa.toFixed(1)} MPa | Elastic deflection delta = ${maxDeflection_mm.toFixed(2)} mm.`,
      copSource: makeRef(
        'Section 7: Serviceability Limit States',
        'Cl. 7.3.4.2 – 7.3.4.5',
        107,
        undefined,
        'Table 7.3, Table 7.4 & Table 7.5',
        '翼緣梁按 bw/beff 於 0.3–1.0 間線性內插 Table 7.3 基本跨高比；跨度 > 10 m 乘以 10/span。'
      ),
    },
  ];

  // Optional Hong Kong Transfer Beam (Deep Beam / Cl. 6.9 STM + Cl. 6.1.2.5(g) Enhanced Shear)
  let transferBeam: TransferBeamResult | undefined;
  let finalOverallStatus: BeamAnalysisResult['overallStatus'] = overallStatus;
  let resolvedPd_kN = Pd_kN;
  let resolvedReactions_kN = primaryCase.reactions_kN;
  if (inputs.isTransferBeam) {
    const tbEval = evaluateTransferBeam({
      inputs,
      totalLengthM,
      governingSpanM: maxSpanM,
      pointLoadPosClampedM,
      d_mm,
      effectiveFy: fy,
      effectiveFyv: fyv,
      Pd_kN,
      wd_kNm,
      maxSagging_kNm,
      maxShear_kN,
      reactions_kN: primaryCase.reactions_kN,
      loadCaseResults,
      As_prov_bottom_mm2: saggingFlexure.As_prov_mm2,
      vc_base_MPa: shear.vc_MPa,
      v_max_MPa: shear.v_max_MPa,
      linkSpacing_mm: shear.sv_mm,
    });
    transferBeam = tbEval.result;
    resolvedPd_kN = tbEval.result.Pd_col_kN;
    resolvedReactions_kN = tbEval.governingReactions_kN;
    steps.push(...tbEval.steps);
    warnings.push(...tbEval.warnings);
    warningsEn.push(...tbEval.warningsEn);
    if (finalOverallStatus === 'FAIL' || tbEval.result.status === 'FAIL') {
      finalOverallStatus = 'FAIL';
    } else if (tbEval.result.status === 'BLOCKED') {
      finalOverallStatus = 'BLOCKED';
    } else {
      finalOverallStatus = 'NOT_ASSESSED';
    }
  }

  return {
    spanCount,
    spanLengthsM,
    leftSupport,
    rightSupport,
    sectionType,
    effectiveFlangeWidthMm,
    flangeThicknessMm: effectiveHf,
    grossAreaMm2,
    selfWeightFlangeWidthMm,
    selfWeightAreaMm2,
    selfWeightWidthAssumed,
    selfWeightWidthSource,
    totalLengthM,
    supportPositionsM,
    pointLoadPosClampedM,
    d_mm,
    d_prime_mm,
    Ec_kNmm2,
    effectiveFy: fy,
    effectiveFyv: fyv,
    selfWeight_kNm,
    wd_kNm,
    tdlPeakWd_kNm,
    Pd_kN: resolvedPd_kN,
    Nd_kN: signedGovNd_kN,
    reactions_kN: resolvedReactions_kN,
    maxSagging_kNm,
    maxHogging_kNm,
    maxShear_kN,
    maxDeflection_mm,
    governingMoment_kNm,
    governingFlexureZone,
    governingCaseSagging,
    governingCaseHogging,
    governingCaseShear,
    activeLoadCaseId: resolvedActiveId,
    loadCaseResults,
    axialIgnoreLimit_kN,
    axialIgnoredOk,
    stations,
    flexure,
    saggingFlexure,
    hoggingFlexure,
    shear,
    deflection,
    transferBeam,
    overallStatus: finalOverallStatus,
    warnings,
    warningsEn,
    steps,
  };
}

export const HK_BEAM_PRESETS: Record<string, { inputs: BeamInputs }> = {
  residential: {
    inputs: {
      supportType: 'simply-supported',
      spanCount: 2,
      spanM: 6.0,
      spanMode: 'equal',
      spanLengthsM: [6.0, 6.0],
      leftSupport: 'pinned',
      rightSupport: 'roller',
      sectionType: 'rectangular',
      flangeWidthMode: 'auto',
      flangeWidthMm: 1200,
      flangeThicknessMm: 150,
      slabClearDistMm: 2000,
      widthMm: 300,
      depthMm: 600,
      coverMm: 30,
      fcu: 35,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      mainBarDia: 25,
      compBarDia: 16,
      linkDia: 10,
      asProvMode: 'auto',
      mainBarCount: 4,
      compBarCount: 2,
      includeSelfWeight: true,
      gkExtra: 16.0,
      qk: 12.0,
      tdlShape: 'symmetric',
      tdlGkPeak: 12.0,
      tdlQkPeak: 8.0,
      pointLoadGk: 0,
      pointLoadQk: 0,
      pointLoadPosM: 3.0,
      axialNk: 0,
      redistributionPct: 0,
      loadCases: createDefaultBeamLoadCases(false),
      activeLoadCaseId: 'envelope',
    },
  },
  officeContinuous: {
    inputs: {
      supportType: 'continuous',
      spanCount: 3,
      spanM: 7.5,
      spanMode: 'unequal',
      spanLengthsM: [6.5, 8.5, 6.5],
      leftSupport: 'pinned',
      rightSupport: 'roller',
      sectionType: 't-beam',
      flangeWidthMode: 'auto',
      flangeWidthMm: 1500,
      flangeThicknessMm: 150,
      slabClearDistMm: 2400,
      widthMm: 350,
      depthMm: 700,
      coverMm: 35,
      fcu: 45,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      mainBarDia: 25,
      compBarDia: 20,
      linkDia: 10,
      asProvMode: 'auto',
      mainBarCount: 5,
      compBarCount: 2,
      includeSelfWeight: true,
      gkExtra: 22.0,
      qk: 20.0,
      tdlShape: 'symmetric',
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 45.0,
      pointLoadQk: 30.0,
      pointLoadPosM: 10.75,
      axialNk: 0,
      redistributionPct: 10,
      loadCases: createDefaultBeamLoadCases(true),
      activeLoadCaseId: 'envelope',
    },
  },
  cantileverBalcony: {
    inputs: {
      supportType: 'cantilever',
      spanCount: 2,
      spanM: 2.8,
      spanMode: 'equal',
      spanLengthsM: [2.8, 2.8],
      leftSupport: 'fixed',
      rightSupport: 'free',
      sectionType: 'l-beam',
      flangeWidthMode: 'auto',
      flangeWidthMm: 800,
      flangeThicknessMm: 150,
      slabClearDistMm: 1800,
      widthMm: 250,
      depthMm: 500,
      coverMm: 35,
      fcu: 40,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      mainBarDia: 20,
      compBarDia: 16,
      linkDia: 10,
      asProvMode: 'auto',
      mainBarCount: 4,
      compBarCount: 2,
      includeSelfWeight: true,
      gkExtra: 12.0,
      qk: 9.0,
      tdlShape: 'descending',
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 15.0,
      pointLoadQk: 10.0,
      pointLoadPosM: 2.8,
      axialNk: 0,
      redistributionPct: 0,
      loadCases: createDefaultBeamLoadCases(false),
      activeLoadCaseId: 'envelope',
    },
  },
  transferC80: {
    inputs: {
      supportType: 'simply-supported',
      spanCount: 2,
      spanM: 7.0,
      spanMode: 'equal',
      spanLengthsM: [7.0, 7.0],
      leftSupport: 'fixed',
      rightSupport: 'fixed',
      sectionType: 'rectangular',
      flangeWidthMode: 'manual',
      flangeWidthMm: 1200,
      flangeThicknessMm: 150,
      slabClearDistMm: 2000,
      widthMm: 400,
      depthMm: 850,
      coverMm: 40,
      fcu: 80,
      mainSteelGrade: '500C',
      linkSteelGrade: '500B',
      mainBarDia: 32,
      compBarDia: 25,
      linkDia: 12,
      asProvMode: 'auto',
      mainBarCount: 6,
      compBarCount: 3,
      includeSelfWeight: true,
      gkExtra: 55.0,
      qk: 45.0,
      tdlShape: 'symmetric',
      tdlGkPeak: 25.0,
      tdlQkPeak: 15.0,
      pointLoadGk: 180.0,
      pointLoadQk: 120.0,
      pointLoadPosM: 3.5,
      axialNk: 120.0,
      redistributionPct: 0,
      loadCases: createDefaultBeamLoadCases(false),
      activeLoadCaseId: 'envelope',
    },
  },
  transferBeam: {
    inputs: {
      supportType: 'simply-supported',
      spanCount: 2,
      spanM: 6.0,
      spanMode: 'equal',
      spanLengthsM: [6.0, 6.0],
      leftSupport: 'pinned',
      rightSupport: 'roller',
      sectionType: 'rectangular',
      flangeWidthMode: 'manual',
      flangeWidthMm: 1000,
      flangeThicknessMm: 200,
      slabClearDistMm: 2000,
      widthMm: 1000,
      depthMm: 2600,
      coverMm: 50,
      fcu: 50,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      mainBarDia: 40,
      compBarDia: 32,
      linkDia: 16,
      asProvMode: 'manual',
      mainBarCount: 12,
      compBarCount: 6,
      includeSelfWeight: true,
      gkExtra: 25.0,
      qk: 15.0,
      tdlShape: 'symmetric',
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 3200.0,
      pointLoadQk: 1000.0,
      pointLoadPosM: 3.0,
      axialNk: 0,
      redistributionPct: 0,
      loadCases: createDefaultBeamLoadCases(false),
      activeLoadCaseId: 'envelope',
      isTransferBeam: true,
      transferColWidthMm: 900,
      transferColDepthMm: 900,
      supportColWidthMm: 1000,
      transferWebBarDia: 20,
      transferWebSpacingMm: 200,
      transferStoreyHeightBelowM: 5.5,
    },
  },
};
