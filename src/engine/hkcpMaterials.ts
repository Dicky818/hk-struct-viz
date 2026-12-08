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

/** @deprecated Retained only for unaudited slab branches (two-way, flat/punching and waffle).
 * This legacy approximation caps fcu at 40 and uses the old depth-floor selection.
 * It does NOT reproduce BD Concrete 2013 (2020 Ed.) Table 6.3 Notes 2–3,
 * printed p.49 / PDF p.63. Do not use for any newly verified design check.
 * Preserve legacy outputs here until each branch verifies its own effective steel/section.
 */
export function calcTable63Vc(
  fcu: number,
  As_mm2: number,
  bvd_mm2: number,
  d_mm: number,
  hasShearLinks = true
): number {
  const fcuEff = Math.min(fcu, 40);
  const rhoPct = Math.min(3.0, Math.max(0.15, (100 * As_mm2) / Math.max(bvd_mm2, 1)));
  const sizeFloor = hasShearLinks ? 0.67 : 1.0;
  const depthFactor = Math.max(sizeFloor, Math.pow(400 / Math.max(d_mm, 50), 0.25));
  return (0.79 / 1.25) * Math.pow(rhoPct, 1 / 3) * depthFactor * Math.pow(fcuEff / 25, 1 / 3);
}
