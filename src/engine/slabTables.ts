import type { TwoWayCaseId } from '../types/slab';

/**
 * Ratio grid used across HKCP-2020 Tables 6.5, 6.6 and 6.7 (p. 54-59).
 */
export const RATIO_GRID = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2.0] as const;

export function interpOnGrid(ratio: number, values: readonly number[]): number {
  const r = Math.max(RATIO_GRID[0], Math.min(RATIO_GRID[RATIO_GRID.length - 1], ratio));
  for (let i = 0; i < RATIO_GRID.length - 1; i++) {
    const r0 = RATIO_GRID[i];
    const r1 = RATIO_GRID[i + 1];
    if (r >= r0 && r <= r1) {
      const t = (r - r0) / (r1 - r0);
      return values[i] + t * (values[i + 1] - values[i]);
    }
  }
  return values[values.length - 1];
}

/**
 * HKCP-2020 Table 6.4 (p. 53) — Ultimate bending moment and shear forces
 * in one-way continuous slabs and simplified flat slabs (with 20% redistribution).
 */
export const TABLE_6_4 = {
  outerSupportMomentCoeff: 0.0,
  endSpanMidMomentCoeff: 0.086,
  firstIntSupportMomentCoeff: -0.086,
  intSpanMidMomentCoeff: 0.063,
  intSupportMomentCoeff: -0.063,
  outerSupportShearCoeff: 0.4,
  firstIntSupportShearCoeff: 0.6,
  intSupportShearCoeff: 0.5,
} as const;

/**
 * HKCP-2020 Cl. 6.1.3.3(b) Table 6.5 & Eq. 6.26-6.27 (p. 54):
 * Simply supported two-way slabs without corner torsion restraint.
 */
export function lookupTable65Alpha(lyOverLx: number): { alphaSx: number; alphaSy: number } {
  const r = Math.max(1.0, Math.min(2.0, lyOverLx));
  const r4 = Math.pow(r, 4);
  const r2 = r * r;
  return {
    alphaSx: r4 / (8 * (1 + r4)), // Eq. 6.26
    alphaSy: r2 / (8 * (1 + r4)), // Eq. 6.27
  };
}

export interface Table66CaseEntry {
  id: Exclude<TwoWayCaseId, 'table65_simply_supported'>;
  labelZh: string;
  labelEn: string;
  /** Number of discontinuous edges (0..4) */
  numDiscEdges: number;
  /** Edge continuity booleans for 2D/3D diagram display [top(Y+), bottom(Y-), left(X-), right(X+)] */
  contTop: boolean;    // Long edge 1 (parallel to ly -> short span lx moment over this edge)
  contBottom: boolean; // Long edge 2
  contLeft: boolean;   // Short edge 1 (parallel to lx -> long span ly moment over this edge)
  contRight: boolean;  // Short edge 2
  betaSxNeg: readonly number[] | null;
  betaSxPos: readonly number[];
  betaSyNeg: number;
  betaSyPos: number;
  /** Table 6.7 shear coefficients (p. 59) */
  betaVxCont: readonly number[] | null;
  betaVxDisc: readonly number[] | null;
  betaVyCont: number;
  betaVyDisc: number;
}

/**
 * Verbatim HKCP-2020 Table 6.6 (p. 55) & Table 6.7 (p. 59) for all 9 restrained panel cases.
 */
export const TABLE_6_6_AND_6_7: Record<
  Exclude<TwoWayCaseId, 'table65_simply_supported'>,
  Table66CaseEntry
