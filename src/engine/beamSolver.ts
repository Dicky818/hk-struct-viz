import type {
  BeamAnalysisResult,
  BeamInputs,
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
} from '../types/structural';

const COP_CONCRETE_2013 = {
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
};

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
    pdfPage,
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
 * Evaluate TDL load intensity q(xi) at local coordinate xi in [0, L].
 */
export function tdlIntensityAt(xi: number, L: number, wPeak: number, shape: TdlShape): number {
  if (wPeak <= 0 || L <= 0) return 0;
  const u = Math.max(0, Math.min(1, xi / L));
  if (shape === 'ascending') return wPeak * u;
  if (shape === 'descending') return wPeak * (1 - u);
  // symmetric: 0 -> wPeak at L/2 -> 0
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
  // Fixed-end moments (CCW+ at left A, CCW+ at right B)
  let mFA = (wUdl * L * L) / 12;
  let mFB = -(wUdl * L * L) / 12;

  if (wTdlPeak > 0) {
    if (tdlShape === 'ascending') {
      mFA += (wTdlPeak * L * L) / 30;
      mFB -= (wTdlPeak * L * L) / 20;
    } else if (tdlShape === 'descending') {
      mFA += (wTdlPeak * L * L) / 20;
      mFB -= (wTdlPeak * L * L) / 30;
    } else {
      // symmetric triangle (0 -> peak at L/2 -> 0)
      mFA += (5 * wTdlPeak * L * L) / 96;
      mFB -= (5 * wTdlPeak * L * L) / 96;
    }
  }

  if (pointP > 0 && pointLocalA !== null) {
    const a = Math.max(0, Math.min(L, pointLocalA));
    const b = L - a;
    mFA += (pointP * a * b * b) / (L * L);
    mFB -= (pointP * a * a * b) / (L * L);
  }

  // Simply-supported left reaction R0A
  let R0A = (wUdl * L) / 2;
  if (wTdlPeak > 0) {
    if (tdlShape === 'ascending') R0A += (wTdlPeak * L) / 6;
    else if (tdlShape === 'descending') R0A += (wTdlPeak * L) / 3;
    else R0A += (wTdlPeak * L) / 4;
  }
  if (pointP > 0 && pointLocalA !== null) {
    const a = Math.max(0, Math.min(L, pointLocalA));
    R0A += (pointP * (L - a)) / L;
  }

  // Evaluate simply-supported M0(xi) and V0(xi) at local xi in [0, L]
  const evalM0V0 = (xi: number): { M0: number; V0: number } => {
    const x = Math.max(0, Math.min(L, xi));
    let V0 = R0A - wUdl * x;
    let M0 = R0A * x - 0.5 * wUdl * x * x;

    if (wTdlPeak > 0) {
      if (tdlShape === 'ascending') {
        V0 -= (wTdlPeak * x * x) / (2 * L);
        M0 -= (wTdlPeak * x * x * x) / (6 * L);
      } else if (tdlShape === 'descending') {
        V0 -= wTdlPeak * x - (wTdlPeak * x * x) / (2 * L);
        M0 -= 0.5 * wTdlPeak * x * x - (wTdlPeak * x * x * x) / (6 * L);
      } else {
        // symmetric triangle
        if (x <= L / 2) {
          V0 -= (wTdlPeak * x * x) / L;
          M0 -= (wTdlPeak * x * x * x) / (3 * L);
        } else {
          // Total load up to L/2 is wTdlPeak*L/4 centered at L/3
          const halfLoad = (wTdlPeak * L) / 4;
          const u = x - L / 2;
          // Load on [L/2, x]: integral_0^u wTdlPeak*(1 - 2s/L) ds = wTdlPeak*(u - u^2/L)
          const load2 = wTdlPeak * (u - (u * u) / L);
          // Moment of load on [L/2, x] about x:
          // integral_0^u wTdlPeak*(1 - 2s/L)*(u - s) ds = wTdlPeak*(u^2/2 - u^3/(3L))
          const mom2 = wTdlPeak * ((u * u) / 2 - (u * u * u) / (3 * L));
          V0 -= halfLoad + load2;
          M0 -= halfLoad * (x - L / 3) + mom2;
        }
      }
    }

    if (pointP > 0 && pointLocalA !== null) {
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
 * Direct Stiffness Method solver for a multi-span continuous beam (2 to 5 equal spans)
 * with all supports pinned/roller (zero vertical settlement, free rotation).
 * Returns sagging-positive end moments M_left[i], M_right[i] for each span i = 0..nSpans-1.
 */
function solveContinuousBeamDSM(
  nSpans: number,
  L: number,
  wUdl: number,
  wTdlPeak: number,
  tdlShape: TdlShape,
  pointP: number,
  pointGlobalX: number,
  redistFactor: number
) {
  const nNodes = nSpans + 1;
  const K: number[][] = Array.from({ length: nNodes }, () => Array(nNodes).fill(0));
  const F: number[] = Array(nNodes).fill(0);

  // Determine which span receives the movable point load
  const clampedP = Math.max(0, Math.min(nSpans * L, pointGlobalX));
  const targetSpanIdx = Math.min(nSpans - 1, Math.floor(clampedP / L));
  const localA = clampedP - targetSpanIdx * L;

  const spanResponses = [];
  const kElem = 1 / L; // EI cancels out for uniform EI

  for (let i = 0; i < nSpans; i++) {
    const pOnSpan = i === targetSpanIdx ? pointP : 0;
    const aOnSpan = i === targetSpanIdx ? localA : null;
    const resp = singleSpanLoadResponse(L, wUdl, wTdlPeak, tdlShape, pOnSpan, aOnSpan);
    spanResponses.push(resp);

    // Assemble rotational stiffness
    K[i][i] += 4 * kElem;
    K[i][i + 1] += 2 * kElem;
    K[i + 1][i] += 2 * kElem;
    K[i + 1][i + 1] += 4 * kElem;

    // Nodal unbalanced moments
    F[i] -= resp.mFA;
    F[i + 1] -= resp.mFB;
  }

  const theta = solveLinearSystem(K, F);

  // Recover end moments (sagging-positive convention: M_left = -mL, M_right = +mR)
  const M_left: number[] = [];
  const M_right: number[] = [];
  for (let i = 0; i < nSpans; i++) {
    const mL = spanResponses[i].mFA + 2 * kElem * (2 * theta[i] + theta[i + 1]);
    const mR = spanResponses[i].mFB + 2 * kElem * (theta[i] + 2 * theta[i + 1]);
    let mLeftSag = -mL;
    let mRightSag = mR;
    // Apply HK CoP Cl. 5.2.9.1 moment redistribution at interior supports (hogging reduction)
    if (i > 0 && mLeftSag < 0) mLeftSag *= redistFactor;
    if (i < nSpans - 1 && mRightSag < 0) mRightSag *= redistFactor;
    M_left.push(Math.abs(mLeftSag) < 1e-9 ? 0 : mLeftSag);
    M_right.push(Math.abs(mRightSag) < 1e-9 ? 0 : mRightSag);
  }

  return { spanResponses, M_left, M_right };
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

  // Point load at a (from fixed support x=0)
  if (pointP > 0 && x <= pointA + 1e-9) {
    V += pointP;
    M -= pointP * Math.max(0, pointA - x);
  }

  // TDL exact integral over [x, L]
  if (wTdlPeak > 0 && rem > 0) {
    if (tdlShape === 'ascending') {
      // q(s) = w*(s/L)
      V += (wTdlPeak / (2 * L)) * (L * L - x * x);
      M -=
        (wTdlPeak / L) *
        ((Math.pow(L, 3) - Math.pow(x, 3)) / 3 - x * (L * L - x * x) / 2);
    } else if (tdlShape === 'descending') {
      // q(s) = w*(1 - s/L)
      const vAsc = (wTdlPeak / (2 * L)) * (L * L - x * x);
      const mAsc =
        (wTdlPeak / L) *
        ((Math.pow(L, 3) - Math.pow(x, 3)) / 3 - x * (L * L - x * x) / 2);
      V += wTdlPeak * rem - vAsc;
      M -= 0.5 * wTdlPeak * rem * rem - mAsc;
    } else {
      // symmetric triangle: 0 -> w at L/2 -> 0 at L
      // Use exact 2-segment integral on [x, L/2] and [max(x,L/2), L]
      const mid = L / 2;
      if (x < mid) {
        // Segment 1: [x, mid], q(s) = 2w/L * s
        const v1 = (wTdlPeak / L) * (mid * mid - x * x);
        const m1 =
          ((2 * wTdlPeak) / L) *
          ((Math.pow(mid, 3) - Math.pow(x, 3)) / 3 - x * (mid * mid - x * x) / 2);
        V += v1;
        M -= m1;
      }
      // Segment 2: [s0, L], q(s) = 2w/L * (L - s)
      const s0 = Math.max(x, mid);
      const u = L - s0; // remaining length in right triangle
      const v2 = (wTdlPeak / L) * u * u;
      // centroid of remaining triangle [s0, L] is at s0 + u/3
      const m2 = v2 * (s0 + u / 3 - x);
      V += v2;
      M -= m2;
    }
  }

  return { M, V };
}

/**
 * Numerical double integration of curvature kappa = -M_sls / EI along a pinned span [0, L]
 * with boundary conditions delta(0) = 0 and delta(L) = 0. Returns deflection in mm (+ downward).
 */
function integratePinnedSpanDeflectionMm(
  xs: number[],
  mSls: number[],
  EI_kNm2: number
): number[] {
  const n = xs.length;
  if (n < 2) return xs.map(() => 0);
  // First integral: theta_tilde(x) = integral_0^x (-M/EI) ds
  const theta = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const dx = xs[i] - xs[i - 1];
    const k0 = mSls[i - 1] / EI_kNm2;
    const k1 = mSls[i] / EI_kNm2;
    theta[i] = theta[i - 1] + 0.5 * (k0 + k1) * dx;
  }
  // Second integral: y_tilde(x) = integral_0^x theta_tilde(s) ds
  // Note: d²y/dx² = -M/EI when y is +downward => y'' = -M/EI => y = -y_tilde + C1*x
  const yTilde = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const dx = xs[i] - xs[i - 1];
    yTilde[i] = yTilde[i - 1] + 0.5 * (theta[i - 1] + theta[i]) * dx;
  }
  const L = xs[n - 1] - xs[0];
  const yEnd = yTilde[n - 1];
  // Enforce y(0)=0, y(L)=0 with y'' = -M/EI (+downward sagging produces +downward deflection)
  return xs.map((x, i) => {
    const frac = L > 0 ? (x - xs[0]) / L : 0;
    const yM = -yTilde[i] + yEnd * frac;
    return yM * 1000;
  });
}

/**
 * Numerical double integration for cantilever fixed at x = 0 (delta(0)=0, theta(0)=0).
 * Returns deflection in mm (+ downward).
 */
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
    // y'' = -M/EI (+downward; hogging M < 0 gives y'' > 0 => downward deflection!)
    const k0 = -mSls[i - 1] / EI_kNm2;
    const k1 = -mSls[i] / EI_kNm2;
    theta[i] = theta[i - 1] + 0.5 * (k0 + k1) * dx;
    y[i] = y[i - 1] + 0.5 * (theta[i - 1] + theta[i]) * dx;
  }
  return y.map((val) => val * 1000);
}

