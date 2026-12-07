import type {
  BiaxialSlicePoint,
  ColumnAnalysisResult,
  ColumnBracing,
  ColumnEndCondition,
  ColumnInputs,
  ColumnLoadCase,
  ColumnLoadCaseResult,
  ColumnShearCheckResult,
  ColumnStationResult,
  InteractionPoint,
  RebarPoint,
  Surface3DGrid,
  TraceableStep,
} from '../types/structural';
import {
  barAreaMm2,
  calcTable63Vc,
  concreteElasticModulus,
  concreteUltimateStrain,
  gradeToFy,
  gradeToPrefix,
  makeCopRef,
  stressBlockDepthFactor,
  stressBlockStressMPa,
} from './hkcpMaterials';

const ES_MPA = 200000; // HKCP-2020 Cl. 3.2.4: Es = 200 kN/mm2

// ============================================================
// HKCP-2020 TABLES (Table 6.11, Table 6.12, Table 6.14)
// ============================================================

/** HKCP-2020 Table 6.11 (p. 77) — Effective height beta for Braced Columns */
const TABLE_6_11_BRACED: Record<1 | 2 | 3, Record<1 | 2 | 3, number>> = {
  1: { 1: 0.75, 2: 0.8, 3: 0.9 },
  2: { 1: 0.8, 2: 0.85, 3: 0.95 },
  3: { 1: 0.9, 2: 0.95, 3: 1.0 },
};

/** HKCP-2020 Table 6.12 (p. 77) — Effective height beta for Unbraced Columns */
const TABLE_6_12_UNBRACED: Record<ColumnEndCondition, Record<1 | 2 | 3, number | null>> = {
  1: { 1: 1.2, 2: 1.3, 3: 1.6 },
  2: { 1: 1.3, 2: 1.5, 3: 1.8 },
  3: { 1: 1.6, 2: 1.8, 3: null },
  4: { 1: 2.2, 2: null, 3: null },
};

export function lookupEffectiveLengthBeta(
  bracing: ColumnBracing,
  top: ColumnEndCondition,
  bot: ColumnEndCondition
): number {
  const botClamped = Math.min(3, Math.max(1, bot)) as 1 | 2 | 3;
  if (bracing === 'braced') {
    const topClamped = Math.min(3, Math.max(1, top)) as 1 | 2 | 3;
    return TABLE_6_11_BRACED[topClamped][botClamped];
  }
  const val = TABLE_6_12_UNBRACED[top][botClamped];
  if (val !== null) return val;
  // Fallback for invalid unbraced combination (e.g., Condition 4 top with Condition 2/3 bottom -> mechanism)
  return 2.2;
}

/** HKCP-2020 Table 6.14 (p. 84) — Biaxial bending coefficient beta */
const TABLE_6_14_POINTS: [number, number][] = [
  [0.0, 1.0],
  [0.1, 0.88],
  [0.2, 0.77],
  [0.3, 0.65],
  [0.4, 0.53],
  [0.5, 0.42],
  [0.6, 0.3],
];

export function lookupTable614Beta(axialRatio: number): number {
  if (axialRatio <= 0) return 1.0;
  if (axialRatio >= 0.6) return 0.3;
  for (let i = 0; i < TABLE_6_14_POINTS.length - 1; i++) {
    const [r0, b0] = TABLE_6_14_POINTS[i];
    const [r1, b1] = TABLE_6_14_POINTS[i + 1];
    if (axialRatio >= r0 && axialRatio <= r1) {
      const t = (axialRatio - r0) / (r1 - r0);
      return b0 + t * (b1 - b0);
    }
  }
  return 0.3;
}

// ============================================================
// SECTION POLYGON & REBAR LAYOUT BUILDERS
// ============================================================

type Pt2 = [number, number];

function buildSectionPolygon(inputs: ColumnInputs): Pt2[] {
  if (inputs.shape === 'rectangular') {
    const hb = inputs.widthMm / 2;
    const hh = inputs.depthMm / 2;
    return [
      [-hb, -hh],
      [hb, -hh],
      [hb, hh],
      [-hb, hh],
    ];
  }
  // Area-preserving 48-gon for exact circular area pi*r^2
  const n = 48;
  const r = inputs.diameterMm / 2;
  const areaScale = Math.sqrt((2 * Math.PI) / (n * Math.sin((2 * Math.PI) / n)));
  const rEff = r * areaScale;
  const pts: Pt2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([rEff * Math.cos(a), rEff * Math.sin(a)]);
  }
  return pts;
}

export function generateColumnBars(inputs: ColumnInputs): RebarPoint[] {
  const bars: RebarPoint[] = [];
  let id = 1;

  if (inputs.shape === 'circular') {
    const count = Math.max(6, Math.round(inputs.circBarCount));
    const dia = inputs.circBarDia;
    const area = barAreaMm2(dia);
    const rCenter = Math.max(
      20,
      inputs.diameterMm / 2 - inputs.coverMm - inputs.linkDia - dia / 2
    );
    for (let i = 0; i < count; i++) {
      // Start at top (pi/2) for symmetry about both X and Y axes
      const angle = Math.PI / 2 + (2 * Math.PI * i) / count;
      bars.push({
        id: id++,
        x: rCenter * Math.cos(angle),
        y: rCenter * Math.sin(angle),
        dia,
        area,
        isCorner: false,
      });
    }
    return bars;
  }

  // Rectangular perimeter layout: nx along width b (X), ny along depth h (Y)
  const nx = Math.max(2, Math.round(inputs.nx));
  const ny = Math.max(2, Math.round(inputs.ny));
  const cornerDia = inputs.useEnlargedCorners ? inputs.cornerBarDia : inputs.mainBarDia;
  const sideDia = inputs.mainBarDia;
  const maxDia = Math.max(cornerDia, sideDia);

  const xMax = Math.max(20, inputs.widthMm / 2 - inputs.coverMm - inputs.linkDia - maxDia / 2);
  const yMax = Math.max(20, inputs.depthMm / 2 - inputs.coverMm - inputs.linkDia - maxDia / 2);

  // Bottom and top faces (ix = 0..nx-1)
  for (let ix = 0; ix < nx; ix++) {
    const x = -xMax + (2 * xMax * ix) / (nx - 1);
    const isCorner = ix === 0 || ix === nx - 1;
    const dia = isCorner ? cornerDia : sideDia;
    const area = barAreaMm2(dia);
    // Top face (+yMax)
    bars.push({ id: id++, x, y: yMax, dia, area, isCorner });
    // Bottom face (-yMax)
    bars.push({ id: id++, x, y: -yMax, dia, area, isCorner });
  }

  // Left and right intermediate side bars (iy = 1..ny-2)
  for (let iy = 1; iy < ny - 1; iy++) {
    const y = -yMax + (2 * yMax * iy) / (ny - 1);
    const area = barAreaMm2(sideDia);
    bars.push({ id: id++, x: -xMax, y, dia: sideDia, area, isCorner: false });
    bars.push({ id: id++, x: xMax, y, dia: sideDia, area, isCorner: false });
  }

  return bars;
}

/**
 * Exact Sutherland-Hodgman half-plane clipping of convex polygon `poly`:
 * retains region where dot(p, [ux, uy]) >= threshold.
 */
function clipPolygonHalfPlane(poly: Pt2[], ux: number, uy: number, threshold: number): Pt2[] {
  const out: Pt2[] = [];
  const n = poly.length;
  if (n === 0) return out;

  for (let i = 0; i < n; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const dCurr = curr[0] * ux + curr[1] * uy - threshold;
    const dNext = next[0] * ux + next[1] * uy - threshold;
    const inCurr = dCurr >= -1e-9;
    const inNext = dNext >= -1e-9;

    if (inCurr && inNext) {
      out.push(next);
    } else if (inCurr && !inNext) {
      const denom = dCurr - dNext;
      if (Math.abs(denom) > 1e-12) {
        const t = dCurr / denom;
        out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
      }
    } else if (!inCurr && inNext) {
      const denom = dCurr - dNext;
      if (Math.abs(denom) > 1e-12) {
        const t = dCurr / denom;
        out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
      }
      out.push(next);
    }
  }
  return out;
}

/** Exact polygon area & centroid via shoelace formula */
function polygonAreaCentroid(poly: Pt2[]): { area: number; cx: number; cy: number } {
  const n = poly.length;
  if (n < 3) return { area: 0, cx: 0, cy: 0 };
  let twoA = 0;
  let cx6 = 0;
  let cy6 = 0;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % n];
    const cross = x0 * y1 - x1 * y0;
    twoA += cross;
    cx6 += (x0 + x1) * cross;
    cy6 += (y0 + y1) * cross;
  }
  const area = Math.abs(twoA) * 0.5;
  if (area < 1e-9) return { area: 0, cx: 0, cy: 0 };
  return { area, cx: cx6 / (3 * twoA), cy: cy6 / (3 * twoA) };
}

// ============================================================
// EXACT STRAIN-COMPATIBILITY SECTION EVALUATION
// ============================================================

interface SectionContext {
  poly: Pt2[];
  bars: RebarPoint[];
  Ag: number;
  Asc: number;
  fcd: number;       // 0.67 * fcu / 1.5 (MPa)
  fyd: number;       // fy / 1.15 (MPa)
  epsCu: number;     // Fig. 6.1 ultimate concrete strain
  lambdaS: number;   // Fig. 6.1 stress block factor (0.90 / 0.80 / 0.72)
}

interface RawSectionState {
  N_kN: number;
  Mx_kNm: number;
  My_kNm: number;
  Mres_kNm: number;
  epsSteelMin: number;
  barStrains: number[];
  H_proj: number;
}

/**
 * Evaluate internal resistance (N, Mx, My) for compression normal angle `alphaRad`
 * (u = [sin(alpha), cos(alpha)]: alpha=0 -> comp at +y -> +Mx; alpha=pi/2 -> comp at +x -> +My)
 * and neutral axis depth `xDepth` measured inward from the extreme compression fibre.
 */