> = {
  case1_interior: {
    id: 'case1_interior',
    labelZh: 'Case 1: 四邊連續（內部板格）',
    labelEn: 'Case 1: Four edges continuous (Interior)',
    numDiscEdges: 0,
    contTop: true,
    contBottom: true,
    contLeft: true,
    contRight: true,
    betaSxNeg: [0.031, 0.037, 0.042, 0.046, 0.050, 0.053, 0.059, 0.063],
    betaSxPos: [0.024, 0.028, 0.032, 0.035, 0.037, 0.040, 0.044, 0.048],
    betaSyNeg: 0.032,
    betaSyPos: 0.024,
    betaVxCont: [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50],
    betaVxDisc: null,
    betaVyCont: 0.33,
    betaVyDisc: 0,
  },
  case2_one_short_disc: {
    id: 'case2_one_short_disc',
    labelZh: 'Case 2: 一條短邊不連續',
    labelEn: 'Case 2: One short edge discontinuous',
    numDiscEdges: 1,
    contTop: true,
    contBottom: true,
    contLeft: true,
    contRight: false,
    betaSxNeg: [0.039, 0.044, 0.048, 0.052, 0.055, 0.058, 0.063, 0.067],
    betaSxPos: [0.029, 0.033, 0.036, 0.039, 0.041, 0.043, 0.047, 0.050],
    betaSyNeg: 0.037,
    betaSyPos: 0.028,
    betaVxCont: [0.36, 0.39, 0.42, 0.44, 0.45, 0.47, 0.50, 0.52],
    betaVxDisc: null,
    betaVyCont: 0.36,
    betaVyDisc: 0.24,
  },
  case3_one_long_disc: {
    id: 'case3_one_long_disc',
    labelZh: 'Case 3: 一條長邊不連續',
    labelEn: 'Case 3: One long edge discontinuous',
    numDiscEdges: 1,
    contTop: false,
    contBottom: true,
    contLeft: true,
    contRight: true,
    betaSxNeg: [0.039, 0.049, 0.056, 0.062, 0.068, 0.073, 0.082, 0.089],
    betaSxPos: [0.030, 0.036, 0.042, 0.047, 0.051, 0.055, 0.062, 0.067],
    betaSyNeg: 0.037,
    betaSyPos: 0.028,
    betaVxCont: [0.36, 0.40, 0.44, 0.47, 0.49, 0.51, 0.55, 0.59],
    betaVxDisc: [0.24, 0.27, 0.29, 0.31, 0.32, 0.34, 0.36, 0.38],
    betaVyCont: 0.36,
    betaVyDisc: 0,
  },
  case4_two_adj_disc: {
    id: 'case4_two_adj_disc',
    labelZh: 'Case 4: 兩條相鄰邊不連續（角板格）',
    labelEn: 'Case 4: Two adjacent edges discontinuous',
    numDiscEdges: 2,
    contTop: false,
    contBottom: true,
    contLeft: true,
    contRight: false,
    betaSxNeg: [0.047, 0.056, 0.063, 0.069, 0.074, 0.078, 0.087, 0.093],
    betaSxPos: [0.036, 0.042, 0.047, 0.051, 0.055, 0.059, 0.065, 0.070],
    betaSyNeg: 0.045,
    betaSyPos: 0.034,
    betaVxCont: [0.40, 0.44, 0.47, 0.50, 0.52, 0.54, 0.57, 0.60],
    betaVxDisc: [0.26, 0.29, 0.31, 0.33, 0.34, 0.35, 0.38, 0.40],
    betaVyCont: 0.40,
    betaVyDisc: 0.26,
  },
  case5_two_short_disc: {
    id: 'case5_two_short_disc',
    labelZh: 'Case 5: 兩條短邊不連續',
    labelEn: 'Case 5: Two short edges discontinuous',
    numDiscEdges: 2,
    contTop: true,
    contBottom: true,
    contLeft: false,
    contRight: false,
    betaSxNeg: [0.046, 0.050, 0.054, 0.057, 0.060, 0.062, 0.067, 0.070],
    betaSxPos: [0.034, 0.038, 0.040, 0.043, 0.045, 0.047, 0.050, 0.053],
    betaSyNeg: 0,
    betaSyPos: 0.034,
    betaVxCont: [0.40, 0.43, 0.45, 0.47, 0.48, 0.49, 0.52, 0.54],
    betaVxDisc: null,
    betaVyCont: 0,
    betaVyDisc: 0.26,
  },
  case6_two_long_disc: {
    id: 'case6_two_long_disc',
    labelZh: 'Case 6: 兩條長邊不連續',
    labelEn: 'Case 6: Two long edges discontinuous',
    numDiscEdges: 2,
    contTop: false,
    contBottom: false,
    contLeft: true,
    contRight: true,
    betaSxNeg: null,
    betaSxPos: [0.034, 0.046, 0.056, 0.065, 0.072, 0.078, 0.091, 0.100],
    betaSyNeg: 0.045,
    betaSyPos: 0.034,
    betaVxCont: null,
    betaVxDisc: [0.26, 0.30, 0.33, 0.36, 0.38, 0.40, 0.44, 0.47],
    betaVyCont: 0.40,
    betaVyDisc: 0,
  },
  case7_three_disc_one_long_cont: {
    id: 'case7_three_disc_one_long_cont',
    labelZh: 'Case 7: 三邊不連續（僅一條長邊連續）',
    labelEn: 'Case 7: Three edges discontinuous (1 long cont.)',
    numDiscEdges: 3,
    contTop: false,
    contBottom: true,
    contLeft: false,
    contRight: false,
    betaSxNeg: [0.057, 0.065, 0.071, 0.076, 0.081, 0.084, 0.092, 0.098],
    betaSxPos: [0.043, 0.048, 0.053, 0.057, 0.060, 0.063, 0.069, 0.074],
    betaSyNeg: 0,
    betaSyPos: 0.044,
    betaVxCont: [0.45, 0.48, 0.51, 0.53, 0.55, 0.57, 0.60, 0.63],
    betaVxDisc: [0.30, 0.32, 0.34, 0.35, 0.36, 0.37, 0.39, 0.41],
    betaVyCont: 0,
    betaVyDisc: 0.29,
  },
  case8_three_disc_one_short_cont: {
    id: 'case8_three_disc_one_short_cont',
    labelZh: 'Case 8: 三邊不連續（僅一條短邊連續）',
    labelEn: 'Case 8: Three edges discontinuous (1 short cont.)',
    numDiscEdges: 3,
    contTop: false,
    contBottom: false,
    contLeft: true,
    contRight: false,
    betaSxNeg: null,
    betaSxPos: [0.042, 0.054, 0.063, 0.071, 0.078, 0.084, 0.096, 0.105],
    betaSyNeg: 0.058,
    betaSyPos: 0.044,
    betaVxCont: null,
    betaVxDisc: [0.29, 0.33, 0.36, 0.38, 0.40, 0.42, 0.45, 0.48],
    betaVyCont: 0.45,
    betaVyDisc: 0.30,
  },
  case9_four_disc_restrained: {
    id: 'case9_four_disc_restrained',
    labelZh: 'Case 9: 四邊不連續（角部抗扭約束）',
    labelEn: 'Case 9: Four edges discontinuous (restrained)',
    numDiscEdges: 4,
    contTop: false,
    contBottom: false,
    contLeft: false,
    contRight: false,
    betaSxNeg: null,
    betaSxPos: [0.055, 0.065, 0.074, 0.081, 0.087, 0.092, 0.103, 0.111],
    betaSyNeg: 0,
    betaSyPos: 0.056,
    betaVxCont: null,
    betaVxDisc: [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50],
    betaVyCont: 0,
    betaVyDisc: 0.33,
  },
};