/**
 * Pure section flexural design strictly per HK BD CoP Concrete 2013
 * Cl. 6.1.2.4(b)-(c), Figure 6.1, Equations 6.1 to 6.16 (pp. 45-47).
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
}): FlexureDesignOutput {
  const {
    M_kNm,
    b,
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
  } = params;
  const h = params.h ?? d + 65;

  // Enforce Cl. 6.1.2.4(b): No redistribution permitted for 70 < fcu <= 100
  const effectiveRedist = fcu > 70 ? 0 : Math.min(Math.max(redistributionPct, 0), 30);
  const beta_b = 1 - effectiveRedist / 100;

  const M_Nmm = Math.abs(M_kNm) * 1e6;
  const K = M_Nmm / (b * d * d * fcu);

  // Determine K' and stress block factor alpha_z per Eq. 6.8, 6.9, 6.11
  let K_prime: number;
  let alpha_z: number;

  if (fcu <= 45) {
    alpha_z = 0.45;
    K_prime =
      effectiveRedist <= 10
        ? 0.156
        : 0.402 * (beta_b - 0.4) - 0.18 * Math.pow(beta_b - 0.4, 2);
  } else if (fcu <= 70) {
    alpha_z = 0.4;
    K_prime =
      effectiveRedist <= 10
        ? 0.12
        : 0.357 * (beta_b - 0.5) - 0.143 * Math.pow(beta_b - 0.5, 2);
  } else {
    alpha_z = 0.36;
    K_prime = 0.094;
  }

  // Table 9.1 minimum tension steel for rectangular flexure
  const alpha_min = Math.max((40 * Math.pow(fcu, 2 / 3)) / fy, 1.0);
  const baseMinPct = fy <= 250 ? 0.24 : 0.13;
  const As_min_mm2 = (baseMinPct / 100) * alpha_min * b * h;

  let z_mm: number;
  let x_mm: number;
  let As_req_mm2: number;
  let As_prime_req_mm2: number;
  let mode: 'singly_reinforced' | 'doubly_reinforced';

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
    As_prime_req_mm2 = ((K - K_prime) * fcu * b * d * d) / (0.87 * fy * (d - d_prime));
    As_req_mm2 = (K_prime * fcu * b * d * d) / (0.87 * fy * z_mm) + As_prime_req_mm2;
  }

  // Compression bar yielding check (Cl. 6.1.2.4(c))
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

  // Provided ultimate moment capacity Mu based on As_prov & As'_prov
  const Mu_conc_limit = (K_prime * fcu * b * d * d) / 1e6;
  const Mu_comp_steel = (0.87 * fy * As_prime_prov_mm2 * (d - d_prime)) / 1e6;
  const Mu_tension_prov = (0.87 * fy * As_prov_mm2 * z_mm) / 1e6;
  const Mu_cap_kNm = Math.min(Mu_tension_prov, Mu_conc_limit + Mu_comp_steel);

  return {
    M_kNm: Math.abs(M_kNm),
    K,
    K_prime,
    beta_b,
    z_mm,
    x_mm,
    x_over_d: x_mm / d,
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
}): ShearDesignOutput {
  const {
    V_kN,
    bv,
    d,
    As_prov,
    fcu,
    fyv = 500,
    linkPrefix = fyv <= 250 ? 'R' : 'T',
    linkDia = 10,
  } = params;
  const V_max_kN = params.V_max_kN ?? V_kN;

  const v_MPa = (Math.abs(V_kN) * 1e3) / (bv * d);
  const v_max_MPa = Math.min(0.8 * Math.sqrt(fcu), 7.0);

  const rho = Math.min(Math.max((100 * As_prov) / (bv * d), 0.15), 3.0);
  const sizeFactor = Math.max(Math.pow(400 / d, 0.25), 1.0);
  const fcuForVc = Math.min(fcu, 40);
  const vc_MPa =
    (0.79 / 1.25) *
    Math.pow(rho, 1 / 3) *
    sizeFactor *
    Math.pow(fcuForVc / 25, 1 / 3);

  // HK CoP 2013 Table 6.2 Note 2: vr = 0.4*(min(fcu,80)/40)^(2/3) for fcu > 40
  const vr_MPa =
    fcu <= 40 ? 0.4 : 0.4 * Math.pow(Math.min(fcu, 80) / 40, 2 / 3);

  let status: ShearDesignOutput['status'];
  let Asv_over_sv: number | null;

  if (v_MPa > v_max_MPa) {
    status = 'FAIL_WEB_CRUSHING';
    Asv_over_sv = null;
  } else if (v_MPa <= 0.5 * vc_MPa) {
    status = 'NOMINAL_OR_NONE';
    Asv_over_sv = 0;
  } else if (v_MPa < vc_MPa + vr_MPa) {
    status = 'MIN_LINKS';
    Asv_over_sv = (vr_MPa * bv) / (0.87 * fyv);
  } else {
    status = 'DESIGN_LINKS';
    Asv_over_sv = (bv * (v_MPa - vc_MPa)) / (0.87 * fyv);
  }

  // Two-legged closed stirrup area Asv = 2 * pi/4 * dia^2
  const Asv_2legs = 2 * barAreaMm2(linkDia);
  const minLinkRatio = (vr_MPa * bv) / (0.87 * fyv);
  const governingRatio =
    Asv_over_sv && Asv_over_sv > 0 ? Asv_over_sv : minLinkRatio;
  const maxSpacingCode = Math.min(0.75 * d, 300);
  const rawSpacing = governingRatio > 0 ? Asv_2legs / governingRatio : maxSpacingCode;
  const sv_mm = Math.max(75, Math.floor(Math.min(rawSpacing, maxSpacingCode) / 25) * 25);

  const linkLabel =
    status === 'FAIL_WEB_CRUSHING'
      ? 'FAIL (v > vmax)'
      : `${linkPrefix}${linkDia}-${sv_mm} (2L)`;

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
  };
}

/**
 * Full beam structural analysis (1-span SS/Cantilever or 2-5 span Continuous via Direct Stiffness Method)
 * under UDL + TDL + Movable Point Load + Axial, plus HK BD CoP 2013 traceable design.
 */
