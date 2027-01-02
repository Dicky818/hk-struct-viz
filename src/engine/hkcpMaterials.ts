import type { ConcreteGrade, CopSourceRef, HkBarDia, SteelGrade } from '../types/structural';

export const COP_CONCRETE_2013 = {
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
};

/**
 * Full Hong Kong CS2:2012 / HKCP-2020 (Cl. 3.2.1) nominal bar diameters (mm).
 */
export const HKCP_BAR_SIZES: HkBarDia[] = [6, 8, 10, 12, 16, 20, 25, 32, 40, 50];

/**
 * Column longitudinal bar diameters (HKCP-2020 Cl. 9.5.1: minimum 12 mm).
 */
export const COLUMN_MAIN_BAR_SIZES: HkBarDia[] = [12, 16, 20, 25, 32, 40, 50];

/**
 * Practical column transverse link / spiral diameters (HKCP-2020 Cl. 9.5.2.1 & 9.9.2.2).
 */
export const COLUMN_LINK_SIZES: HkBarDia[] = [6, 8, 10, 12, 16, 20];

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

export function makeCopRef(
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
 * HK BD CoP Concrete 2013 Fig. 3.8 (p. 20) & Fig. 6.1 (p. 46):
 * Ultimate compressive concrete strain eps_cu:
 *   fcu <= 60 MPa: 0.0035
 *   60 < fcu <= 100 MPa: 0.0035 - 0.00006 * sqrt(fcu - 60)
 */
export function concreteUltimateStrain(fcu: number): number {
  if (fcu <= 60) return 0.0035;
  return 0.0035 - 0.00006 * Math.sqrt(Math.max(0, fcu - 60));
}

/**
 * HK BD CoP Concrete 2013 Fig. 6.1 (p. 46):
 * Simplified rectangular stress block depth ratio s / x:
 *   fcu <= 45 MPa: 0.90
 *   45 < fcu <= 70 MPa: 0.80
 *   70 < fcu <= 100 MPa: 0.72
 */
export function stressBlockDepthFactor(fcu: number): number {
  if (fcu <= 45) return 0.9;
  if (fcu <= 70) return 0.8;
  return 0.72;
}

/**
 * HK BD CoP Concrete 2013 Fig. 6.1 (p. 46):
 * Simplified rectangular concrete stress block intensity = 0.67 * fcu / gamma_m (gamma_m = 1.5).
 */
export function stressBlockStressMPa(fcu: number): number {
  return (0.67 * fcu) / 1.5;
}

export interface Table63VcBreakdown {
  rhoRawPct: number;
  rhoEffPct: number;
  depthRaw: number;
  depthFloor: 1 | 0.67;
  depthFactor: number;
  fcuEff: number;
  strengthFactor: number;
  vcMPa: number;
}

/**
 * Canonical HK BD CoP Concrete 2013 (2020 Ed.) Table 6.3 Notes 1–3 (printed p.49 / PDF p.63).
 * Single source of truth for concrete design shear stress vc across all 7 RC element solvers:
 *  - rhoPct clamped to [0.15, 3.0]
 *  - depth factor (400/d)^0.25 floored at 1.0 ONLY with qualifying minimum links, else 0.67
 *  - strength multiplier (fcu/25)^(1/3) applied above C25 and capped at C80 (Note 3)
 * Callers are responsible for validating positive finite geometry before invoking.
 */
export function evaluateTable63Vc(params: {
  rhoPct: number;
  dMm: number;
  fcu: number;
  hasMinShearLinks: boolean;
  /** Preserve multiply-before-divide IEEE-754 order where pre-sealed exact-equality fixtures require 0-ULP parity. */
  divideAfterBase?: boolean;
}): Table63VcBreakdown {
  const { rhoPct: rhoRawPct, dMm, fcu, hasMinShearLinks, divideAfterBase = false } = params;
  const rhoEffPct = Math.min(3.0, Math.max(0.15, rhoRawPct));
  const depthRaw = Math.pow(400 / dMm, 0.25);
  const depthFloor: 1 | 0.67 = hasMinShearLinks ? 1 : 0.67;
  const depthFactor = Math.max(depthFloor, depthRaw);
  const fcuEff = Math.min(Math.max(fcu, 25), 80);
  const strengthFactor = fcuEff > 25 ? Math.pow(fcuEff / 25, 1 / 3) : 1;
  const vcMPa = divideAfterBase
    ? ((0.79 * Math.pow(rhoEffPct, 1 / 3) * depthFactor) / 1.25) * strengthFactor
    : (0.79 / 1.25) * Math.pow(rhoEffPct, 1 / 3) * depthFactor * strengthFactor;
  return {
    rhoRawPct,
    rhoEffPct,
    depthRaw,
    depthFloor,
    depthFactor,
    fcuEff,
    strengthFactor,
    vcMPa,
  };
}

/** Conditional Table 6.3 arithmetic, printed p.49 / PDF p.63.
 * W2 repairs cap80 and the no-links/minimum-links depth floors. Caller models
 * (effective provided steel, section/direction, anchorage and actual minimum
 * links) remain under D2-SLAB-01 engineering reliance hold. Legacy rho/depth
 * clamps are retained here, NOT evidence that invalid geometry is acceptable.
 */
export function calcTable63Vc(
  fcu: number,
  As_mm2: number,
  bvd_mm2: number,
  d_mm: number,
  hasShearLinks = false
): number {
  return evaluateTable63Vc({
    rhoPct: (100 * As_mm2) / Math.max(bvd_mm2, 1),
    dMm: Math.max(d_mm, 50),
    fcu,
    hasMinShearLinks: hasShearLinks,
  }).vcMPa;
}
