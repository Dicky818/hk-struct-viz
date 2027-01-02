import { describe, expect, it } from 'vitest';
import katex from 'katex';
import {
  calcBondAnchorageLap,
  calcDirectCrackWidth,
  checkDurabilityCover,
  evaluateBeamDetailingAndServiceability,
} from '../hkcpDetailing';

describe('HK BD CoP 2013 Table 4.2 Durability Cover (PolyU Lecture 7)', () => {
  it('matches official Table 4.2 cover & minimum concrete grade across Conditions 1–5', () => {
    const c1OtherC35 = checkDurabilityCover({
      exposure: 1,
      memberClass: 'other',
      fcu: 35,
      providedCoverMm: 30,
      mainBarDiaMm: 25,
      linkDiaMm: 10,
    });
    expect(c1OtherC35.minDurabilityCoverMm).toBe(30);
    expect(c1OtherC35.status).toBe('PASS');

    const c1SlabC35 = checkDurabilityCover({
      exposure: 1,
      memberClass: 'slab',
      fcu: 35,
      providedCoverMm: 25,
      mainBarDiaMm: 12,
    });
    expect(c1SlabC35.minDurabilityCoverMm).toBe(25);
    expect(c1SlabC35.status).toBe('PASS');

    // Condition 3 (Severe) requires >= C40 (50 mm)
    const c3FailGrade = checkDurabilityCover({
      exposure: 3,
      memberClass: 'other',
      fcu: 35,
      providedCoverMm: 50,
      mainBarDiaMm: 20,
      linkDiaMm: 10,
    });
    expect(c3FailGrade.gradeAdequate).toBe(false);
    expect(c3FailGrade.status).toBe('FAIL');

    // Condition 4 (Very Severe) with C50 requires 55 mm; C60 (>=C55) requires 50 mm
    const c4C50 = checkDurabilityCover({
      exposure: 4,
      memberClass: 'other',
      fcu: 50,
      providedCoverMm: 50,
      mainBarDiaMm: 25,
      linkDiaMm: 10,
    });
    expect(c4C50.minDurabilityCoverMm).toBe(55);
    expect(c4C50.status).toBe('FAIL');

    const c4C60 = checkDurabilityCover({
      exposure: 4,
      memberClass: 'other',
      fcu: 60,
      providedCoverMm: 50,
      mainBarDiaMm: 25,
      linkDiaMm: 10,
    });
    expect(c4C60.minDurabilityCoverMm).toBe(50);
    expect(c4C60.status).toBe('PASS');

    // Condition 5 (Abrasive) always surfaces WARN for site abrasion allowance
    const c5 = checkDurabilityCover({
      exposure: 5,
      memberClass: 'other',
      fcu: 45,
      providedCoverMm: 45,
      mainBarDiaMm: 20,
      linkDiaMm: 10,
    });
    expect(c5.status).toBe('WARN');
  });
});

