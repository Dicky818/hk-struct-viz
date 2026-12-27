import { describe, expect, it } from 'vitest';
import { DEFAULT_STAIR } from '../stairSolver';
import { analyzeStairDesign, DEFAULT_STAIR_DESIGN_OPTIONS } from '../stairDesign';

describe('stairDesign HKCP-2020 extended checks (landings, shear, deflection, detailing)', () => {
  it('computes Table 6.3 waist shear, Table 7.3–7.4 + Cl. 6.6.2.1 (+15%) deflection, and Cl. 9.3.1.1 transverse steel for ST1 baseline', () => {
    const res = analyzeStairDesign(DEFAULT_STAIR, DEFAULT_STAIR_DESIGN_OPTIONS);
    expect(res.valid).toBe(true);
    expect(res.blocked).toBe(false);
    expect(res.hasLandings).toBe(false);
    expect(res.effectiveSpanM).toBeCloseTo(3.6, 3);
    expect(res.flightBonusFactor).toBe(1.15);
    expect(res.shearStatus).toBe('PASS');
    expect(res.deflectionStatus).toBe('PASS');
    expect(res.transverseStatus).toBe('PASS');
    expect(res.reentrantCornerActive).toBe(false);
    expect(res.anchorageLengthMm).toBeGreaterThanOrEqual(400);
    expect(res.steps.map((s) => s.stepId)).toEqual([
      'stair-ext-span',
      'stair-ext-shear',
      'stair-ext-deflection',
      'stair-ext-transverse',
      'stair-ext-reentrant',
    ]);
  });

  it('applies HKCP Cl. 6.6.1.2 Eq. 6.70 monolithic landing span cap (min(l_b, 1.8 m)) and activates re-entrant corner detailing', () => {
    const res = analyzeStairDesign(DEFAULT_STAIR, {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      supportCondition: 'monolithic',
      lowerLandingM: 1.4,
      upperLandingM: 2.2, // capped at 1.8 m per Eq. 6.70
    });
    expect(res.valid).toBe(true);
    expect(res.hasLandings).toBe(true);
    // l_eff = l_a + 0.5*(min(1.4, 1.8) + min(2.2, 1.8)) = 3.6 + 0.5*(1.4 + 1.8) = 5.20 m
    expect(res.effectiveSpanM).toBeCloseTo(5.2, 6);
    expect(res.basicLD).toBe(26); // continuous / monolithic Table 7.3
    // Flight occupancy = 3.6 / 5.2 = 69.2% >= 60% -> +15% bonus still applies
    expect(res.flightBonusFactor).toBe(1.15);
    expect(res.reentrantCornerActive).toBe(true);
    expect(res.cornerTensionKNPerM).toBeGreaterThan(0);
    expect(res.reentrantNote).toContain('L_anc=');
  });

  it('disables the Cl. 6.6.2.1 +15% flight bonus when flight occupies less than 60% of effective span', () => {
    const res = analyzeStairDesign(
      { ...DEFAULT_STAIR, steps: 8 }, // run = 2.4 m
      {
        ...DEFAULT_STAIR_DESIGN_OPTIONS,
        supportCondition: 'simply_supported',
        lowerLandingM: 1.5,
        upperLandingM: 1.5,
      }
    );
    expect(res.valid).toBe(true);
    expect(res.flightOccupancyRatio).toBeLessThan(0.6);
    expect(res.flightBonusFactor).toBe(1.0);
  });

  it('fails transverse distribution steel when spacing is excessive and fails closed on invalid landing options', () => {
    const badTrans = analyzeStairDesign(DEFAULT_STAIR, {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      transverseDiaMm: 8,
      transverseSpacingMm: 350,
    });
    expect(badTrans.valid).toBe(true);
    expect(badTrans.transverseStatus).toBe('FAIL');
    expect(badTrans.overallStatus).toBe('FAIL');

    const blocked = analyzeStairDesign(DEFAULT_STAIR, {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      lowerLandingM: -0.5,
    });
    expect(blocked.valid).toBe(false);
    expect(blocked.blocked).toBe(true);
    expect(blocked.overallStatus).toBe('BLOCKED');
  });
});