function evalSectionState(
  ctx: SectionContext,
  alphaRad: number,
  xDepth: number,
  captureStrains = false
): RawSectionState {
  const ux = Math.sin(alphaRad);
  const uy = Math.cos(alphaRad);

  let pMax = -Infinity;
  let pMin = Infinity;
  for (let i = 0; i < ctx.poly.length; i++) {
    const proj = ctx.poly[i][0] * ux + ctx.poly[i][1] * uy;
    if (proj > pMax) pMax = proj;
    if (proj < pMin) pMin = proj;
  }
  const H_proj = pMax - pMin;

  // Concrete compression block
  const sDepth = Math.min(ctx.lambdaS * Math.max(0, xDepth), H_proj);
  let Fc_N = 0;
  let Mcx_Nmm = 0;
  let Mcy_Nmm = 0;

  if (sDepth >= H_proj - 1e-9) {
    // Full section in uniform compression (symmetric centroid at 0,0)
    Fc_N = ctx.fcd * ctx.Ag;
  } else if (sDepth > 1e-6) {
    const clipped = clipPolygonHalfPlane(ctx.poly, ux, uy, pMax - sDepth);
    const { area, cx, cy } = polygonAreaCentroid(clipped);
    Fc_N = ctx.fcd * area;
    Mcx_Nmm = Fc_N * cy;
    Mcy_Nmm = Fc_N * cx;
  }

  // Reinforcement bars
  let Fs_N = 0;
  let Msx_Nmm = 0;
  let Msy_Nmm = 0;
  let epsSteelMin = Infinity;
  const barStrains: number[] = captureStrains ? new Array(ctx.bars.length) : [];

  for (let i = 0; i < ctx.bars.length; i++) {
    const bar = ctx.bars[i];
    const dBar = pMax - (bar.x * ux + bar.y * uy);
    let eps: number;
    if (xDepth <= 1e-6) {
      eps = -ctx.fyd / ES_MPA - 0.01; // Pure tension
    } else if (!Number.isFinite(xDepth) || xDepth > 1e6) {
      eps = ctx.epsCu; // Pure compression
    } else {
      eps = ctx.epsCu * (1 - dBar / xDepth);
    }

    if (eps < epsSteelMin) epsSteelMin = eps;
    if (captureStrains) barStrains[i] = eps;

    let fs = ES_MPA * eps;
    if (fs > ctx.fyd) fs = ctx.fyd;
    else if (fs < -ctx.fyd) fs = -ctx.fyd;

    // Deduct displaced concrete stress when bar lies inside compression stress block
    const netStress = dBar <= sDepth + 1e-6 ? fs - ctx.fcd : fs;
    const Fbar = netStress * bar.area;
    Fs_N += Fbar;
    Msx_Nmm += Fbar * bar.y;
    Msy_Nmm += Fbar * bar.x;
  }

  const N_kN = (Fc_N + Fs_N) / 1000;
  const Mx_kNm = (Mcx_Nmm + Msx_Nmm) / 1e6;
  const My_kNm = (Mcy_Nmm + Msy_Nmm) / 1e6;

  return {
    N_kN,
    Mx_kNm,
    My_kNm,
    Mres_kNm: Math.hypot(Mx_kNm, My_kNm),
    epsSteelMin,
    barStrains,
    H_proj,
  };
}

/**
 * Given compression angle alphaRad and target axial load targetN_kN,
 * find exact neutral axis depth x via bisection so N(alphaRad, x) == targetN_kN.
 */
function solveAtTargetN(
  ctx: SectionContext,
  alphaRad: number,
  targetN_kN: number,
  NmaxExact_kN: number,
  NtExact_kN: number,
  captureStrains = false
): { xDepth: number; state: RawSectionState } {
  if (targetN_kN >= NmaxExact_kN - 1e-4) {
    return {
      xDepth: 1e7,
      state: evalSectionState(ctx, alphaRad, 1e7, captureStrains),
    };
  }
  if (targetN_kN <= NtExact_kN + 1e-4) {
    return {
      xDepth: 0,
      state: evalSectionState(ctx, alphaRad, 0, captureStrains),
    };
  }

  // Compute projected depth H for search bounds
  const ux = Math.sin(alphaRad);
  const uy = Math.cos(alphaRad);
  let pMax = -Infinity;
  let pMin = Infinity;
  for (let i = 0; i < ctx.poly.length; i++) {
    const proj = ctx.poly[i][0] * ux + ctx.poly[i][1] * uy;
    if (proj > pMax) pMax = proj;
    if (proj < pMin) pMin = proj;
  }
  const H = pMax - pMin;

  let xLo = 0;
  let xHi = H * 2.5;
  while (evalSectionState(ctx, alphaRad, xHi).N_kN < targetN_kN && xHi < H * 500) {
    xHi *= 2;
  }

  for (let iter = 0; iter < 36; iter++) {
    const xMid = 0.5 * (xLo + xHi);
    const nMid = evalSectionState(ctx, alphaRad, xMid).N_kN;
    if (nMid < targetN_kN) {
      xLo = xMid;
    } else {
      xHi = xMid;
    }
    if (Math.abs(nMid - targetN_kN) < 1e-3) break;
  }

  const xFinal = 0.5 * (xLo + xHi);
  return {
    xDepth: xFinal,
    state: evalSectionState(ctx, alphaRad, xFinal, captureStrains),
  };
}

/** Generate smooth N-M interaction curve along a fixed compression angle alphaRad */
function generateNMInteractionCurve(
  ctx: SectionContext,
  alphaRad: number,
  numSamples = 64
): InteractionPoint[] {
  const ux = Math.sin(alphaRad);
  const uy = Math.cos(alphaRad);
  let pMax = -Infinity;
  let pMin = Infinity;
  for (let i = 0; i < ctx.poly.length; i++) {
    const proj = ctx.poly[i][0] * ux + ctx.poly[i][1] * uy;
    if (proj > pMax) pMax = proj;
    if (proj < pMin) pMin = proj;
  }
  const H = pMax - pMin;

  // Non-linear x/H schedule concentrated around 0.05..1.25 where curvature is highest
  const ratios: number[] = [0];
  for (let i = 1; i <= numSamples - 2; i++) {
    const u = i / (numSamples - 2);
    // Smooth exponential ramp from 0.02 to 3.5
    const r = 0.02 * Math.pow(3.5 / 0.02, u);
    ratios.push(r);
  }
  ratios.push(1e5); // Pure compression cap

  const pts: InteractionPoint[] = [];
  for (const r of ratios) {
    const xDepth = r === 0 ? 0 : r > 1e4 ? 1e7 : r * H;
    const st = evalSectionState(ctx, alphaRad, xDepth);
    pts.push({
      N_kN: st.N_kN,
      Mx_kNm: st.Mx_kNm,
      My_kNm: st.My_kNm,
      Mres_kNm: st.Mres_kNm,
      xOverH: r > 1e4 ? 99 : r,
      epsSteelMin: st.epsSteelMin,
      thetaRad: alphaRad,
    });
  }
  // Order from pure compression (top) down to pure tension (bottom)
  return pts.reverse();
}

/**
 * Compute exact closed Mx-My biaxial contour at targetN_kN, and intersect ray (Mdx, Mdy)
 * to determine exact biaxial moment capacity and exact inclined neutral axis.
 */
function solveBiaxialCapacityAtN(
  ctx: SectionContext,
  targetN_kN: number,
  Mdx_kNm: number,
  Mdy_kNm: number,
  NmaxExact_kN: number,
  NtExact_kN: number,
  angleSteps = 48
): {
  slice: BiaxialSlicePoint[];
  MuxCap: number;
  MuyCap: number;
  MresCap: number;
  dcrExact: number;
  alphaOptRad: number;
  xOptMm: number;
  barStrains: number[];
} {
  const slice: BiaxialSlicePoint[] = [];
  const rawAngles: number[] = [];

  if (targetN_kN > NmaxExact_kN || targetN_kN < NtExact_kN) {
    const limitN = targetN_kN > NmaxExact_kN ? NmaxExact_kN : NtExact_kN;
    const overRatio = Math.max(1.01, Math.abs(targetN_kN / Math.max(Math.abs(limitN), 1)));
    const st = evalSectionState(ctx, 0, targetN_kN > NmaxExact_kN ? 1e7 : 0, true);
    return {
      slice: [],
      MuxCap: 0,
      MuyCap: 0,
      MresCap: 0,
      dcrExact: overRatio,
      alphaOptRad: 0,
      xOptMm: targetN_kN > NmaxExact_kN ? 1e7 : 0,
      barStrains: st.barStrains,
    };
  }

  for (let i = 0; i < angleSteps; i++) {
    const alpha = (2 * Math.PI * i) / angleSteps;
    const { state } = solveAtTargetN(ctx, alpha, targetN_kN, NmaxExact_kN, NtExact_kN);
    slice.push({
      angleDeg: (alpha * 180) / Math.PI,
      Mx_kNm: state.Mx_kNm,
      My_kNm: state.My_kNm,
    });
    rawAngles.push(alpha);
  }

  const MresDemand = Math.hypot(Mdx_kNm, Mdy_kNm);
  const targetPsi = Math.atan2(Mdy_kNm, Mdx_kNm); // 0 -> +Mx, pi/2 -> +My

  // Refine alpha so moment vector angle atan2(My, Mx) aligns with targetPsi
  // Start from closest bracket in the 48-point contour
  let bestIdx = 0;
  let bestErr = Infinity;
  for (let i = 0; i < slice.length; i++) {
    const psi = Math.atan2(slice[i].My_kNm, slice[i].Mx_kNm);
    let diff = Math.abs(psi - targetPsi);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff < bestErr) {
      bestErr = diff;
      bestIdx = i;
    }
  }

  // Local bisection on alpha around bestIdx to align moment angle accurately
  const dAlpha = (2 * Math.PI) / angleSteps;
  let aLo = rawAngles[bestIdx] - dAlpha;
  let aHi = rawAngles[bestIdx] + dAlpha;

  const angleError = (alpha: number) => {
    const { state } = solveAtTargetN(ctx, alpha, targetN_kN, NmaxExact_kN, NtExact_kN);
    let diff = Math.atan2(state.My_kNm, state.Mx_kNm) - targetPsi;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return diff;
  };

  let errLo = angleError(aLo);
  let errHi = angleError(aHi);
  let alphaOpt = rawAngles[bestIdx];

  if (errLo * errHi <= 0) {
    for (let iter = 0; iter < 18; iter++) {
      const aMid = 0.5 * (aLo + aHi);
      const errMid = angleError(aMid);
      if (Math.abs(errMid) < 1e-4) {
        alphaOpt = aMid;
        break;
      }
      if (errLo * errMid <= 0) {
        aHi = aMid;
        errHi = errMid;
      } else {
        aLo = aMid;
        errLo = errMid;
      }
      alphaOpt = aMid;
    }
  }

  const finalSolved = solveAtTargetN(ctx, alphaOpt, targetN_kN, NmaxExact_kN, NtExact_kN, true);
  const MuxCap = finalSolved.state.Mx_kNm;
  const MuyCap = finalSolved.state.My_kNm;
  const MresCap = Math.hypot(MuxCap, MuyCap);
  const dcrExact = MresCap > 1e-4 ? MresDemand / MresCap : MresDemand > 1e-4 ? 9.99 : 0;

  return {
    slice,
    MuxCap,
    MuyCap,
    MresCap,
    dcrExact,
    alphaOptRad: alphaOpt,
    xOptMm: finalSolved.xDepth,
    barStrains: finalSolved.state.barStrains,
  };
}

/**
 * Build HKCP-2020 Cl. 6.2.1.4(d) simplified biaxial envelope polygon at N_d
 * (Eq. 6.57 & 6.58: Mx + beta*(h'/b')*My = Mux0 and My + beta*(b'/h')*Mx = Muy0).
 */
function buildSimplifiedBiaxialPolygon(
  Mux0: number,
  Muy0: number,
  beta: number,
  hPrime: number,
  bPrime: number
): BiaxialSlicePoint[] {
  if (Mux0 <= 1e-4 || Muy0 <= 1e-4) return [];
  // Corner intersection of the two lines in Quadrant I:
  // (1) Mx + beta*(h'/b')*My = Mux0
  // (2) My + beta*(b'/h')*Mx = Muy0
  // Using HKCP-2020 switch boundary Mx/h' = My/b' -> My = (b'/h')*Mx:
  // On line (1): Mx*(1 + beta) = Mux0 -> Mx_corner = Mux0 / (1 + beta)
  // On line (2): My*(1 + beta) = Muy0 -> My_corner = Muy0 / (1 + beta)
  const Mxc = Mux0 / (1 + beta);
  const Myc = Muy0 / (1 + beta);

  const q1: [number, number][] = [
    [Mux0, 0],
    [Mxc, Myc],
    [0, Muy0],
    [-Mxc, Myc],
    [-Mux0, 0],
    [-Mxc, -Myc],
    [0, -Muy0],
    [Mxc, -Myc],
  ];

  // Ensure parameter bPrime/hPrime is accounted for via exact line intersection when asymmetric
  const k1 = beta * (hPrime / Math.max(bPrime, 1));
  const k2 = beta * (bPrime / Math.max(hPrime, 1));
  const det = 1 - k1 * k2;
  if (det > 1e-6) {
    const ix = (Mux0 - k1 * Muy0) / det;
    const iy = (Muy0 - k2 * Mux0) / det;
    if (ix > 0 && iy > 0 && ix < Mux0 && iy < Muy0) {
      q1[1] = [ix, iy];
      q1[3] = [-ix, iy];
      q1[5] = [-ix, -iy];
      q1[7] = [ix, -iy];
    }
  }

  return q1.map(([mx, my]) => ({
    angleDeg: (Math.atan2(my, mx) * 180) / Math.PI,
    Mx_kNm: mx,
    My_kNm: my,
  }));
}