describe('HK BD CoP 2013 Section 8 Bond, Anchorage & Lap Lengths (PolyU Lecture 5)', () => {
  it('computes Table 8.3 bond stress (fcu capped at 60 MPa) and Table 8.4 anchorage/lap lengths', () => {
    // C35 Grade 500B T25: beta_t = 0.50 -> f_bu = 0.5 * sqrt(35) = 2.95804 MPa
    // K_A,t = 0.87 * 500 / (4 * 2.95804) = 36.764 -> L_anc = 919.1 -> 920 mm
    const c35T25 = calcBondAnchorageLap({
      fcu: 35,
      steelGrade: '500B',
      barDiaMm: 25,
      lapCondition: 'standard',
    });
    expect(c35T25.fbuTensionMPa).toBeCloseTo(0.5 * Math.sqrt(35), 6);
    expect(c35T25.kATension).toBeCloseTo(36.764, 2);
    expect(c35T25.tensionAnchorageMm).toBe(920);
    expect(c35T25.tensionLapMm).toBe(920);
    expect(c35T25.compressionAnchorageMm).toBe(730);
    expect(c35T25.compressionLapMm).toBe(915);
    expect(c35T25.simpleSupportEndAnchorageMm).toBe(300);

    // Top-and-corner lap multiplier = 2.0x
    const topCorner = calcBondAnchorageLap({
      fcu: 35,
      steelGrade: '500B',
      barDiaMm: 25,
      lapCondition: 'top-and-corner',
    });
    expect(topCorner.tensionLapFactor).toBe(2.0);
    expect(topCorner.tensionLapMm).toBe(1840);

    // High-strength C80 caps fcu at 60 MPa for bond stress
    const c60 = calcBondAnchorageLap({ fcu: 60, steelGrade: '500B', barDiaMm: 20 });
    const c80 = calcBondAnchorageLap({ fcu: 80, steelGrade: '500B', barDiaMm: 20 });
    expect(c80.fcuCapped).toBe(60);
    expect(c80.fbuTensionMPa).toBeCloseTo(c60.fbuTensionMPa, 10);
    expect(c80.tensionAnchorageMm).toBe(c60.tensionAnchorageMm);

    // Minimum lap floor max(15*phi, 300 mm) applies for small bars
    const smallBar = calcBondAnchorageLap({ fcu: 60, steelGrade: '250', barDiaMm: 10 });
    expect(smallBar.minLapFloorMm).toBe(300);
    expect(smallBar.tensionLapMm).toBeGreaterThanOrEqual(300);
  });
});

describe('HK BD CoP 2013 Cl. 7.2 Direct Surface Crack Width Eq. 7.1–7.2(a) (PolyU Lecture 7)', () => {
  it('computes cracked elastic section, tension-stiffening strain eps_m, and Eq. 7.1 w_k vs Table 7.1', () => {
    const res = calcDirectCrackWidth({
      bwMm: 300,
      hMm: 600,
      dMm: 542.5,
      coverMm: 35,
      linkDiaMm: 10,
      barDiaMm: 25,
      barCount: 3,
      asProvMm2: 1472.62,
      fcu: 35,
      fy: 500,
      momentSlsKNm: 150,
      exposure: 1,
    });
    expect(res.valid).toBe(true);
    expect(res.crackLimitMm).toBe(0.3);
    expect(res.neutralAxisXMm).toBeGreaterThan(150);
    expect(res.neutralAxisXMm).toBeLessThan(300);
    expect(res.steelStressFsMPa).toBeGreaterThan(150);
    expect(res.steelStressFsMPa).toBeLessThan(300);
    expect(res.epsM).toBeGreaterThan(0);
    expect(res.epsM).toBeLessThan(res.eps1);
    expect(res.crackWidthMm).toBeGreaterThan(0.05);
    expect(res.crackWidthMm).toBeLessThan(0.3);
    expect(res.status).toBe('PASS');

    // Water-retaining exposure tightens Table 7.1 limit to 0.2 mm
    const waterRetaining = calcDirectCrackWidth({
      bwMm: 300,
      hMm: 600,
      dMm: 542.5,
      coverMm: 35,
      linkDiaMm: 10,
      barDiaMm: 25,
      barCount: 3,
      asProvMm2: 1472.62,
      fcu: 35,
      fy: 500,
      momentSlsKNm: 220,
      exposure: 'water-retaining',
    });
    expect(waterRetaining.crackLimitMm).toBe(0.2);
    expect(waterRetaining.status).toBe('FAIL');
  });

  it('emits 3 valid KaTeX traceable steps for Beam workspace integration', () => {
    const bundle = evaluateBeamDetailingAndServiceability({
      bwMm: 300,
      hMm: 600,
      dMm: 542.5,
      coverMm: 35,
      linkDiaMm: 10,
      mainBarDiaMm: 25,
      barCount: 3,
      asProvMm2: 1472.62,
      fcu: 35,
      steelGrade: '500B',
      momentSlsKNm: 150,
      exposure: 2,
      lapCondition: 'top',
    });
    expect(bundle.steps).toHaveLength(3);
    for (const s of bundle.steps) {
      expect(() => katex.renderToString(s.formulaLatex, { throwOnError: true })).not.toThrow();
      expect(() => katex.renderToString(s.substitutionLatex, { throwOnError: true })).not.toThrow();
    }
  });
});