export function analyzeBeam(inputs: BeamInputs): BeamAnalysisResult {
  const {
    supportType,
    spanCount: requestedSpans,
    spanM,
    widthMm: b,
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
  } = inputs;

  const fy = gradeToFy(mainSteelGrade);
  const fyv = gradeToFy(linkSteelGrade);
  const mainPrefix = gradeToPrefix(mainSteelGrade);
  const linkPrefix = gradeToPrefix(linkSteelGrade);

  const spanCount = supportType === 'continuous' ? Math.max(2, Math.min(5, requestedSpans)) : 1;
  const totalLengthM = spanM * spanCount;
  const pointLoadPosClampedM = Math.max(0, Math.min(totalLengthM, pointLoadPosM));

  // Section geometry
  const d_mm = Math.max(h - coverMm - linkDia - mainBarDia / 2, 100);
  const d_prime_mm = coverMm + linkDia + compBarDia / 2;
  const Ec_kNmm2 = concreteElasticModulus(fcu);
  const Ig_mm4 = (b * Math.pow(h, 3)) / 12;
  const EI_kNm2 = Ec_kNmm2 * 1e6 * (0.5 * Ig_mm4 * 1e-12); // kN·m² (0.5 Ig cracked-average SLS)

  // Loads per CoP DIL 2011 Appendix A (24 kN/m3) & CoP Concrete 2013 Table 2.1
  const selfWeight_kNm = includeSelfWeight ? 24.0 * (b / 1000) * (h / 1000) : 0;
  const gkTotal = selfWeight_kNm + gkExtra;
  const wd_kNm = 1.4 * gkTotal + 1.6 * qk;
  const wSls_kNm = gkTotal + qk;

  const tdlPeakWd_kNm = 1.4 * tdlGkPeak + 1.6 * tdlQkPeak;
  const tdlPeakSls_kNm = tdlGkPeak + tdlQkPeak;

  const Pd_kN = 1.4 * pointLoadGk + 1.6 * pointLoadQk;
  const PSls_kN = pointLoadGk + pointLoadQk;
  const Nd_kN = 1.4 * axialNk;

  const appliedRedistPct =
    supportType === 'continuous' && fcu <= 70
      ? Math.min(Math.max(redistributionPct, 0), 30)
      : 0;
  const redistFactor = 1 - appliedRedistPct / 100;

  const stations: StationResult[] = [];
  const reactions_kN: number[] = [];
  const supportPositionsM: number[] = [];
  const stepsPerSpan = 60;

  if (supportType === 'simply-supported') {
    const L = spanM;
    supportPositionsM.push(0, L);
    const ulsResp = singleSpanLoadResponse(L, wd_kNm, tdlPeakWd_kNm, tdlShape, Pd_kN, pointLoadPosClampedM);
    const slsResp = singleSpanLoadResponse(L, wSls_kNm, tdlPeakSls_kNm, tdlShape, PSls_kN, pointLoadPosClampedM);

    const xs: number[] = [];
    const mUlsArr: number[] = [];
    const vUlsArr: number[] = [];
    const mSlsArr: number[] = [];

    for (let i = 0; i <= stepsPerSpan; i++) {
      const x = (L * i) / stepsPerSpan;
      const u = ulsResp.evalM0V0(x);
      const s = slsResp.evalM0V0(x);
      xs.push(x);
      mUlsArr.push(u.M0);
      vUlsArr.push(u.V0);
      mSlsArr.push(s.M0);
    }

    const deltas = integratePinnedSpanDeflectionMm(xs, mSlsArr, EI_kNm2);
    // Exact reactions from V(0+) and -V(L-)
    const vStart = ulsResp.evalM0V0(0).V0;
    // Account if point load sits exactly at x = 0 or x = L
    const rLeft = pointLoadPosClampedM === 0 ? vStart + Pd_kN : vStart;
    const totalApplied = wd_kNm * L + 0.5 * tdlPeakWd_kNm * L + Pd_kN;
    const rRight = totalApplied - rLeft;
    reactions_kN.push(rLeft, rRight);

    for (let i = 0; i <= stepsPerSpan; i++) {
      stations.push({
        x: xs[i],
        M: mUlsArr[i],
        V: vUlsArr[i],
        N: Nd_kN,
        deltaMm: deltas[i],
        utilFlexure: 0,
        utilShear: 0,
      });
    }
  } else if (supportType === 'cantilever') {
    const L = spanM;
    supportPositionsM.push(0);
    const xs: number[] = [];
    const mUlsArr: number[] = [];
    const vUlsArr: number[] = [];
    const mSlsArr: number[] = [];

    for (let i = 0; i <= stepsPerSpan; i++) {
      const x = (L * i) / stepsPerSpan;
      const u = evalCantileverMV(x, L, wd_kNm, tdlPeakWd_kNm, tdlShape, Pd_kN, pointLoadPosClampedM);
      const s = evalCantileverMV(x, L, wSls_kNm, tdlPeakSls_kNm, tdlShape, PSls_kN, pointLoadPosClampedM);
      xs.push(x);
      mUlsArr.push(u.M);
      vUlsArr.push(u.V);
      mSlsArr.push(s.M);
    }

    const deltas = integrateCantileverDeflectionMm(xs, mSlsArr, EI_kNm2);
    const totalApplied = wd_kNm * L + 0.5 * tdlPeakWd_kNm * L + Pd_kN;
    reactions_kN.push(totalApplied);

    for (let i = 0; i <= stepsPerSpan; i++) {
      stations.push({
        x: xs[i],
        M: mUlsArr[i],
        V: vUlsArr[i],
        N: Nd_kN,
        deltaMm: deltas[i],
        utilFlexure: 0,
        utilShear: 0,
      });
    }
  } else {
    // 2 to 5 span continuous beam via exact Direct Stiffness Method
    const L = spanM;
    for (let k = 0; k <= spanCount; k++) supportPositionsM.push(k * L);

    const ulsDsm = solveContinuousBeamDSM(
      spanCount,
      L,
      wd_kNm,
      tdlPeakWd_kNm,
      tdlShape,
      Pd_kN,
      pointLoadPosClampedM,
      redistFactor
    );
    const slsDsm = solveContinuousBeamDSM(
      spanCount,
      L,
      wSls_kNm,
      tdlPeakSls_kNm,
      tdlShape,
      PSls_kN,
      pointLoadPosClampedM,
      1.0
    );

    const vJustRight: number[] = new Array(spanCount + 1).fill(0);
    const vJustLeft: number[] = new Array(spanCount + 1).fill(0);

    for (let sp = 0; sp < spanCount; sp++) {
      const mL = ulsDsm.M_left[sp];
      const mR = ulsDsm.M_right[sp];
      const mLSls = slsDsm.M_left[sp];
      const mRSls = slsDsm.M_right[sp];

      const xsLocal: number[] = [];
      const mUlsSpan: number[] = [];
      const vUlsSpan: number[] = [];
      const mSlsSpan: number[] = [];

      for (let i = 0; i <= stepsPerSpan; i++) {
        const xi = (L * i) / stepsPerSpan;
        const u0 = ulsDsm.spanResponses[sp].evalM0V0(xi);
        const s0 = slsDsm.spanResponses[sp].evalM0V0(xi);
        const M = u0.M0 + mL * (1 - xi / L) + mR * (xi / L);
        const V = u0.V0 + (mR - mL) / L;
        const Ms = s0.M0 + mLSls * (1 - xi / L) + mRSls * (xi / L);
        xsLocal.push(xi);
        mUlsSpan.push(M);
        vUlsSpan.push(V);
        mSlsSpan.push(Ms);
      }

      // Compute exact end shears slightly inside span to capture support reactions cleanly
      const eps = 1e-6;
      const vStart = ulsDsm.spanResponses[sp].evalM0V0(eps).V0 + (mR - mL) / L;
      const vEnd = ulsDsm.spanResponses[sp].evalM0V0(L - eps).V0 + (mR - mL) / L;
      vJustRight[sp] = vStart;
      vJustLeft[sp + 1] = vEnd;

      const deltas = integratePinnedSpanDeflectionMm(xsLocal, mSlsSpan, EI_kNm2);
      const startIdx = sp === 0 ? 0 : 1; // avoid duplicate node x except shear jump visual
      for (let i = startIdx; i <= stepsPerSpan; i++) {
        stations.push({
          x: sp * L + xsLocal[i],
          M: mUlsSpan[i],
          V: vUlsSpan[i],
          N: Nd_kN,
          deltaMm: deltas[i],
          utilFlexure: 0,
          utilShear: 0,
        });
      }
    }

    // Reactions at every support node k = 0..spanCount
    for (let k = 0; k <= spanCount; k++) {
      let rk = vJustRight[k] - vJustLeft[k];
      // If point load lands directly on support node k, add Pd directly to that support reaction
      if (Pd_kN > 0 && Math.abs(pointLoadPosClampedM - k * L) < 1e-5) {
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

  const governingMoment_kNm = Math.max(maxSagging_kNm, Math.abs(maxHogging_kNm));

  // Flexural Design per HK CoP 2013
  const flexure = designBeamFlexureHK2013({
    M_kNm: governingMoment_kNm,
    b,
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
  });

  // Critical shear at distance d from governing support face (or max shear outside d)
  const d_m = d_mm / 1000;
  const nearSupportMask = (x: number) =>
    supportPositionsM.every((sx) => Math.abs(x - sx) >= d_m - 1e-4);
  const critStationShears = stations.filter((s) => nearSupportMask(s.x)).map((s) => Math.abs(s.V));
  const V_crit_kN =
    critStationShears.length > 0
      ? Math.max(...critStationShears)
      : Math.max(0, maxShear_kN - wd_kNm * d_m);

  const shear = designBeamShearHK2013({
    V_kN: V_crit_kN,
    V_max_kN: maxShear_kN,
    bv: b,
    d: d_mm,
    As_prov: flexure.As_prov_mm2,
    fcu,
    fyv,
    linkPrefix,
    linkDia,
  });

  // Populate utilization ratios on every station for 3D heatmap
  for (const s of stations) {
    s.utilFlexure = flexure.Mu_cap_kNm > 0 ? Math.abs(s.M) / flexure.Mu_cap_kNm : 0;
    const localV = (Math.abs(s.V) * 1e3) / (b * d_mm);
    s.utilShear = shear.v_max_MPa > 0 ? localV / shear.v_max_MPa : 0;
  }

  // Axial thrust check per Cl. 6.1.2.4(a)
  const axialIgnoreLimit_kN = (0.1 * fcu * b * h) / 1e3;
  const axialIgnoredOk = Math.abs(Nd_kN) <= axialIgnoreLimit_kN;

  // SLS Deflection check per Cl. 7.3.4, Tables 7.3, 7.4, 7.5
  const basicRatio =
    supportType === 'cantilever'
      ? 7
      : supportType === 'simply-supported'
      ? 20
      : spanCount === 2
      ? 23
      : 26; // End span 23 / interior continuous span 26 (Table 7.3)
  const longSpanFactor =
    supportType !== 'cantilever' && spanM > 10 ? 10 / spanM : 1.0;

  const M_defl_kNm =
    supportType === 'cantilever' ? Math.abs(maxHogging_kNm) : Math.max(maxSagging_kNm, 1);
  const fs_MPa =
    (2 / 3) *
    fy *
    (Math.max(flexure.As_req_mm2, 1) / flexure.As_prov_mm2) *
    (1 / flexure.beta_b);
  const M_over_bd2 = (M_defl_kNm * 1e6) / (b * d_mm * d_mm);
  const tensionMF = Math.min(
    Math.max(0.55 + (477 - fs_MPa) / (120 * (0.9 + M_over_bd2)), 0.55),
    2.0
  );
  const rhoCompPct = (100 * flexure.As_prime_prov_mm2) / (b * d_mm);
  const compMF = Math.min(1 + rhoCompPct / (3 + rhoCompPct), 1.5);

  const allowableRatio = basicRatio * longSpanFactor * tensionMF * compMF;
  const actualRatio = (spanM * 1000) / d_mm;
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

  if (!flexure.asProvOk) {
    warnings.push(
      `實配受拉鋼筋 As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm² (${flexure.mainBarLabel}) 低於需求 max(As,req, As,min) = ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(2)} mm²，請增加主筋支數或直徑。`
    );
    warningsEn.push(
      `Provided tension steel As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm² (${flexure.mainBarLabel}) is below required max(As,req, As,min) = ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(2)} mm². Increase bar count or diameter.`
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
      `設計軸力 |Nd| = ${Math.abs(Nd_kN).toFixed(2)} kN 超過 0.1·fcu·Ac = ${axialIgnoreLimit_kN.toFixed(2)} kN（Cl. 6.1.2.4(a)），不可按純受彎梁忽略軸力影響。`
    );
    warningsEn.push(
      `Design axial force |Nd| = ${Math.abs(Nd_kN).toFixed(2)} kN exceeds 0.1·fcu·Ac = ${axialIgnoreLimit_kN.toFixed(2)} kN (Cl. 6.1.2.4(a)); axial effect cannot be ignored.`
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
      `設計剪應力 v = ${shear.v_MPa.toFixed(2)} MPa 超出香港屋宇署上限 min(0.8√fcu, 7.0) = ${shear.v_max_MPa.toFixed(2)} MPa（Cl. 6.1.2.5(a) Eq. 6.19）。`
    );
    warningsEn.push(
      `Design shear stress v = ${shear.v_MPa.toFixed(2)} MPa exceeds HK BD ceiling min(0.8√fcu, 7.0) = ${shear.v_max_MPa.toFixed(2)} MPa (Cl. 6.1.2.5(a) Eq. 6.19).`
    );
  }
  if (!deflection.pass) {
    warnings.push(
      `實際跨高比 L/d = ${deflection.actualRatio.toFixed(2)} 超出容許值 ${deflection.allowableRatio.toFixed(2)}（Cl. 7.3.4 Table 7.3–7.5），請增加梁深 h 或增加 As,prov。`
    );
    warningsEn.push(
      `Actual span/depth L/d = ${deflection.actualRatio.toFixed(2)} exceeds allowable ${deflection.allowableRatio.toFixed(2)} (Cl. 7.3.4 Tables 7.3–7.5). Increase h or As,prov.`
    );
  }
  if ((spanM * 1000) / h < 3.0) {
    warnings.push(
      `跨深比 L/h = ${((spanM * 1000) / h).toFixed(2)} < 3.0（深梁區間）：建議按 2024 年 4 月修訂新增之 Cl. 6.9 拉壓桿模型覆核。`
    );
    warningsEn.push(
      `Span/depth L/h = ${((spanM * 1000) / h).toFixed(2)} < 3.0 (Deep Beam zone): Verify with Strut-and-Tie Model (Cl. 6.9, Apr 2024 Amend.).`
    );
  }

  const overallStatus: BeamAnalysisResult['overallStatus'] =
    !flexure.asProvOk ||
    !flexure.asPrimeProvOk ||
    shear.status === 'FAIL_WEB_CRUSHING' ||
    !deflection.pass ||
    !axialIgnoredOk
      ? 'FAIL'
      : warnings.length > 0
      ? 'WARN'
      : 'PASS';

  // Build complete CoP-traceable calculation steps (bilingual)
  const steps: TraceableStep[] = [
    {
      stepId: 'beam.load.uls',
      category: 'LOAD',
      title: '極限狀態荷載組合 (UDL + TDL + 集中荷載)',
      titleEn: 'ULS Load Combination (UDL + TDL + Point Load)',
      symbol: 'w_d / w_TDL / P_d',
      value: `${wd_kNm.toFixed(2)} / ${tdlPeakWd_kNm.toFixed(2)} / ${Pd_kN.toFixed(2)}`,
      unit: 'kN/m, kN',
      formulaLatex:
        'w_d = 1.4(G_{k,\\text{self}}+G_k)+1.6Q_k, \\quad w_{\\text{TDL}} = 1.4G_{k,t}+1.6Q_{k,t}, \\quad P_d = 1.4P_{k,G}+1.6P_{k,Q}',
      substitutionLatex: `w_d = ${wd_kNm.toFixed(2)}\\text{ kN/m},\\; w_{\\text{TDL,peak}} = ${tdlPeakWd_kNm.toFixed(2)}\\text{ kN/m }(${tdlShape}),\\; P_d = ${Pd_kN.toFixed(2)}\\text{ kN @ }x=${pointLoadPosClampedM.toFixed(2)}\\text{ m}`,
      status: 'INFO',
      note: `支承系統：${supportType === 'continuous' ? `${spanCount} 跨連續梁（Direct Stiffness Method，總長 ${totalLengthM.toFixed(2)} m）` : supportType === 'cantilever' ? '懸臂梁' : '簡支梁'}；自重 = ${selfWeight_kNm.toFixed(2)} kN/m（CoP DIL 2011 Appendix A）。`,
      noteEn: `System: ${supportType === 'continuous' ? `${spanCount}-Span Continuous (Direct Stiffness Method, total ${totalLengthM.toFixed(2)} m)` : supportType}; Self-weight = ${selfWeight_kNm.toFixed(2)} kN/m (CoP DIL 2011 Appendix A).`,
      copSource: makeRef(
        'Section 2: Basis of Design',
        'Clause 2.3.2.1',
        11,
        undefined,
        'Table 2.1 (Load Combination 1: γf = 1.4 Dead, 1.6 Imposed)',
        '不利恆載 γf = 1.4，不利活載 γf = 1.6；混凝土容重 24 kN/m³ 依 CoP DIL 2011 Appendix A；雙向板三角形荷載傳遞見 Cl. 6.1.3.2。'
      ),
    },
    {
      stepId: 'beam.axial.threshold',
      category: 'AXIAL',
      title: '梁軸向力忽略門檻檢核 (Axial Thrust Limit)',
      titleEn: 'Beam Axial Thrust Limit Check',
      symbol: '|N_d|',
      value: `${Math.abs(Nd_kN).toFixed(2)} / ${axialIgnoreLimit_kN.toFixed(2)}`,
      unit: 'kN',
      formulaLatex: '|N_d| \\le 0.1 f_{cu} A_c',
      substitutionLatex: `${Math.abs(Nd_kN).toFixed(2)} \\le 0.1 \\times ${fcu} \\times ${b} \\times ${h} \\times 10^{-3} = ${axialIgnoreLimit_kN.toFixed(2)}\\text{ kN}`,
      status: axialIgnoredOk ? 'PASS' : 'FAIL',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(a)',
        45,
        undefined,
        'Beam section analysis assumptions',
        '當設計極限軸力不超過 0.1·fcu·Ac 時，梁截面抗彎分析可忽略軸力效應。'
      ),
    },
    {
      stepId: 'beam.flexure.k_factor',
      category: 'FLEXURE',
      title: '受彎無因次係數與受壓區限值 (K vs K′)',
      titleEn: 'Flexural Moment Factor K vs K′',
      symbol: 'K / K′',
      value: `${flexure.K.toFixed(4)} / ${flexure.K_prime.toFixed(3)}`,
      unit: '-',
      formulaLatex: "K = \\frac{M}{b d^2 f_{cu}}, \\quad K \\le K' \\Rightarrow \\text{Singly}",
      substitutionLatex: `K = \\frac{${flexure.M_kNm.toFixed(2)}\\times 10^6}{${b}\\times ${d_mm.toFixed(2)}^2 \\times ${fcu}} = ${flexure.K.toFixed(4)} ${flexure.K <= flexure.K_prime ? '\\le' : '>'} K' = ${flexure.K_prime.toFixed(3)}`,
      status: flexure.mode === 'singly_reinforced' ? 'PASS' : 'WARN',
      note:
        flexure.mode === 'singly_reinforced'
          ? 'K ≤ K′，屬單筋矩形截面（不需配置受壓鋼筋）'
          : 'K > K′，屬雙筋矩形截面（須按 Eq. 6.15–6.16 配置受壓鋼筋 As′）',
      noteEn:
        flexure.mode === 'singly_reinforced'
          ? 'K ≤ K′: Singly reinforced rectangular section.'
          : 'K > K′: Doubly reinforced section; compression steel As′ required per Eq. 6.15–6.16.',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(b)-(c)',
        46,
        appliedRedistPct > 10 ? 'Equation 6.7 & Equation 6.9' : 'Equation 6.7 & Equation 6.8',
        'Figure 6.1 (Simplified stress block)',
        '香港強度分檔：fcu ≤ 45 取 K′=0.156；45 < fcu ≤ 70 取 0.120；70 < fcu ≤ 100 取 0.094 且禁用彎矩重分佈。'
      ),
    },
    {
      stepId: 'beam.flexure.lever_arm',
      category: 'FLEXURE',
      title: '內力臂與中性軸深度 (Lever Arm z & Neutral Axis x)',
      titleEn: 'Lever Arm z & Neutral Axis Depth x',
      symbol: 'z / x',
      value: `${flexure.z_mm.toFixed(2)} / ${flexure.x_mm.toFixed(2)}`,
      unit: 'mm',
      formulaLatex: `z = d\\left(0.5 + \\sqrt{0.25 - \\frac{${flexure.mode === 'singly_reinforced' ? 'K' : "K'" }}{0.9}}\\right) \\le 0.95d, \\quad x = \\frac{d-z}{${fcu <= 45 ? '0.45' : fcu <= 70 ? '0.40' : '0.36'}}`,
      substitutionLatex: `z = ${flexure.z_mm.toFixed(2)}\\text{ mm } (${(flexure.z_mm / d_mm).toFixed(2)}d), \\quad x = ${flexure.x_mm.toFixed(2)}\\text{ mm } (${flexure.x_over_d.toFixed(2)}d)`,
      status: 'PASS',
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.4(c)',
        46,
        flexure.mode === 'singly_reinforced'
          ? 'Equation 6.10 & Equation 6.11'
          : 'Equation 6.13 & Equation 6.14',
        'Figure 6.1',
        '純受彎截面內力臂上限為 0.95d（Cl. 6.1.2.4(a)(v)）；中性軸換算係數隨混凝土等級分段（0.45 / 0.40 / 0.36）。'
      ),
    },
    {
      stepId: 'beam.flexure.steel',
      category: 'FLEXURE',
      title: '縱向配筋需求與實配校核 (As,req vs As,prov)',
      titleEn: 'Tension & Compression Steel (As,req vs As,prov)',
      symbol: 'As,prov',
      value: `${flexure.mainBarLabel} = ${flexure.As_prov_mm2.toFixed(2)} / req ${Math.max(flexure.As_req_mm2, flexure.As_min_mm2).toFixed(2)}`,
      unit: 'mm²',
      formulaLatex:
        flexure.mode === 'singly_reinforced'
          ? 'A_{s,\\text{req}} = \\frac{M}{0.87 f_y z}, \\quad A_{s,\\text{prov}} \\ge \\max(A_{s,\\text{req}}, A_{s,\\min})'
          : "A_s' = \\frac{(K-K')f_{cu}bd^2}{0.87 f_y (d-d')}, \\quad A_{s,\\text{req}} = \\frac{K'f_{cu}bd^2}{0.87 f_y z} + A_s'",
      substitutionLatex: `A_{s,\\text{req}} = ${flexure.As_req_mm2.toFixed(2)}\\text{ mm}^2,\\; A_{s,\\min} = ${flexure.As_min_mm2.toFixed(2)}\\text{ mm}^2,\\; A_{s,\\text{prov}} (${flexure.mainBarLabel}) = ${flexure.As_prov_mm2.toFixed(2)}\\text{ mm}^2\\; (${(flexure.asProvRatio * 100).toFixed(1)}\\%)`,
      status:
        !flexure.asProvOk || !flexure.asPrimeProvOk
          ? 'FAIL'
          : flexure.compSteelYieldOk
          ? 'PASS'
          : 'WARN',
      note: `主筋級別 Grade ${mainSteelGrade} (fy = ${fy} MPa, Table 3.3)；實配抗彎承載力 Mu = ${flexure.Mu_cap_kNm.toFixed(2)} kNm；受壓／架立筋 ${flexure.compBarLabel} = ${flexure.As_prime_prov_mm2.toFixed(2)} mm²。`,
      noteEn: `Main Grade ${mainSteelGrade} (fy = ${fy} MPa, Table 3.3); Provided capacity Mu = ${flexure.Mu_cap_kNm.toFixed(2)} kNm; Comp./top ${flexure.compBarLabel} = ${flexure.As_prime_prov_mm2.toFixed(2)} mm².`,
      copSource: makeRef(
        'Section 3, Section 6 & Section 9',
        'Cl. 3.2.3, Cl. 6.1.2.4(c) & Cl. 9.2.1.1',
        46,
        flexure.mode === 'singly_reinforced'
          ? 'Equation 6.12'
          : 'Equation 6.15 & Equation 6.16',
        'Table 3.3 (p. 20) & Table 9.1 (p. 136)',
        '鋼筋規格依 CS2:2012 (φ = 6–50 mm) 及 Table 3.3 (Grade 250 / 500B / 500C)；γm = 1.15（Table 2.3）。'
      ),
    },
    {
      stepId: 'beam.shear.stress',
      category: 'SHEAR',
      title: '臨界截面設計剪應力與香港上限檢核 (v vs vmax)',
      titleEn: 'Critical Section Shear Stress vs HK Ceiling (v vs vmax)',
      symbol: 'v',
      value: `${shear.v_MPa.toFixed(3)} / ${shear.v_max_MPa.toFixed(2)}`,
      unit: 'N/mm²',
      formulaLatex: 'v = \\frac{V_d}{b_v d} \\le \\min\\left(0.8\\sqrt{f_{cu}},\\, 7.0\\text{ N/mm}^2\\right)',
      substitutionLatex: `v = \\frac{${shear.V_crit_kN.toFixed(2)}\\times 10^3}{${b}\\times ${d_mm.toFixed(2)}} = ${shear.v_MPa.toFixed(3)}\\text{ N/mm}^2 ${shear.v_MPa <= shear.v_max_MPa ? '\\le' : '>'} ${shear.v_max_MPa.toFixed(2)}\\text{ N/mm}^2`,
      status: shear.status === 'FAIL_WEB_CRUSHING' ? 'FAIL' : 'PASS',
      note: `控制截面取支座面起算距離 d = ${d_mm.toFixed(2)} mm 處（Vmax = ${shear.V_max_kN.toFixed(2)} kN → Vd = ${shear.V_crit_kN.toFixed(2)} kN）`,
      noteEn: `Critical section at distance d = ${d_mm.toFixed(2)} mm from support face (Vmax = ${shear.V_max_kN.toFixed(2)} kN → Vd = ${shear.V_crit_kN.toFixed(2)} kN).`,
      copSource: makeRef(
        'Section 6: Ultimate Limit States',
        'Clause 6.1.2.5(a)',
        48,
        'Equation 6.19',
        'Table 6.2',
        '香港混凝土守則 2013 上限為 7.0 N/mm²（區別於舊版 BS 8110 之 5.0 N/mm²），已含 γm = 1.25。'
      ),
    },
    {
      stepId: 'beam.shear.links',
      category: 'SHEAR',
      title: '混凝土抗剪強度與箍筋配置 (vc, vr & fyv)',
      titleEn: 'Concrete Shear vc, vr & Shear Links (fyv)',
      symbol: 'Links',
      value: shear.linkLabel,
      unit: `Grade ${linkSteelGrade}`,
      formulaLatex:
        shear.status === 'DESIGN_LINKS'
          ? '\\frac{A_{sv}}{s_v} \\ge \\frac{b_v (v - v_c)}{0.87 f_{yv}}, \\quad s_v \\le 0.75d'
          : '\\frac{A_{sv}}{s_v} \\ge \\frac{v_r b_v}{0.87 f_{yv}}, \\quad v_r = 0.4\\left(\\frac{\\min(f_{cu},80)}{40}\\right)^{2/3}',
      substitutionLatex: `f_{yv} = ${fyv}\\text{ MPa (Grade ${linkSteelGrade})},\\; v_c = ${shear.vc_MPa.toFixed(3)},\\; v_r = ${shear.vr_MPa.toFixed(3)}\\text{ MPa} \\Rightarrow \\frac{A_{sv}}{s_v} = ${(shear.Asv_over_sv ?? 0).toFixed(3)} \\Rightarrow ${shear.linkLabel}`,
      status: shear.status === 'FAIL_WEB_CRUSHING' ? 'FAIL' : 'PASS',
      note: `狀態：${shear.status}；採用實配 As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm² 計算 vc；延性箍筋亦須兼顧 2023 年 6 月修訂 Cl. 9.9.1.3(b) Figure 9.6a。`,
      noteEn: `Status: ${shear.status}; vc evaluated with As,prov = ${flexure.As_prov_mm2.toFixed(2)} mm²; observe Cl. 9.9.1.3(b) Fig. 9.6a (Jun 2023 Amend.) for ductility.`,
      copSource: makeRef(
        'Section 3 & Section 6',
        'Cl. 3.2.3 & Cl. 6.1.2.5(b)-(d)',
        48,
        undefined,
        'Table 3.3, Table 6.2 & Table 6.3 (pp. 20, 48-49)',
        '箍筋鋼材級別依 Table 3.3 (Grade 250 / 500B / 500C)；Table 6.3 計算 vc 時 fcu 上限為 40 N/mm²；Table 6.2 Note 2 計算 vr 時 fcu > 40 須放大（上限 80）。'
      ),
    },
    {
      stepId: 'beam.sls.deflection',
      category: 'SLS',
      title: '正常使用極限狀態跨高比檢核 (Span/Depth Ratio)',
      titleEn: 'SLS Deflection Span/Effective Depth Check',
      symbol: 'L / d',
      value: `${deflection.actualRatio.toFixed(2)} / ${deflection.allowableRatio.toFixed(2)}`,
      unit: '-',
      formulaLatex:
        '\\left(\\frac{L}{d}\\right)_{\\text{act}} \\le \\left(\\frac{L}{d}\\right)_{\\text{basic}} \\times MF_t \\times MF_c \\times MF_{>10\\text{m}}',
      substitutionLatex: `${deflection.actualRatio.toFixed(2)} ${deflection.pass ? '\\le' : '>'} ${deflection.basicRatio} \\times ${deflection.tensionMF.toFixed(2)} \\times ${deflection.compMF.toFixed(2)} \\times ${deflection.longSpanFactor.toFixed(2)} = ${deflection.allowableRatio.toFixed(2)}`,
      status: deflection.pass ? 'PASS' : 'FAIL',
      note: `受拉鋼筋使用應力 fs = ${deflection.fs_MPa.toFixed(2)} N/mm²（按 As,req/As,prov 折減）；估算最大彈性撓度 δ ≈ ${maxDeflection_mm.toFixed(2)} mm (L/${Math.round((spanM * 1000) / Math.max(maxDeflection_mm, 0.01))})`,
      noteEn: `Service steel stress fs = ${deflection.fs_MPa.toFixed(2)} N/mm² (scaled by As,req/As,prov); Estimated elastic max deflection δ ≈ ${maxDeflection_mm.toFixed(2)} mm (L/${Math.round((spanM * 1000) / Math.max(maxDeflection_mm, 0.01))}).`,
      copSource: makeRef(
        'Section 7: Serviceability Limit States',
        'Clause 7.3.4.2 - 7.3.4.5',
        107,
        undefined,
        'Table 7.3, Table 7.4 & Table 7.5 (pp. 107-108)',
        '跨度超過 10 m 須乘以 10/span（Cl. 7.3.4.3）；受拉修正 MFt 上限 2.0，受壓修正 MFc 上限 1.5。增加實配 As,prov 可降低 fs 並提升容許跨高比。'
      ),
    },
  ];

  return {
    spanCount,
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
    Pd_kN,
    Nd_kN,
    reactions_kN,
    maxSagging_kNm,
    maxHogging_kNm,
    maxShear_kN,
    maxDeflection_mm,
    governingMoment_kNm,
    axialIgnoreLimit_kN,
    axialIgnoredOk,
    stations,
    flexure,
    shear,
    deflection,
    overallStatus,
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
      gkExtra: 14,
      qk: 10,
      tdlShape: 'symmetric',
      tdlGkPeak: 8,
      tdlQkPeak: 6,
      pointLoadGk: 0,
      pointLoadQk: 0,
      pointLoadPosM: 3.0,
      axialNk: 0,
      redistributionPct: 0,
    },
  },
  officeContinuous: {
    inputs: {
      supportType: 'continuous',
      spanCount: 3,
      spanM: 7.5,
      widthMm: 400,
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
      gkExtra: 22,
      qk: 18,
      tdlShape: 'symmetric',
      tdlGkPeak: 6,
      tdlQkPeak: 5,
      pointLoadGk: 35,
      pointLoadQk: 25,
      pointLoadPosM: 11.25,
      axialNk: 80,
      redistributionPct: 15,
    },
  },
  cantileverBalcony: {
    inputs: {
      supportType: 'cantilever',
      spanCount: 2,
      spanM: 2.8,
      widthMm: 300,
      depthMm: 550,
      coverMm: 35,
      fcu: 40,
      mainSteelGrade: '500B',
      linkSteelGrade: '250',
      mainBarDia: 25,
      compBarDia: 16,
      linkDia: 10,
      asProvMode: 'auto',
      mainBarCount: 4,
      compBarCount: 2,
      includeSelfWeight: true,
      gkExtra: 16,
      qk: 15,
      tdlShape: 'descending',
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 18,
      pointLoadQk: 10,
      pointLoadPosM: 2.8,
      axialNk: 0,
      redistributionPct: 0,
    },
  },
  transferC80: {
    inputs: {
      supportType: 'simply-supported',
      spanCount: 2,
      spanM: 8.5,
      widthMm: 500,
      depthMm: 950,
      coverMm: 40,
      fcu: 80,
      mainSteelGrade: '500C',
      linkSteelGrade: '500C',
      mainBarDia: 32,
      compBarDia: 25,
      linkDia: 12,
      asProvMode: 'auto',
      mainBarCount: 6,
      compBarCount: 2,
      includeSelfWeight: true,
      gkExtra: 45,
      qk: 35,
      tdlShape: 'symmetric',
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 140,
      pointLoadQk: 90,
      pointLoadPosM: 4.25,
      axialNk: 250,
      redistributionPct: 0,
    },
  },
};