/**
 * HKCP-2020 Cl. 6.1.5.2(c) Table 6.10 (p. 67):
 * Division of design moments in panels of flat slabs.
 */
export const TABLE_6_10_FLAT_SLAB = {
  negColumnStripPct: 75,
  negMiddleStripPct: 25,
  posColumnStripPct: 55,
  posMiddleStripPct: 45,
} as const;

/**
 * HKCP-2020 Cl. 7.3.4.2 Table 7.3 (p. 107):
 * Basic span/effective depth ratio for solid slabs and flanged/waffle slabs.
 */
export function lookupTable73BasicRatio(
  support: 'cantilever' | 'simply-supported' | 'end-span' | 'continuous',
  bwOverB = 1.0
): number {
  const solidMap = {
    cantilever: 7.0,
    'simply-supported': 20.0,
    'end-span': 23.0,
    continuous: 26.0,
  };
  const flangedMap = {
    cantilever: 5.5,
    'simply-supported': 16.0,
    'end-span': 18.5,
    continuous: 21.0,
  };
  const solid = solidMap[support];
  const flanged = flangedMap[support];
  if (bwOverB >= 1.0) return solid;
  if (bwOverB <= 0.3) return flanged;
  const t = (bwOverB - 0.3) / (1.0 - 0.3);
  return flanged + t * (solid - flanged);
}

/**
 * HKCP-2020 Table 7.4 (p. 108) tension reinforcement deflection modification factor.
 */
export function calcTable74TensionFactor(M_kNmPerM: number, b_mm: number, d_mm: number, fs_MPa: number): number {
  const mOverBd2 = (Math.abs(M_kNmPerM) * 1e6) / Math.max(1, b_mm * d_mm * d_mm);
  const raw = 0.55 + (477 - fs_MPa) / (120 * (0.9 + mOverBd2));
  return Math.max(0.55, Math.min(2.0, raw));
}

/**
 * HKCP-2020 Table 7.5 (p. 108) compression reinforcement deflection modification factor.
 */
export function calcTable75CompFactor(AsPrime_mm2: number, b_mm: number, d_mm: number): number {
  const pct = Math.min(3.0, Math.max(0, (100 * AsPrime_mm2) / Math.max(1, b_mm * d_mm)));
  return 1 + pct / (3 + pct);
}

/**
 * HKCP-2020 Table 6.2 Note 2: minimum shear reinforcement resistance vr (N/mm2).
 */
export function calcHkVr(fcu: number): number {
  if (fcu <= 40) return 0.4;
  return 0.4 * Math.pow(Math.min(fcu, 80) / 40, 2 / 3);
}

/**
 * HKCP-2020 Table 9.1 Note 2 & Cl. 9.3.1.1(a): alpha_min = max(40 * fcu^(2/3) / fy, 1.0).
 */
export function calcHkAlphaMin(fcu: number, fy: number): number {
  return Math.max(1.0, (40 * Math.pow(fcu, 2 / 3)) / fy);
}