/** Generate 3D N-Mx-My surface mesh rings from pure tension to pure compression */
function generate3DSurface(
  ctx: SectionContext,
  NmaxExact_kN: number,
  NtExact_kN: number,
  numRings = 22,
  angleSteps = 32
): Surface3DGrid {
  const rings: { N: number; Mx: number; My: number }[][] = [];
  for (let r = 0; r < numRings; r++) {
    const u = r / (numRings - 1);
    const Ntarget = NtExact_kN + u * (NmaxExact_kN - NtExact_kN);
    const ring: { N: number; Mx: number; My: number }[] = [];
    if (r === 0 || r === numRings - 1) {
      for (let a = 0; a < angleSteps; a++) {
        ring.push({ N: Ntarget, Mx: 0, My: 0 });
      }
    } else {
      for (let a = 0; a < angleSteps; a++) {
        const alpha = (2 * Math.PI * a) / angleSteps;
        const { state } = solveAtTargetN(ctx, alpha, Ntarget, NmaxExact_kN, NtExact_kN);
        ring.push({ N: state.N_kN, Mx: state.Mx_kNm, My: state.My_kNm });
      }
    }
    rings.push(ring);
  }
  return { rings };
}

// ============================================================
// SHEAR CHECK (RECTANGULAR Cl. 6.2.1.4(e)(ii) & CIRCULAR Eq. 6.58a-c)
// ============================================================

function checkColumnShear(
  inputs: ColumnInputs,
  N_kN: number,
  Mdx_kNm: number,
  Mdy_kNm: number,
  Vx_kN: number,
  Vy_kN: number,
  Ag_mm2: number,
  Asc_mm2: number,
  fyv: number
): ColumnShearCheckResult {
  const vMax = Math.min(0.8 * Math.sqrt(inputs.fcu), 7.0); // Cl. 6.1.2.5(b) / 6.2.1.4(e)
  const linkArea1 = barAreaMm2(inputs.linkDia);
  const AsvProv = 2 * linkArea1; // 2 legs across shear plane (or 2 cuts for circular/spiral)
  const svProv = Math.min(inputs.linkSpacingCritMm, inputs.linkSpacingGenMm);

  if (inputs.shape === 'circular') {
    // HKCP-2020 Cl. 6.2.1.4(e)(iii) Eq. 6.58a, 6.58b, 6.58c (p. 84-85)
    const r = inputs.diameterMm / 2;
    const rs = Math.max(15, r - inputs.coverMm - inputs.linkDia - inputs.circBarDia / 2);
    const sinAlpha = Math.min(0.999, (2 * rs) / (Math.PI * r));
    const alpha = Math.asin(sinAlpha);
    const dEff = r * (1 + sinAlpha);
    const bvd = r * r * (Math.PI / 2 + alpha + sinAlpha * Math.cos(alpha));

    const Vres = Math.hypot(Vx_kN, Vy_kN);
    const v = (Vres * 1000) / Math.max(bvd, 1);
    // Cl. 6.2.1.4(e)(iii)(3): As = half the total longitudinal steel area
    const vc = calcTable63Vc(inputs.fcu, 0.5 * Asc_mm2, bvd, dEff, true);
    const Mres = Math.hypot(Mdx_kNm, Mdy_kNm);
    // Cl. 6.1.2.5(k) Eq. 6.22 (p. 51): axial compression enhances vc', axial tension (N < 0) reduces vc'
    // HKCP-2020 Eq. 6.22 Note 2: Vh/M shall be taken as not greater than 1.0
    const vhOverMCirc = Mres > 1e-3 ? Math.min(1.0, (Vres * inputs.diameterMm) / (Mres * 1000)) : 1.0;
    const vcEnhanced = Math.max(
      0,
      Math.min(vMax, vc + 0.6 * ((N_kN * 1000) / Ag_mm2) * vhOverMCirc)
    );

    let AsvReq = 0;
    let svReq = inputs.linkSpacingCritMm;
    if (v > vcEnhanced) {
      if (inputs.circLinkType === 'spiral') {
        // Eq. 6.58c: Asv >= r * sv * (v - vc) / [0.87 * fyv * (1 - 0.225 * sv / r)]
        const denom = Math.max(0.1, 1 - (0.225 * svProv) / r);
        AsvReq = (r * svProv * (v - vcEnhanced)) / (0.87 * fyv * denom);
        // Solve for max allowable sv given AsvProv:
        // AsvProv * 0.87 * fyv * (1 - 0.225*sv/r) >= r * sv * (v - vc)
        // sv * [r*(v-vc) + AsvProv*0.87*fyv*0.225/r] <= AsvProv * 0.87 * fyv
        svReq =
          (AsvProv * 0.87 * fyv) /
          Math.max(1e-6, r * (v - vcEnhanced) + (AsvProv * 0.87 * fyv * 0.225) / r);
      } else {
        // Eq. 6.58b: Asv >= 2 * r * sv * (v - vc) / (0.87 * fyv)
        AsvReq = (2 * r * svProv * (v - vcEnhanced)) / (0.87 * fyv);
        svReq = (AsvProv * 0.87 * fyv) / Math.max(1e-6, 2 * r * (v - vcEnhanced));
      }
    }

    const status: ColumnShearCheckResult['status'] =
      v > vMax ? 'FAIL' : v > vcEnhanced && AsvProv < AsvReq ? 'FAIL' : v > 0.5 * vcEnhanced ? 'PASS' : 'PASS';

    return {
      V_design_kN: Vres,
      v_MPa: v,
      v_max_MPa: vMax,
      vc_MPa: vc,
      vcEnhanced_MPa: vcEnhanced,
      exemptRectCheck: false,
      bvd_mm2: bvd,
      d_eff_mm: dEff,
      alphaRad: alpha,
      AsvReq_mm2: AsvReq,
      AsvProv_mm2: AsvProv,
      svReq_mm: Math.min(400, svReq),
      status,
    };
  }

  // Rectangular column shear: evaluate dominant shear direction (Vy with h, Vx with b)
  const dH = Math.max(50, inputs.depthMm - inputs.coverMm - inputs.linkDia - inputs.mainBarDia / 2);
  const dB = Math.max(50, inputs.widthMm - inputs.coverMm - inputs.linkDia - inputs.mainBarDia / 2);
  const vY = (Math.abs(Vy_kN) * 1000) / (inputs.widthMm * dH);
  const vX = (Math.abs(Vx_kN) * 1000) / (inputs.depthMm * dB);
  const useY = vY >= vX;
  const Vgov = useY ? Math.abs(Vy_kN) : Math.abs(Vx_kN);
  const Mgov = useY ? Math.abs(Mdx_kNm) : Math.abs(Mdy_kNm);
  const bGov = useY ? inputs.widthMm : inputs.depthMm;
  const hGov = useY ? inputs.depthMm : inputs.widthMm;
  const dGov = useY ? dH : dB;
  const bvd = bGov * dGov;
  const v = (Vgov * 1000) / Math.max(bvd, 1);

  // Cl. 6.2.1.4(e)(ii): no check required if N > 0, M/N <= 0.6h, and v <= vMax
  const mOverN_mm = N_kN > 1e-3 ? (Mgov * 1000) / N_kN : Infinity;
  const exemptRectCheck = N_kN > 0 && mOverN_mm <= 0.6 * hGov && v <= vMax;

  const vc = calcTable63Vc(inputs.fcu, 0.5 * Asc_mm2, bvd, dGov, true);
  // Cl. 6.1.2.5(k) Eq. 6.22 (p. 51): axial compression enhances vc', axial tension (N < 0) reduces vc'
  // HKCP-2020 Eq. 6.22 Note 2: Vh/M shall be taken as not greater than 1.0
  const vhOverMRect = Mgov > 1e-3 ? Math.min(1.0, (Vgov * hGov) / (Mgov * 1000)) : 1.0;
  const vcEnhanced = Math.max(
    0,
    Math.min(vMax, vc + 0.6 * ((N_kN * 1000) / Ag_mm2) * vhOverMRect)
  );

  let AsvReq = 0;
  let svReq = inputs.linkSpacingCritMm;
  if (!exemptRectCheck && v > vcEnhanced) {
    AsvReq = (bGov * svProv * (v - vcEnhanced)) / (0.87 * fyv);
    svReq = (AsvProv * 0.87 * fyv) / Math.max(1e-6, bGov * (v - vcEnhanced));
  }

  const status: ColumnShearCheckResult['status'] =
    v > vMax ? 'FAIL' : !exemptRectCheck && v > vcEnhanced && AsvProv < AsvReq ? 'FAIL' : 'PASS';

  return {
    V_design_kN: Vgov,
    v_MPa: v,
    v_max_MPa: vMax,
    vc_MPa: vc,
    vcEnhanced_MPa: vcEnhanced,
    exemptRectCheck,
    bvd_mm2: bvd,
    d_eff_mm: dGov,
    AsvReq_mm2: AsvReq,
    AsvProv_mm2: AsvProv,
    svReq_mm: Math.min(400, svReq),
    status,
  };
}

// ============================================================
// CRITICAL ZONE LENGTH (Cl. 9.9.2.2)
// ============================================================

export function calcCriticalZoneMm(axialRatio: number, maxDimMm: number, L0_mm: number): number {
  let factor = 1.0;
  if (axialRatio > 0.3) factor = 2.0;
  else if (axialRatio > 0.1) factor = 1.5;
  return Math.max(factor * maxDimMm, L0_mm / 6);
}

// ============================================================
// MAIN COLUMN SOLVER ENTRY POINT
// ============================================================

