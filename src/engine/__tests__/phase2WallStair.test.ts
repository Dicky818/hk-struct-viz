import { describe, expect, it } from 'vitest';
import { DEFAULT_WALL } from '../wallSolver';
import { DEFAULT_WALL_BARS } from '../wallDetailing';
import {
  analyzeWallDesign,
  computeWallInPlaneMomentCapacity,
  createDefaultWallLoadCases,
  DEFAULT_WALL_DESIGN_OPTIONS,
} from '../wallCapacity';
import { DEFAULT_STAIR } from '../stairSolver';
import { analyzeStairDesign, DEFAULT_STAIR_DESIGN_OPTIONS } from '../stairDesign';

describe('Phase 2 (v0.13.0): Wall HKCP-2020 Cl. 6.2.2 Capacity & Envelope', () => {
  it('matches independent Python hand calculations for DEFAULT_WALL + C40 + T12@200V / T10@200H', () => {
    const res = analyzeWallDesign(DEFAULT_WALL, DEFAULT_WALL_BARS, DEFAULT_WALL_DESIGN_OPTIONS);
    expect(res.valid).toBe(true);
    expect(res.blocked).toBe(false);
    // le = 0.85 * 6000 = 5100 mm; le/t = 5100 / 250 = 20.40 (> 15 -> Slender; <= 40 limit)
    expect(res.slendernessRatio).toBeCloseTo(20.4, 2);
    expect(res.isSlender).toBe(true);
    expect(res.slendernessLimit).toBe(40);
    expect(res.slendernessStatus).toBe('WARN');

    // Horizontal steel Cl. 9.6.3: 2 * pi*10^2/4 * (1000/200) = 785.398 mm2/m >= 0.0025*250000 = 625
    expect(res.ashProvMm2PerM).toBeCloseTo(785.4, 1);
    expect(res.ashMinMm2PerM).toBeCloseTo(625, 1);
    expect(res.horizontalSteelStatus).toBe('PASS');

    // LC-1 shear check: V = 180 kN, dw = 0.8*3000 = 2400 mm, v = 180e3/(250*2400) = 0.3000 MPa
    const lc1 = res.cases.find((c) => c.caseId === 'LC-1')!;
    expect(lc1).toBeDefined();
    expect(lc1.shearStressMPa).toBeCloseTo(0.3, 4);
    expect(lc1.vcMPa).toBeCloseTo(0.5675, 3);
    expect(lc1.vCapWithLinksMPa).toBeCloseTo(1.934, 3);
    expect(lc1.shearStatus).toBe('PASS');
    expect(lc1.axialStockyCapKNPerM).toBeCloseTo(3878.88, 1);
  });

  it('blocks PASS when all wall load cases are disabled (fail-closed)', () => {
    const disabled = createDefaultWallLoadCases(DEFAULT_WALL).map((c) => ({ ...c, enabled: false }));
    const res = analyzeWallDesign(DEFAULT_WALL, DEFAULT_WALL_BARS, {
      ...DEFAULT_WALL_DESIGN_OPTIONS,
      loadCases: disabled,
    });
    expect(res.blocked).toBe(true);
    expect(res.noEnabledCases).toBe(true);
    expect(res.overallStatus).toBe('BLOCKED');
  });

  it('flags slenderness FAIL when unbraced le/t exceeds Table 6.15 limit (30)', () => {
    const res = analyzeWallDesign(
      { ...DEFAULT_WALL, heightM: 8, thicknessMm: 200 },
      DEFAULT_WALL_BARS,
      { ...DEFAULT_WALL_DESIGN_OPTIONS, braced: false, effectiveHeightBeta: 1.0 }
    );
    expect(res.slendernessRatio).toBeCloseTo(40, 2);
    expect(res.slendernessLimit).toBe(30);
    expect(res.slendernessStatus).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('increases in-plane moment capacity with moderate axial compression and fails under extreme lateral load', () => {
    const mu0 = computeWallInPlaneMomentCapacity(3000, 250, 40, 500, 1131, 0);
    const mu1000 = computeWallInPlaneMomentCapacity(3000, 250, 40, 500, 1131, 1000);
    expect(mu1000).toBeGreaterThan(mu0);

    const extreme = analyzeWallDesign(
      { ...DEFAULT_WALL, topHkN: 1200, udlKNm: 50 },
      DEFAULT_WALL_BARS,
      DEFAULT_WALL_DESIGN_OPTIONS
    );
    expect(extreme.governingFlexureCase?.flexureStatus).toBe('FAIL');
    expect(extreme.overallStatus).toBe('FAIL');
  });
});

describe('Phase 2 (v0.13.0): Staircase Landings, Eq. 6.70, Shear & Deflection', () => {
  it('matches independent Python hand calculations for DEFAULT_STAIR straight flight', () => {
    const res = analyzeStairDesign(DEFAULT_STAIR, DEFAULT_STAIR_DESIGN_OPTIONS);
    expect(res.valid).toBe(true);
    expect(res.hasLandings).toBe(false);
    expect(res.effectiveSpanM).toBeCloseTo(3.6, 3);
    expect(res.maxMomentKNmPerM).toBeCloseTo(29.228, 2);
    expect(res.vShearMPa).toBeCloseTo(0.1719, 3);
    expect(res.vcMPa).toBeCloseTo(0.6701, 3);
    expect(res.shearStatus).toBe('PASS');
    // Deflection: actual = 3600 / 169 = 21.30; allowable = 20 * 1.815 * 1.15 = 41.75
    expect(res.flightBonusFactor).toBe(1.15);
    expect(res.actualLD).toBeCloseTo(21.30, 1);
    expect(res.allowableLD).toBeCloseTo(41.75, 1);
    expect(res.deflectionStatus).toBe('PASS');
  });

  it('applies BD Eq. 6.70 effective span and re-entrant corner detailing when monolithic landings are added', () => {
    const res = analyzeStairDesign(DEFAULT_STAIR, {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      supportCondition: 'monolithic',
      lowerLandingM: 1.2,
      upperLandingM: 1.2,
    });
    expect(res.valid).toBe(true);
    expect(res.hasLandings).toBe(true);
    // Eq. 6.70: l_eff = 3.6 + 0.5*(min(1.2,1.8) + min(1.2,1.8)) = 4.800 m
    expect(res.effectiveSpanM).toBeCloseTo(4.8, 3);
    expect(res.flightOccupancyRatio).toBeCloseTo(0.75, 3);
    expect(res.flightBonusFactor).toBe(1.15);
    expect(res.reentrantCornerActive).toBe(true);
    expect(res.anchorageLengthMm).toBeGreaterThanOrEqual(400);
  });

  it('removes Cl. 6.6.2.1 +15% deflection bonus when flight occupies < 60% of span', () => {
    const res = analyzeStairDesign(
      { ...DEFAULT_STAIR, steps: 6 }, // run = 1.8m
      {
        ...DEFAULT_STAIR_DESIGN_OPTIONS,
        supportCondition: 'simply_supported',
        lowerLandingM: 1.5,
        upperLandingM: 1.5, // total = 4.8m -> flightRatio = 1.8/4.65 = 0.387 < 0.60
      }
    );
    expect(res.valid).toBe(true);
    expect(res.flightOccupancyRatio).toBeLessThan(0.6);
    expect(res.flightBonusFactor).toBe(1.0);
  });

  it('flags deflection FAIL on overly slender stair waist', () => {
    const res = analyzeStairDesign(
      { ...DEFAULT_STAIR, steps: 18, waistMm: 120, barDiaMm: 12, barSpacingMm: 100 },
      DEFAULT_STAIR_DESIGN_OPTIONS
    );
    expect(res.valid).toBe(true);
    expect(res.deflectionStatus).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });
});