export function analyzeColumn(inputs: ColumnInputs): ColumnAnalysisResult {
  const fy = gradeToFy(inputs.mainSteelGrade);
  const fyv = gradeToFy(inputs.linkSteelGrade);
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);
  const fcd = stressBlockStressMPa(inputs.fcu);
  const fyd = fy / 1.15;
  const eps_cu = concreteUltimateStrain(inputs.fcu);
  const stressBlockFactor = stressBlockDepthFactor(inputs.fcu);
  const Ec = concreteElasticModulus(inputs.fcu);

  const bDim = inputs.shape === 'circular' ? inputs.diameterMm : inputs.widthMm;
  const hDim = inputs.shape === 'circular' ? inputs.diameterMm : inputs.depthMm;
  const minDim = Math.min(bDim, hDim);
  const maxDim = Math.max(bDim, hDim);
  const Ag =
    inputs.shape === 'circular'
      ? (Math.PI * inputs.diameterMm * inputs.diameterMm) / 4
      : inputs.widthMm * inputs.depthMm;

  const poly = buildSectionPolygon(inputs);
  const bars = generateColumnBars(inputs);
  const Asc = bars.reduce((sum, b) => sum + b.area, 0);
  const Anc = Math.max(0, Ag - Asc);
  const rhoPct = (100 * Asc) / Ag;

  const maxBarDia = Math.max(...bars.map((b) => b.dia));
  const minBarDia = Math.min(...bars.map((b) => b.dia));
  const hPrime = Math.max(50, hDim - inputs.coverMm - inputs.linkDia - maxBarDia / 2);
  const bPrime = Math.max(50, bDim - inputs.coverMm - inputs.linkDia - maxBarDia / 2);

  const ctx: SectionContext = {
    poly,
    bars,
    Ag,
    Asc,
    fcd,
    fyd,
    epsCu: eps_cu,
    lambdaS: stressBlockFactor,
  };

  // Characteristic axial capacities
  const pureCompState = evalSectionState(ctx, 0, 1e7);
  const pureTensState = evalSectionState(ctx, 0, 0);
  const NmaxExact = pureCompState.N_kN;
  const NtExact = pureTensState.N_kN;

  // HKCP-2020 Eq. 6.50, Eq. 6.55, Eq. 6.56
  const Nuz_kN = (0.45 * inputs.fcu * Anc + 0.87 * fy * Asc) / 1000;
  const NmaxShort_kN = (0.4 * inputs.fcu * Ag + 0.75 * Asc * fy) / 1000;
  const NmaxSym_kN = (0.35 * inputs.fcu * Ag + 0.67 * Asc * fy) / 1000;

  // Generate Uniaxial N-Mx (alpha = 0) and N-My (alpha = pi/2) curves
  const curveNMx = generateNMInteractionCurve(ctx, 0, 64);
  const curveNMy =
    inputs.shape === 'circular'
      ? curveNMx.map((p) => ({ ...p, Mx_kNm: 0, My_kNm: p.Mx_kNm, thetaRad: Math.PI / 2 }))
      : generateNMInteractionCurve(ctx, Math.PI / 2, 64);

  // Extract balanced & pure bending points from curves
  const balXPt = curveNMx.reduce((best, p) => (p.Mx_kNm > best.Mx_kNm ? p : best), curveNMx[0]);
  const balYPt = curveNMy.reduce((best, p) => (p.My_kNm > best.My_kNm ? p : best), curveNMy[0]);
  const M0X_kNm = solveAtTargetN(ctx, 0, 0, NmaxExact, NtExact).state.Mx_kNm;
  const M0Y_kNm = solveAtTargetN(ctx, Math.PI / 2, 0, NmaxExact, NtExact).state.My_kNm;

  // Effective lengths (same for all load cases)
  const betaEffX = lookupEffectiveLengthBeta(inputs.bracing, inputs.endCondTopX, inputs.endCondBotX);
  const betaEffY = lookupEffectiveLengthBeta(inputs.bracing, inputs.endCondTopY, inputs.endCondBotY);
  const lexM = betaEffX * inputs.clearHeightM;
  const leyM = betaEffY * inputs.clearHeightM;
  const slenderRatioX = (lexM * 1000) / hDim;
  const slenderRatioY = (leyM * 1000) / bDim;
  const slenderLimit = inputs.bracing === 'braced' ? 15 : 10;
  const isSlenderX = slenderRatioX >= slenderLimit;
  const isSlenderY = slenderRatioY >= slenderLimit;
  const isSlender = isSlenderX || isSlenderY;

  // Cl. 6.2.1.1(f) & (g) Eq. 6.47 absolute slenderness limit
  const L0_mm = inputs.clearHeightM * 1000;
  const isUnbracedCantilever =
    inputs.bracing === 'unbraced' &&
    (inputs.endCondTopX === 4 || inputs.endCondTopY === 4);
  const maxL0_mm = isUnbracedCantilever
    ? Math.min((100 * minDim * minDim) / maxDim, 60 * minDim)
    : 60 * minDim;
  const slendernessOverMax = L0_mm > maxL0_mm;

  const ensureCases: ColumnLoadCase[] =
    inputs.loadCases.length > 0
      ? inputs.loadCases
      : [
          {
            id: 'LC1',
            name: 'LC1 Default',
            enabled: true,
            N_kN: 2000,
            MxTop_kNm: 120,
            MxBot_kNm: -80,
            MyTop_kNm: 80,
            MyBot_kNm: -50,
            Vx_kN: 40,
            Vy_kN: 60,
          },
        ];

  const activeId = ensureCases.some((c) => c.id === inputs.activeLoadCaseId)
    ? inputs.activeLoadCaseId
    : ensureCases[0].id;

  // Evaluate each load case
  const caseResults: ColumnLoadCaseResult[] = [];
  let activeSliceExact: BiaxialSlicePoint[] = [];
  let activeSliceCode: BiaxialSlicePoint[] = [];
  let activeObliqueAlpha = 0;

  for (const lc of ensureCases) {
    const N = lc.N_kN;
    const axialRatio = (N * 1000) / (Ag * inputs.fcu);

    // Minimum eccentricity (Cl. 6.2.1.2(d))
    const eminX = Math.min(0.05 * hDim, 20);
    const eminY = Math.min(0.05 * bDim, 20);
    const MminX = N > 0 ? (N * eminX) / 1000 : 0;
    const MminY = N > 0 ? (N * eminY) / 1000 : 0;

    // Initial end moments -> Mi (Eq. 6.53 for braced)
    const computeInitial = (mTop: number, mBot: number) => {
      // M2 is larger magnitude end moment (taken positive), M1 keeps relative sign
      // Convention: user enters mTop & mBot where opposite sign = double curvature (m1 < 0)
      const absTop = Math.abs(mTop);
      const absBot = Math.abs(mBot);
      const M2 = Math.max(absTop, absBot);
      const signM2 = absTop >= absBot ? (mTop >= 0 ? 1 : -1) : mBot >= 0 ? 1 : -1;
      const other = absTop >= absBot ? mBot : mTop;
      const M1 = other * signM2; // negative if opposite sign (double curvature)
      const Mi =
        inputs.bracing === 'braced'
          ? Math.max(0.4 * M1 + 0.6 * M2, 0.4 * M2)
          : M2;
      return { M1, M2, Mi, signM2 };
    };

    const initX = computeInitial(lc.MxTop_kNm, lc.MxBot_kNm);
    const initY = computeInitial(lc.MyTop_kNm, lc.MyBot_kNm);

    // Cl. 6.2.1.3(d)-(f) forced biaxial conditions
    const aspectRatio = maxDim / minDim;
    const forcedBiaxial =
      aspectRatio >= 3.0 ||
      (hDim >= bDim ? slenderRatioX > 20 : slenderRatioY > 20);

    // Slenderness additional moments (Eq. 6.48 - 6.52)
    // Cl. 6.2.1.3(f): for biaxial bending, b in Table 6.13 is h in the plane of bending considered
    const isBiaxialActive =
      (Math.abs(lc.MxTop_kNm) + Math.abs(lc.MxBot_kNm) > 1e-3 &&
        Math.abs(lc.MyTop_kNm) + Math.abs(lc.MyBot_kNm) > 1e-3) ||
      forcedBiaxial;

    const bForBetaX = isBiaxialActive ? hDim : minDim;
    const bForBetaY = isBiaxialActive ? bDim : minDim;
    const betaAx = isSlenderX ? Math.pow((lexM * 1000) / bForBetaX, 2) / 2000 : 0;
    const betaAy = isSlenderY ? Math.pow((leyM * 1000) / bForBetaY, 2) / 2000 : 0;

    // Eq. 6.49 K factor: K = (Nuz - N) / (Nuz - Nbal) <= 1.0
    const NbalEqX = Math.max(balXPt.N_kN, (0.25 * inputs.fcu * bDim * hPrime) / 1000);
    const NbalEqY = Math.max(balYPt.N_kN, (0.25 * inputs.fcu * hDim * bPrime) / 1000);
    const calcK = (NbalVal: number) => {
      if (!inputs.iterateKFactor || N <= 0) return 1.0;
      const denom = Math.max(1, Nuz_kN - NbalVal);
      return Math.min(1.0, Math.max(0.0, (Nuz_kN - N) / denom));
    };

    const Kx = isSlenderX ? calcK(NbalEqX) : 1.0;
    const Ky = isSlenderY ? calcK(NbalEqY) : 1.0;
    const auxMm = isSlenderX ? betaAx * Kx * hDim : 0;
    const auyMm = isSlenderY ? betaAy * Ky * bDim : 0;
    const MaddX = isSlenderX && N > 0 ? (N * auxMm) / 1000 : 0;
    const MaddY = isSlenderY && N > 0 ? (N * auyMm) / 1000 : 0;

    // Total design moments (preserve sign of dominant applied end moment so 2D/3D plots show quadrant!)
    const rawDesignMagX =
      inputs.bracing === 'braced'
        ? Math.max(initX.M2, initX.Mi + MaddX, initX.M1 + 0.5 * MaddX)
        : initX.M2 + MaddX;
    const rawDesignMagY =
      inputs.bracing === 'braced'
        ? Math.max(initY.M2, initY.Mi + MaddY, initY.M1 + 0.5 * MaddY)
        : initY.M2 + MaddY;

    // Cl. 6.2.1.2(d): ensure minimum eccentricity about at least one axis at a time
    let MdxMag = rawDesignMagX;
    let MdyMag = rawDesignMagY;
    if (MdxMag < MminX && MdyMag < MminY) {
      if (MdxMag >= MdyMag) MdxMag = MminX;
      else MdyMag = MminY;
    } else if (MdyMag < 1e-6 && MdxMag < MminX) {
      MdxMag = MminX;
    } else if (MdxMag < 1e-6 && MdyMag < MminY) {
      MdyMag = MminY;
    }

    const Mdx = MdxMag * initX.signM2;
    const Mdy = MdyMag * initY.signM2;
    const Mres = Math.hypot(Mdx, Mdy);
    const momentAngleDeg = (Math.atan2(Mdy, Mdx) * 180) / Math.PI;

    // Exact 3D strain-compatibility check at N
    const isActiveCase = lc.id === activeId;
    const exactSolved = solveBiaxialCapacityAtN(
      ctx,
      N,
      Mdx,
      Mdy,
      NmaxExact,
      NtExact,
      isActiveCase ? 72 : 36
    );

    // HKCP-2020 Cl. 6.2.1.4(d) simplified biaxial check
    const betaBiaxial = lookupTable614Beta(axialRatio);
    const Mux0AtN =
      N <= NmaxExact && N >= NtExact
        ? Math.abs(solveAtTargetN(ctx, 0, N, NmaxExact, NtExact).state.Mx_kNm)
        : 0;
    const Muy0AtN =
      N <= NmaxExact && N >= NtExact
        ? Math.abs(solveAtTargetN(ctx, Math.PI / 2, N, NmaxExact, NtExact).state.My_kNm)
        : 0;

    let governingAxis: 'x' | 'y' = 'x';
    let Mprime_kNm = 0;
    let MuUniCap_kNm = 0;
    let dcrSimplified = 0;

    if (inputs.shape === 'circular') {
      // Circular section is isotropic -> resultant moment checked directly on uniaxial curve
      governingAxis = 'x';
      Mprime_kNm = Mres;
      MuUniCap_kNm = Mux0AtN;
      dcrSimplified =
        N > NmaxExact || N < NtExact
          ? exactSolved.dcrExact
          : MuUniCap_kNm > 1e-4
          ? Mprime_kNm / MuUniCap_kNm
          : 9.99;
    } else {
      const ratioX = Math.abs(Mdx) / hPrime;
      const ratioY = Math.abs(Mdy) / bPrime;
      if (ratioX >= ratioY) {
        governingAxis = 'x';
        Mprime_kNm = Math.abs(Mdx) + betaBiaxial * (hPrime / bPrime) * Math.abs(Mdy);
        MuUniCap_kNm = Mux0AtN;
      } else {
        governingAxis = 'y';
        Mprime_kNm = Math.abs(Mdy) + betaBiaxial * (bPrime / hPrime) * Math.abs(Mdx);
        MuUniCap_kNm = Muy0AtN;
      }
      dcrSimplified =
        N > NmaxExact || N < NtExact
          ? exactSolved.dcrExact
          : MuUniCap_kNm > 1e-4
          ? Mprime_kNm / MuUniCap_kNm
          : 9.99;
    }

    if (isActiveCase) {
      activeSliceExact = exactSolved.slice;
      activeSliceCode =
        inputs.shape === 'circular'
          ? exactSolved.slice
          : buildSimplifiedBiaxialPolygon(Mux0AtN, Muy0AtN, betaBiaxial, hPrime, bPrime);
      activeObliqueAlpha = exactSolved.alphaOptRad;
    }

    const lcrMm = calcCriticalZoneMm(axialRatio, maxDim, L0_mm);
    const shear = checkColumnShear(
      inputs,
      N,
      Mdx,
      Mdy,
      lc.Vx_kN,
      lc.Vy_kN,
      Ag,
      Asc,
      fyv
    );

    let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
    if (
      exactSolved.dcrExact > 1.0001 ||
      shear.status === 'FAIL' ||
      slendernessOverMax
    ) {
      status = 'FAIL';
    } else if (
      dcrSimplified > 1.0001 ||
      (inputs.ductilityMode && axialRatio > 0.6) ||
      exactSolved.dcrExact > 0.9
    ) {
      status = 'WARN';
    }

    caseResults.push({
      caseId: lc.id,
      caseName: lc.name,
      enabled: lc.enabled,
      N_kN: N,
      axialRatio,
      betaEffX,
      betaEffY,
      lexM,
      leyM,
      slenderRatioX,
      slenderRatioY,
      slenderLimit,
      isSlenderX,
      isSlenderY,
      isSlender,
      slendernessOverMax,
      betaAx,
      betaAy,
      Kx,
      Ky,
      auxMm,
      auyMm,
      MaddX_kNm: MaddX,
      MaddY_kNm: MaddY,
      eminX_mm: eminX,
      eminY_mm: eminY,
      MiX_kNm: initX.Mi,
      MiY_kNm: initY.Mi,
      Mdx_kNm: Mdx,
      Mdy_kNm: Mdy,
      Mres_kNm: Mres,
      momentAngleDeg,
      forcedBiaxial,
      MuxCapAtN_kNm: exactSolved.MuxCap,
      MuyCapAtN_kNm: exactSolved.MuyCap,
      MresCapAtN_kNm: exactSolved.MresCap,
      dcrExact: exactSolved.dcrExact,
      neutralAxisAngleRad: exactSolved.alphaOptRad,
      neutralAxisDepthMm: exactSolved.xOptMm,
      compressionAxisAngleRad: exactSolved.alphaOptRad,
      barStrains: exactSolved.barStrains,
      betaBiaxial,
      governingAxis,
      Mprime_kNm,
      MuUniCap_kNm,
      dcrSimplified,
      lcrMm,
      shear,
      status,
    });
  }

  const activeCaseResult =
    caseResults.find((c) => c.caseId === activeId) ?? caseResults[0];
  const enabledCases = caseResults.filter((c) => c.enabled);
  const pool = enabledCases.length > 0 ? enabledCases : caseResults;
  const governingCaseResult = pool.reduce(
    (best, c) => (c.dcrExact > best.dcrExact ? c : best),
    pool[0]
  );

  // Oblique N-M curve along active load case's compression angle
  const curveNMOblique = generateNMInteractionCurve(ctx, activeObliqueAlpha, 60);

  // 3D N-Mx-My Failure Surface mesh
  const surface3D = generate3DSurface(ctx, NmaxExact, NtExact, 20, 32);

  // Along-height stations for active load case (for 3D deformed shape & AFD/BMD/SFD)
  const activeLc = ensureCases.find((c) => c.id === activeId) ?? ensureCases[0];
  const stations: ColumnStationResult[] = [];
  const nStations = 33;
  const L0 = inputs.clearHeightM;
  const Ixx =
    inputs.shape === 'circular'
      ? (Math.PI * Math.pow(inputs.diameterMm, 4)) / 64
      : (inputs.widthMm * Math.pow(inputs.depthMm, 3)) / 12;
  const Iyy =
    inputs.shape === 'circular'
      ? Ixx
      : (inputs.depthMm * Math.pow(inputs.widthMm, 3)) / 12;
  const EIxx = Ec * 1e3 * Ixx * 0.7; // Cracked stiffness ~0.7 Ec Ig (N*mm2)
  const EIyy = Ec * 1e3 * Iyy * 0.7;

  for (let i = 0; i < nStations; i++) {
    const u = i / (nStations - 1); // 0 = bottom, 1 = top
    const z = u * L0;
    // Linear first-order moment interpolation between bottom and top
    const MxFirst = activeLc.MxBot_kNm * (1 - u) + activeLc.MxTop_kNm * u;
    const MyFirst = activeLc.MyBot_kNm * (1 - u) + activeLc.MyTop_kNm * u;

    // Second-order moment shape (sine half-wave for braced; cantilever/sway ramp for unbraced)
    const addShape =
      inputs.bracing === 'braced' ? Math.sin(Math.PI * u) : Math.cos((Math.PI * u) / 2);
    const signX = activeCaseResult.Mdx_kNm >= 0 ? 1 : -1;
    const signY = activeCaseResult.Mdy_kNm >= 0 ? 1 : -1;
    const MxTotal = MxFirst + signX * activeCaseResult.MaddX_kNm * addShape;
    const MyTotal = MyFirst + signY * activeCaseResult.MaddY_kNm * addShape;

    // Characteristic lateral deflection along height (combining 1st-order curvature + P-Delta au)
    const elasticScaleX = ((MxTotal * 1e6) * Math.pow(L0 * 1000, 2)) / (16 * Math.max(EIxx, 1));
    const elasticScaleY = ((MyTotal * 1e6) * Math.pow(L0 * 1000, 2)) / (16 * Math.max(EIyy, 1));
    const shapeDefl = inputs.bracing === 'braced' ? Math.sin(Math.PI * u) : u * u;
    const deflectY_mm = (elasticScaleX + signX * activeCaseResult.auxMm) * shapeDefl;
    const deflectX_mm = (elasticScaleY + signY * activeCaseResult.auyMm) * shapeDefl;

    stations.push({
      z,
      N: activeLc.N_kN,
      MxFirst,
      MxTotal,
      MyFirst,
      MyTotal,
      Vx: activeLc.Vx_kN,
      Vy: activeLc.Vy_kN,
      deflectX_mm,
      deflectY_mm,
    });
  }

  // Detailing checks (Cl. 9.5 & Cl. 9.9.2 + Apr 2024 Amendment)
  const rhoMinPct = 0.8; // HKCP-2020 Cl. 9.5.1 & 9.9.2.1(a)
  const rhoMaxPct = inputs.ductilityMode ? 4.0 : 6.0;
  const rhoOk = rhoPct >= rhoMinPct - 1e-6 && rhoPct <= rhoMaxPct + 1e-6;
  const barCountMin = inputs.shape === 'circular' ? 6 : 4;
  const barDiaMinOk = minBarDia >= 12;
  const barSizeRatioOk = minBarDia >= (2 / 3) * maxBarDia - 1e-6;

  const linkDiaMinCritMm = Math.max(inputs.ductilityMode ? 10 : 6, Math.ceil(maxBarDia / 4));
  const linkDiaMinGenMm = Math.max(6, Math.ceil(maxBarDia / 4));
  const linkDiaOk = inputs.linkDia >= linkDiaMinCritMm;

  const linkSpacingMaxCritMm = inputs.ductilityMode
    ? Math.min(8 * minBarDia, 150)
    : Math.min(12 * minBarDia, minDim, 400);
  const linkSpacingMaxGenMm = Math.min(12 * minBarDia, minDim, 400);
  const linkSpacingCritOk = inputs.linkSpacingCritMm <= linkSpacingMaxCritMm;
  const linkSpacingGenOk = inputs.linkSpacingGenMm <= linkSpacingMaxGenMm;

  const maxAxialRatio = Math.max(...pool.map((c) => c.axialRatio));
  const lcrGoverningMm = Math.max(...pool.map((c) => c.lcrMm));
  const axialRatioLimitOk = !inputs.ductilityMode || maxAxialRatio <= 0.6;

  const detailing = {
    rhoPct,
    rhoMinPct,
    rhoMaxPct,
    rhoOk,
    barCount: bars.length,
    barCountMin,
    barDiaMinOk,
    barSizeRatioOk,
    linkDiaMinCritMm,
    linkDiaMinGenMm,
    linkDiaOk,
    linkSpacingMaxCritMm,
    linkSpacingMaxGenMm,
    linkSpacingCritOk,
    linkSpacingGenOk,
    lcrGoverningMm,
    axialRatioLimitOk,
    maxAxialRatio,
  };

  // Summary labels
  let barSummaryLabel: string;
  if (inputs.shape === 'circular') {
    barSummaryLabel = `${bars.length}${mainPrefix}${inputs.circBarDia}`;
  } else if (inputs.useEnlargedCorners && inputs.cornerBarDia !== inputs.mainBarDia) {
    const sideCount = bars.length - 4;
    barSummaryLabel =
      sideCount > 0
        ? `4${mainPrefix}${inputs.cornerBarDia} + ${sideCount}${mainPrefix}${inputs.mainBarDia}`
        : `4${mainPrefix}${inputs.cornerBarDia}`;
  } else {
    barSummaryLabel = `${bars.length}${mainPrefix}${inputs.mainBarDia}`;
  }

  const linkSuffix =
    inputs.shape === 'circular' && inputs.circLinkType === 'spiral' ? 'Spiral' : 'Links';
  const linkSummaryLabel = `${linkPrefix}${inputs.linkDia}-${inputs.linkSpacingCritMm}/${inputs.linkSpacingGenMm} (${linkSuffix})`;

  // Warnings & Overall Status
  const warnings: string[] = [];
  const warningsEn: string[] = [];

  if (slendernessOverMax) {
    warnings.push(
      `柱淨高 L₀ = ${L0_mm.toFixed(0)} mm 超出規範最大長細比限值 ${maxL0_mm.toFixed(0)} mm（Cl. 6.2.1.1(f)/(g) Eq. 6.47）。`
    );
    warningsEn.push(
      `Clear height L0 = ${L0_mm.toFixed(0)} mm exceeds maximum slenderness limit ${maxL0_mm.toFixed(0)} mm (Cl. 6.2.1.1(f)/(g) Eq. 6.47).`
    );
  }
  if (!rhoOk) {
    warnings.push(
      `縱筋含鋼率 ρ = ${rhoPct.toFixed(2)}% 超出 HKCP-2020 範圍 [${rhoMinPct}%, ${rhoMaxPct}%]（Cl. 9.5.1 / 9.9.2.1(a)）。`
    );
    warningsEn.push(
      `Longitudinal steel ratio rho = ${rhoPct.toFixed(2)}% is outside HKCP-2020 limits [${rhoMinPct}%, ${rhoMaxPct}%] (Cl. 9.5.1 / 9.9.2.1(a)).`
    );
  }
  if (!barSizeRatioOk) {
    warnings.push(
      `同排最小主筋直徑 ${minBarDia} mm 小於最大主筋 ${maxBarDia} mm 之 2/3（${((2 / 3) * maxBarDia).toFixed(1)} mm），違反 Cl. 9.9.2.1(a)。`
    );
    warningsEn.push(
      `Smallest bar ${minBarDia} mm < 2/3 of largest bar ${maxBarDia} mm (${((2 / 3) * maxBarDia).toFixed(1)} mm), violating Cl. 9.9.2.1(a).`
    );
  }
  if (!axialRatioLimitOk) {
    warnings.push(
      `最高軸壓比 N/(Ag·fcu) = ${maxAxialRatio.toFixed(3)} 超過 Cl. 9.9.2.2 延性臨界區分段上限 0.60，須加大截面或提高混凝土等級。`
    );
    warningsEn.push(
      `Maximum axial load ratio N/(Ag·fcu) = ${maxAxialRatio.toFixed(3)} exceeds Cl. 9.9.2.2 ductility threshold 0.60; enlarge section or concrete grade.`
    );
  }
  if (!linkDiaOk || !linkSpacingCritOk || !linkSpacingGenOk) {
    warnings.push(
      `箍筋配置未達標：臨界區要求 φ ≥ ${linkDiaMinCritMm} mm、間距 ≤ ${linkSpacingMaxCritMm} mm；一般區間距 ≤ ${linkSpacingMaxGenMm} mm（Cl. 9.5.2 / 9.9.2.2）。`
    );
    warningsEn.push(
      `Link detailing fails: critical zone requires dia >= ${linkDiaMinCritMm} mm, sv <= ${linkSpacingMaxCritMm} mm; general zone sv <= ${linkSpacingMaxGenMm} mm (Cl. 9.5.2 / 9.9.2.2).`
    );
  }
  if (governingCaseResult.dcrExact > 1.0001) {
    warnings.push(
      `主控工況「${governingCaseResult.caseName}」嚴謹雙向承載力超限（DCR = ${(governingCaseResult.dcrExact * 100).toFixed(1)}% > 100%）。`
    );
    warningsEn.push(
      `Governing case "${governingCaseResult.caseName}" exceeds exact biaxial capacity (DCR = ${(governingCaseResult.dcrExact * 100).toFixed(1)}% > 100%).`
    );
  } else if (governingCaseResult.dcrSimplified > 1.0001) {
    warnings.push(
      `主控工況「${governingCaseResult.caseName}」嚴謹法通過（${(governingCaseResult.dcrExact * 100).toFixed(1)}%），但屋宇署簡化法（Table 6.14）偏保守超限（${(governingCaseResult.dcrSimplified * 100).toFixed(1)}%）。`
    );
    warningsEn.push(
      `Governing case "${governingCaseResult.caseName}" passes exact strain-compatibility (${(governingCaseResult.dcrExact * 100).toFixed(1)}%) but exceeds conservative BD simplified method (${(governingCaseResult.dcrSimplified * 100).toFixed(1)}%).`
    );
  }
  if (governingCaseResult.forcedBiaxial) {
    warnings.push(
      `截面長寬比 ≥ 3.0 或長細比 le/h > 20，依 Cl. 6.2.1.3(d)–(e) 強制按雙向彎矩檢核。`
    );
    warningsEn.push(
      `Aspect ratio >= 3.0 or slenderness le/h > 20; biaxial bending check is mandatory per Cl. 6.2.1.3(d)-(e).`
    );
  }

  let overallStatus: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
  if (
    pool.some((c) => c.status === 'FAIL') ||
    !rhoOk ||
    !linkDiaOk ||
    !linkSpacingCritOk ||
    !linkSpacingGenOk ||
    !barSizeRatioOk
  ) {
    overallStatus = 'FAIL';
  } else if (pool.some((c) => c.status === 'WARN') || warnings.length > 0) {
    overallStatus = 'WARN';
  }

  // Build HK BD CoP Traceable Steps (focused on Active Load Case + Governing Envelope Summary)
  const ac = activeCaseResult;
  const steps: TraceableStep[] = [
    {
      stepId: 'col.section.stressblock',
      category: 'AXIAL',
      title: '混凝土高強本構與純壓極限 Nuz',
      titleEn: 'Concrete Stress Block (C30–C100) & Pure Compression Nuz',
      symbol: 'N_{uz}',
      value: Nuz_kN.toFixed(1),
      unit: 'kN',
      formulaLatex: String.raw`N_{uz} = 0.45 f_{cu} A_{nc} + 0.87 f_y A_{sc}, \quad \varepsilon_{cu} = ${inputs.fcu <= 60 ? '0.0035' : String.raw`0.0035 - 0.00006\sqrt{f_{cu}-60}`}`,
      substitutionLatex: String.raw`N_{uz} = 0.45(${inputs.fcu})(${Anc.toFixed(0)}) + 0.87(${fy})(${Asc.toFixed(0)}) = ${Nuz_kN.toFixed(1)}\text{ kN}, \quad s=${stressBlockFactor.toFixed(2)}x,\; \varepsilon_{cu}=${eps_cu.toFixed(5)}`,
      status: 'INFO',
      note: `短支撐柱純壓平台：Eq. 6.55 = ${NmaxShort_kN.toFixed(1)} kN；對稱梁支撐 Eq. 6.56 = ${NmaxSym_kN.toFixed(1)} kN；純拉極限 Nt = ${NtExact.toFixed(1)} kN。`,
      noteEn: `Short column axial caps: Eq. 6.55 = ${NmaxShort_kN.toFixed(1)} kN; symmetrical beams Eq. 6.56 = ${NmaxSym_kN.toFixed(1)} kN; pure tension Nt = ${NtExact.toFixed(1)} kN.`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        'Cl. 6.1.2.4(a) & Cl. 6.2.1.3(a)',
        79,
        'Eq. 6.50, 6.55, 6.56',
        'Fig. 3.8 & Fig. 6.1 (p. 20, 46)',
        'Applies up to C100 concrete with reduced eps_cu for fcu > 60 MPa and s = 0.90/0.80/0.72x'
      ),
    },
    {
      stepId: 'col.slenderness',
      category: 'AXIAL',
      title: '有效長度與長細比分類',
      titleEn: 'Effective Length & Slenderness Classification',
      symbol: 'l_e / h',
      value: `${ac.slenderRatioX.toFixed(2)} / ${ac.slenderRatioY.toFixed(2)}`,
      unit: ac.isSlender ? 'SLENDER' : 'SHORT',
      formulaLatex: String.raw`l_{ex} = \beta_x L_0, \quad l_{ey} = \beta_y L_0, \quad \lambda_{\text{lim}} = ${slenderLimit}\text{ (${inputs.bracing})}`,
      substitutionLatex: String.raw`l_{ex} = ${ac.betaEffX.toFixed(2)} \times ${L0.toFixed(2)} = ${ac.lexM.toFixed(2)}\text{ m } (\lambda_x=${ac.slenderRatioX.toFixed(2)}), \quad l_{ey} = ${ac.betaEffY.toFixed(2)} \times ${L0.toFixed(2)} = ${ac.leyM.toFixed(2)}\text{ m } (\lambda_y=${ac.slenderRatioY.toFixed(2)})`,
      status: ac.slendernessOverMax ? 'FAIL' : ac.isSlender ? 'WARN' : 'PASS',
      note: ac.isSlender
        ? `屬長細柱（≥ ${slenderLimit}），須計入二階撓度附加彎矩 Madd。最大允許淨高 L0,max = ${maxL0_mm.toFixed(0)} mm。`
        : `屬短柱（兩軸均 < ${slenderLimit}），無須計入長細附加彎矩，但仍須滿足最小偏心距 emin。`,
      noteEn: ac.isSlender
        ? `Slender column (>= ${slenderLimit}); second-order additional moment Madd applies. Max clear height L0,max = ${maxL0_mm.toFixed(0)} mm.`
        : `Short column (< ${slenderLimit} in both axes); no slenderness Madd required, subject to minimum eccentricity emin.`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        'Cl. 6.2.1.1(c), (e)–(g)',
        77,
        'Eq. 6.47',
        inputs.bracing === 'braced' ? 'Table 6.11 (Braced)' : 'Table 6.12 (Unbraced)'
      ),
    },
    {
      stepId: 'col.madd',
      category: 'FLEXURE',
      title: `二階附加彎矩與設計彎矩（${ac.caseName}）`,
      titleEn: `Second-Order Madd & Design Moments (${ac.caseName})`,
      symbol: 'M_{dx}, M_{dy}',
      value: `${ac.Mdx_kNm.toFixed(1)}, ${ac.Mdy_kNm.toFixed(1)}`,
      unit: 'kNm',
      formulaLatex: String.raw`a_u = \beta_a K h, \quad \beta_a = \frac{1}{2000}\left(\frac{l_e}{b'}\right)^2, \quad K = \frac{N_{uz}-N}{N_{uz}-N_{bal}} \le 1, \quad M_{\text{add}} = N a_u`,
      substitutionLatex: String.raw`M_{\text{add},x} = ${ac.MaddX_kNm.toFixed(1)}\text{ kNm }(K_x=${ac.Kx.toFixed(2)}),\; M_{\text{add},y} = ${ac.MaddY_kNm.toFixed(1)}\text{ kNm }(K_y=${ac.Ky.toFixed(2)}) \Rightarrow M_{dx}=${ac.Mdx_kNm.toFixed(1)},\; M_{dy}=${ac.Mdy_kNm.toFixed(1)}\text{ kNm}`,
      status: 'INFO',
      note: `最小偏心距 emin,x = ${ac.eminX_mm.toFixed(1)} mm、emin,y = ${ac.eminY_mm.toFixed(1)} mm（Cl. 6.2.1.2(d)）。`,
      noteEn: `Minimum eccentricities emin,x = ${ac.eminX_mm.toFixed(1)} mm, emin,y = ${ac.eminY_mm.toFixed(1)} mm (Cl. 6.2.1.2(d)).`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        'Cl. 6.2.1.2(d) & Cl. 6.2.1.3(a)–(g)',
        78,
        'Eq. 6.48 – 6.53',
        'Table 6.13 & Fig. 6.16–6.17'
      ),
    },
    {
      stepId: 'col.exact.biaxial',
      category: 'FLEXURE',
      title: `嚴謹 3D 應變協調雙向檢核（${ac.caseName}）`,
      titleEn: `Exact 3D Strain-Compatibility Check (${ac.caseName})`,
      symbol: 'DCR_{\\text{exact}}',
      value: `${(ac.dcrExact * 100).toFixed(1)}%`,
      unit: ac.dcrExact <= 1 ? 'PASS' : 'FAIL',
      formulaLatex: String.raw`N_u = \iint_{A_{cc}} \frac{0.67 f_{cu}}{\gamma_m}\,dA + \sum f_{si} A_{si}, \quad \text{DCR}_{\text{exact}} = \frac{\sqrt{M_{dx}^2 + M_{dy}^2}}{\sqrt{M_{ux,\theta}^2 + M_{uy,\theta}^2}}`,
      substitutionLatex: String.raw`M_{\text{res}} = ${ac.Mres_kNm.toFixed(1)}\text{ kNm} \;/\; M_{u,\text{res}}(N=${ac.N_kN.toFixed(0)}) = ${ac.MresCapAtN_kNm.toFixed(1)}\text{ kNm} \Rightarrow \text{DCR} = ${(ac.dcrExact * 100).toFixed(1)}\%`,
      status: ac.dcrExact <= 0.9 ? 'PASS' : ac.dcrExact <= 1.0001 ? 'WARN' : 'FAIL',
      note: `精確斜向中性軸傾角 α = ${((ac.neutralAxisAngleRad * 180) / Math.PI).toFixed(1)}°，中性軸深度 x = ${ac.neutralAxisDepthMm > 9999 ? '∞ (全壓)' : `${ac.neutralAxisDepthMm.toFixed(1)} mm`}。`,
      noteEn: `Exact inclined neutral axis angle alpha = ${((ac.neutralAxisAngleRad * 180) / Math.PI).toFixed(1)} deg, depth x = ${ac.neutralAxisDepthMm > 9999 ? 'Inf (full comp)' : `${ac.neutralAxisDepthMm.toFixed(1)} mm`}.`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        'Cl. 6.2.1.4(a) → Cl. 6.1.2.4(a)',
        83,
        undefined,
        'Fig. 3.8, Fig. 3.9 & Fig. 6.1'
      ),
    },
    {
      stepId: 'col.code.biaxial',
      category: 'FLEXURE',
      title:
        inputs.shape === 'circular'
          ? `圓形柱合彎矩檢核（${ac.caseName}）`
          : `屋宇署簡化雙向彎矩檢核（Table 6.14 · ${ac.caseName}）`,
      titleEn:
        inputs.shape === 'circular'
          ? `Circular Column Resultant Moment Check (${ac.caseName})`
          : `BD Simplified Biaxial Check (Table 6.14 · ${ac.caseName})`,
      symbol: 'DCR_{\\text{BD}}',
      value: `${(ac.dcrSimplified * 100).toFixed(1)}%`,
      unit: ac.dcrSimplified <= 1 ? 'PASS' : 'FAIL',
      formulaLatex:
        inputs.shape === 'circular'
          ? String.raw`M_{\text{res}} = \sqrt{M_{dx}^2 + M_{dy}^2} \le M_u(N)`
          : ac.governingAxis === 'x'
          ? String.raw`\frac{M_x}{h'} \ge \frac{M_y}{b'} \Rightarrow M_x' = M_x + \beta\frac{h'}{b'} M_y`
          : String.raw`\frac{M_x}{h'} < \frac{M_y}{b'} \Rightarrow M_y' = M_y + \beta\frac{b'}{h'} M_x`,
      substitutionLatex:
        inputs.shape === 'circular'
          ? String.raw`M_{\text{res}} = ${ac.Mprime_kNm.toFixed(1)}\text{ kNm} \;/\; M_u = ${ac.MuUniCap_kNm.toFixed(1)}\text{ kNm} \Rightarrow ${(ac.dcrSimplified * 100).toFixed(1)}\%`
          : String.raw`\frac{N}{bhf_{cu}}=${ac.axialRatio.toFixed(3)} \Rightarrow \beta=${ac.betaBiaxial.toFixed(3)},\; M'_{${ac.governingAxis}} = ${ac.Mprime_kNm.toFixed(1)}\text{ kNm} \;/\; M_{u,${ac.governingAxis}} = ${ac.MuUniCap_kNm.toFixed(1)}\text{ kNm}`,
      status: ac.dcrSimplified <= 1.0001 ? 'PASS' : 'WARN',
      note:
        inputs.shape === 'circular'
          ? '圓形柱截面具軸對稱性，直接以合彎矩對照單軸 N–M 曲線。'
          : `對稱矩形柱簡化法使用率 ${(ac.dcrSimplified * 100).toFixed(1)}%（對比嚴謹應變協調法 ${(ac.dcrExact * 100).toFixed(1)}%）。`,
      noteEn:
        inputs.shape === 'circular'
          ? 'Circular section is axisymmetric; resultant moment is checked directly against uniaxial N-M curve.'
          : `BD simplified method DCR ${(ac.dcrSimplified * 100).toFixed(1)}% vs exact strain-compatibility ${(ac.dcrExact * 100).toFixed(1)}%.`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        'Cl. 6.2.1.4(d)',
        83,
        ac.governingAxis === 'x' ? 'Eq. 6.57' : 'Eq. 6.58',
        'Table 6.14 & Fig. 6.18 (p. 84)'
      ),
    },
    {
      stepId: 'col.shear',
      category: 'SHEAR',
      title:
        inputs.shape === 'circular'
          ? `圓形柱抗剪與${inputs.circLinkType === 'spiral' ? '螺旋' : '圓形'}箍筋檢核`
          : '矩形柱抗剪檢核（含軸壓增強）',
      titleEn:
        inputs.shape === 'circular'
          ? `Circular Column Shear (${inputs.circLinkType === 'spiral' ? 'Spiral Eq. 6.58c' : 'Circular Links Eq. 6.58b'})`
          : 'Rectangular Column Shear Check (with Axial Enhancement)',
      symbol: 'v / v_c\'',
      value: `${ac.shear.v_MPa.toFixed(2)} / ${ac.shear.vcEnhanced_MPa.toFixed(2)}`,
      unit: 'MPa',
      formulaLatex:
        inputs.shape === 'circular'
          ? inputs.circLinkType === 'spiral'
            ? String.raw`b_v d = r^2(\tfrac{\pi}{2}+\alpha+\sin\alpha\cos\alpha), \quad A_{sv} \ge \frac{r s_v (v - v_c')}{0.87 f_{yv}(1 - 0.225 s_v/r)}`
            : String.raw`b_v d = r^2(\tfrac{\pi}{2}+\alpha+\sin\alpha\cos\alpha), \quad A_{sv} \ge \frac{2 r s_v (v - v_c')}{0.87 f_{yv}}`
          : String.raw`v = \frac{V}{b d} \le \min(0.8\sqrt{f_{cu}}, 7.0), \quad v_c' = v_c + 0.6\frac{N V h}{A_c M}`,
      substitutionLatex:
        inputs.shape === 'circular'
          ? String.raw`b_v d = ${ac.shear.bvd_mm2.toFixed(0)}\text{ mm}^2,\; v=${ac.shear.v_MPa.toFixed(2)}\text{ MPa},\; v_c'=${ac.shear.vcEnhanced_MPa.toFixed(2)}\text{ MPa},\; A_{sv,\text{prov}}=${ac.shear.AsvProv_mm2.toFixed(0)}\text{ mm}^2 \ge ${ac.shear.AsvReq_mm2.toFixed(0)}\text{ mm}^2`
          : String.raw`v=${ac.shear.v_MPa.toFixed(2)}\text{ MPa} \le v_{\max}=${ac.shear.v_max_MPa.toFixed(2)}\text{ MPa},\; v_c'=${ac.shear.vcEnhanced_MPa.toFixed(2)}\text{ MPa}${ac.shear.exemptRectCheck ? String.raw`\text{ (M/N }\le 0.6h\text{ 豁免)}` : ''}`,
      status: ac.shear.status,
      note:
        inputs.shape === 'circular'
          ? `依 Cl. 6.2.1.4(e)(iii)：sin α = 2rs/(πr) → α = ${(((ac.shear.alphaRad ?? 0) * 180) / Math.PI).toFixed(1)}°，d = ${ac.shear.d_eff_mm.toFixed(1)} mm，As 取總縱筋一半計算 Table 6.3 vc（fcu 上限 40 MPa）；並按 Cl. 6.1.2.5(k) Eq. 6.22 計入軸力修正（含 N<0 拉力折減與 Vh/M ≤ 1.0 上限，Eq. 6.23 防剪裂參考值 vc' = ${(ac.shear.vc_MPa * Math.sqrt(Math.max(0, 1 + ((ac.N_kN * 1000) / Ag) / Math.max(ac.shear.vc_MPa, 0.01)))).toFixed(2)} MPa）。`
          : ac.shear.exemptRectCheck
          ? '受壓矩形柱滿足 M/N ≤ 0.6h 且 v ≤ vmax，按 Cl. 6.2.1.4(e)(ii) 免額外抗剪配筋檢核。'
          : `已按 Cl. 6.1.2.5(k) Eq. 6.22 考慮軸力對抗剪強度之增強／拉力折減（vc = ${ac.shear.vc_MPa.toFixed(2)} → vc' = ${ac.shear.vcEnhanced_MPa.toFixed(2)} MPa）。`,
      noteEn:
        inputs.shape === 'circular'
          ? `Per Cl. 6.2.1.4(e)(iii): alpha = ${(((ac.shear.alphaRad ?? 0) * 180) / Math.PI).toFixed(1)} deg, d = ${ac.shear.d_eff_mm.toFixed(1)} mm, Table 6.3 vc uses 0.5 Asc (fcu capped at 40 MPa); Cl. 6.1.2.5(k) Eq. 6.22 includes both compression enhancement & N<0 tension reduction (Vh/M <= 1.0; Eq. 6.23 crack-control ref = ${(ac.shear.vc_MPa * Math.sqrt(Math.max(0, 1 + ((ac.N_kN * 1000) / Ag) / Math.max(ac.shear.vc_MPa, 0.01)))).toFixed(2)} MPa).`
          : ac.shear.exemptRectCheck
          ? 'Rectangular section in compression satisfies M/N <= 0.6h and v <= vmax; exempt from further shear check per Cl. 6.2.1.4(e)(ii).'
          : `Cl. 6.1.2.5(k) Eq. 6.22 axial compression enhancement / tension reduction applied (vc = ${ac.shear.vc_MPa.toFixed(2)} -> vc' = ${ac.shear.vcEnhanced_MPa.toFixed(2)} MPa).`,
      copSource: makeCopRef(
        'Section 6 — ULS Columns',
        inputs.shape === 'circular' ? 'Cl. 6.2.1.4(e)(iii)–(iv)' : 'Cl. 6.2.1.4(e)(i)–(ii) & Cl. 6.1.2.5(k)',
        inputs.shape === 'circular' ? 84 : 84,
        inputs.shape === 'circular'
          ? inputs.circLinkType === 'spiral'
            ? 'Eq. 6.58a & 6.58c'
            : 'Eq. 6.58a & 6.58b'
          : 'Eq. 6.19',
        inputs.shape === 'circular' ? 'Fig. 6.18a & Table 6.3' : 'Table 6.3'
      ),
    },
    {
      stepId: 'col.ductility.detailing',
      category: 'DETAILING',
      title: '含鋼率、軸壓比臨界區 lcr 與 2024 延性箍筋檢核',
      titleEn: 'Steel Ratio, Critical Zone lcr & Apr 2024 Ductility Confinement',
      symbol: '\\rho / l_{cr}',
      value: `${rhoPct.toFixed(2)}% / ${lcrGoverningMm.toFixed(0)}mm`,
      unit: rhoOk && linkDiaOk && linkSpacingCritOk && axialRatioLimitOk ? 'PASS' : 'CHECK',
      formulaLatex: String.raw`0.8\% \le \rho = \frac{A_{sc}}{A_g} \le ${rhoMaxPct.toFixed(1)}\%, \quad l_{cr} = \max(k\,h_{\max}, L_0/6), \quad s_{v,\text{crit}} \le \min(8\phi_{\min}, 150)`,
      substitutionLatex: String.raw`\rho = \frac{${Asc.toFixed(0)}}{${Ag.toFixed(0)}} = ${rhoPct.toFixed(2)}\%,\; \frac{N}{A_g f_{cu}} = ${maxAxialRatio.toFixed(3)},\; l_{cr} = ${lcrGoverningMm.toFixed(0)}\text{ mm},\; s_v = ${inputs.linkSpacingCritMm}/${inputs.linkSpacingGenMm}\text{ mm}`,
      status:
        rhoOk && linkDiaOk && linkSpacingCritOk && linkSpacingGenOk && barSizeRatioOk && axialRatioLimitOk
          ? 'PASS'
          : !rhoOk || !linkDiaOk || !linkSpacingCritOk || !linkSpacingGenOk || !barSizeRatioOk
          ? 'FAIL'
          : 'WARN',
      note: `含 2024 年 4 月修訂 Fig. 9.5(g)–(i) 及 Cl. 9.9.2.2(c)：矩形柱箍筋須設 ≥135° 彎鉤錨固；圓柱螺旋／圓形箍筋按 Cl. 9.5.2.3 須焊接或 ≥90° 彎鉤包覆主筋（嚴禁直搭接）。`,
      noteEn: `Includes Apr 2024 Amend. Fig. 9.5(g)-(i) & Cl. 9.9.2.2(c): >=135 deg hooks for rectangular links; circular spirals/links per Cl. 9.5.2.3 require welded/mechanical lap or >=90 deg hook around main bar (no straight lap).`,
      copSource: makeCopRef(
        'Section 9 — Detailing & Ductility',
        'Cl. 9.5.1, Cl. 9.5.2 & Cl. 9.9.2.1–9.9.2.2',
        149,
        'Apr 2024 Amend. Item 10',
        'Fig. 9.5(a)–(i) (incl. Apr 2024 g, h, i)'
      ),
    },
  ];

  return {
    shape: inputs.shape,
    Ag_mm2: Ag,
    Asc_mm2: Asc,
    rhoPct,
    hPrimeMm: hPrime,
    bPrimeMm: bPrime,
    Ec_kNmm2: Ec,
    effectiveFy: fy,
    effectiveFyv: fyv,
    eps_cu,
    stressBlockFactor,
    bars,
    barSummaryLabel,
    linkSummaryLabel,
    Nuz_kN,
    NmaxShort_kN,
    NmaxSym_kN,
    NbalX_kN: balXPt.N_kN,
    MbalX_kNm: balXPt.Mx_kNm,
    NbalY_kN: balYPt.N_kN,
    MbalY_kNm: balYPt.My_kNm,
    M0X_kNm,
    M0Y_kNm,
    Nt_kN: NtExact,
    curveNMx,
    curveNMy,
    curveNMOblique,
    biaxialSliceExact: activeSliceExact,
    biaxialSliceCode: activeSliceCode,
    surface3D,
    caseResults,
    activeCaseResult,
    governingCaseResult,
    stations,
    detailing,
    overallStatus,
    warnings,
    warningsEn,
    steps,
  };
}

// ============================================================
// HONG KONG PRACTICAL COLUMN PRESETS
// ============================================================

export const HK_COLUMN_PRESETS: Record<string, { label: string; description: string; inputs: ColumnInputs }> = {
  residential_rect: {
    label: '標準住宅矩形柱 (C45 · 500×500 · 8T25)',
    description: 'HK 常見住宅短支撐柱，附 4 組重力＋雙向風載工況包絡',
    inputs: {
      shape: 'rectangular',
      widthMm: 500,
      depthMm: 500,
      diameterMm: 600,
      clearHeightM: 3.15,
      coverMm: 40,
      bracing: 'braced',
      endCondTopX: 1,
      endCondBotX: 1,
      endCondTopY: 1,
      endCondBotY: 1,
      fcu: 45,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      nx: 3,
      ny: 3,
      mainBarDia: 25,
      useEnlargedCorners: false,
      cornerBarDia: 32,
      circBarCount: 10,
      circBarDia: 25,
      circLinkType: 'spiral',
      linkDia: 10,
      linkSpacingCritMm: 125,
      linkSpacingGenMm: 225,
      ductilityMode: true,
      iterateKFactor: true,
      activeLoadCaseId: 'LC2',
      loadCases: [
        {
          id: 'LC1',
          name: 'LC1 重力主控 (1.4G+1.6Q)',
          enabled: true,
          N_kN: 3600,
          MxTop_kNm: 85,
          MxBot_kNm: -65,
          MyTop_kNm: 55,
          MyBot_kNm: -40,
          Vx_kN: 30,
          Vy_kN: 48,
        },
        {
          id: 'LC2',
          name: 'LC2 雙向風載 (1.2G+1.2Q+1.2W)',
          enabled: true,
          N_kN: 2450,
          MxTop_kNm: 210,
          MxBot_kNm: -175,
          MyTop_kNm: 145,
          MyBot_kNm: -115,
          Vx_kN: 82,
          Vy_kN: 122,
        },
        {
          id: 'LC3',
          name: 'LC3 X向強風 (1.0G+1.4Wx)',
          enabled: true,
          N_kN: 1350,
          MxTop_kNm: 265,
          MxBot_kNm: -210,
          MyTop_kNm: 55,
          MyBot_kNm: -45,
          Vx_kN: 32,
          Vy_kN: 150,
        },
        {
          id: 'LC4',
          name: 'LC4 逆風低軸力 (1.0G+1.4Wy)',
          enabled: true,
          N_kN: 950,
          MxTop_kNm: -95,
          MxBot_kNm: 75,
          MyTop_kNm: -215,
          MyBot_kNm: 180,
          Vx_kN: 125,
          Vy_kN: 55,
        },
      ],
    },
  },
  highrise_c80: {
    label: '高層塔樓高強雙向柱 (C80 · 800×600 · 四角T40)',
    description: '高強混凝土 C80 (εcu=0.00323, s=0.72x) 配四角加大筋與雙向風載',
    inputs: {
      shape: 'rectangular',
      widthMm: 600,
      depthMm: 800,
      diameterMm: 750,
      clearHeightM: 3.5,
      coverMm: 40,
      bracing: 'braced',
      endCondTopX: 1,
      endCondBotX: 1,
      endCondTopY: 1,
      endCondBotY: 1,
      fcu: 80,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      nx: 4,
      ny: 5,
      mainBarDia: 32,
      useEnlargedCorners: true,
      cornerBarDia: 40,
      circBarCount: 16,
      circBarDia: 32,
      circLinkType: 'circular-links',
      linkDia: 12,
      linkSpacingCritMm: 125,
      linkSpacingGenMm: 250,
      ductilityMode: true,
      iterateKFactor: true,
      activeLoadCaseId: 'LC2',
      loadCases: [
        {
          id: 'LC1',
          name: 'LC1 重力極值 (1.4G+1.6Q)',
          enabled: true,
          N_kN: 16200,
          MxTop_kNm: 380,
          MxBot_kNm: -290,
          MyTop_kNm: 240,
          MyBot_kNm: -190,
          Vx_kN: 120,
          Vy_kN: 190,
        },
        {
          id: 'LC2',
          name: 'LC2 颱風斜向組合',
          enabled: true,
          N_kN: 11800,
          MxTop_kNm: 1180,
          MxBot_kNm: -980,
          MyTop_kNm: 760,
          MyBot_kNm: -620,
          Vx_kN: 390,
          Vy_kN: 615,
        },
        {
          id: 'LC3',
          name: 'LC3 拔力檢核 (1.0G+1.4W)',
          enabled: true,
          N_kN: 4200,
          MxTop_kNm: 1450,
          MxBot_kNm: -1120,
          MyTop_kNm: 580,
          MyBot_kNm: -450,
          Vx_kN: 295,
          Vy_kN: 730,
        },
      ],
    },
  },
  slender_lobby: {
    label: '大堂雙層高長細柱 (C45 · 400×400 · L₀=6.5m)',
    description: '長細比 le/h > 15，展示 P–Δ 附加彎矩 Madd 與 K 迭代修正',
    inputs: {
      shape: 'rectangular',
      widthMm: 400,
      depthMm: 400,
      diameterMm: 500,
      clearHeightM: 6.5,
      coverMm: 35,
      bracing: 'braced',
      endCondTopX: 2,
      endCondBotX: 2,
      endCondTopY: 2,
      endCondBotY: 2,
      fcu: 45,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      nx: 3,
      ny: 3,
      mainBarDia: 25,
      useEnlargedCorners: false,
      cornerBarDia: 32,
      circBarCount: 8,
      circBarDia: 25,
      circLinkType: 'circular-links',
      linkDia: 10,
      linkSpacingCritMm: 125,
      linkSpacingGenMm: 225,
      ductilityMode: true,
      iterateKFactor: true,
      activeLoadCaseId: 'LC1',
      loadCases: [
        {
          id: 'LC1',
          name: 'LC1 單曲率長細偏壓',
          enabled: true,
          N_kN: 1850,
          MxTop_kNm: 95,
          MxBot_kNm: 75,
          MyTop_kNm: 60,
          MyBot_kNm: 45,
          Vx_kN: 18,
          Vy_kN: 26,
        },
        {
          id: 'LC2',
          name: 'LC2 雙曲率風載',
          enabled: true,
          N_kN: 1400,
          MxTop_kNm: 145,
          MxBot_kNm: -120,
          MyTop_kNm: 85,
          MyBot_kNm: -70,
          Vx_kN: 24,
          Vy_kN: 41,
        },
      ],
    },
  },
  circular_pier: {
    label: '圓形柱連螺旋箍筋 (C50 · Ø600 · 12T25 Spiral)',
    description: '圓形截面連螺旋箍筋，含 HKCP-2020 Eq. 6.58a & 6.58c 圓柱抗剪',
    inputs: {
      shape: 'circular',
      widthMm: 600,
      depthMm: 600,
      diameterMm: 600,
      clearHeightM: 4.2,
      coverMm: 40,
      bracing: 'braced',
      endCondTopX: 1,
      endCondBotX: 1,
      endCondTopY: 1,
      endCondBotY: 1,
      fcu: 50,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      nx: 3,
      ny: 3,
      mainBarDia: 25,
      useEnlargedCorners: false,
      cornerBarDia: 32,
      circBarCount: 12,
      circBarDia: 25,
      circLinkType: 'spiral',
      linkDia: 10,
      linkSpacingCritMm: 100,
      linkSpacingGenMm: 200,
      ductilityMode: true,
      iterateKFactor: true,
      activeLoadCaseId: 'LC2',
      loadCases: [
        {
          id: 'LC1',
          name: 'LC1 重力極值 (1.4G+1.6Q)',
          enabled: true,
          N_kN: 4800,
          MxTop_kNm: 140,
          MxBot_kNm: -110,
          MyTop_kNm: 95,
          MyBot_kNm: -80,
          Vx_kN: 42,
          Vy_kN: 60,
        },
        {
          id: 'LC2',
          name: 'LC2 橫向剪彎工況 (Eq. 6.58c)',
          enabled: true,
          N_kN: 3100,
          MxTop_kNm: 320,
          MxBot_kNm: -260,
          MyTop_kNm: 225,
          MyBot_kNm: -185,
          Vx_kN: 165,
          Vy_kN: 240,
        },
        {
          id: 'LC3',
          name: 'LC3 低軸力大彎矩',
          enabled: true,
          N_kN: 1100,
          MxTop_kNm: 380,
          MxBot_kNm: -310,
          MyTop_kNm: -195,
          MyBot_kNm: 160,
          Vx_kN: 85,
          Vy_kN: 165,
        },
      ],
    },
  },
};
