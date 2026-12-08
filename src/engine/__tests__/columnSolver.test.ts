import { describe, expect, it } from 'vitest';
import {
  analyzeColumn,
  calcCriticalZoneMm,
  HK_COLUMN_PRESETS,
  lookupEffectiveLengthBeta,
  lookupTable614Beta,
} from '../columnSolver';
import { barAreaMm2, concreteUltimateStrain, stressBlockDepthFactor } from '../hkcpMaterials';
import type { ColumnInputs } from '../../types/structural';

describe('HKCP-2020 Column Solver — Benchmarks & Exact Mechanics QA', () => {
  it('Benchmark 1: Pure compression Nuz (Eq. 6.50) & short column caps (Eq. 6.55 / 6.56)', () => {
    const inputs: ColumnInputs = {
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      widthMm: 500,
      depthMm: 500,
      fcu: 40,
      nx: 3,
      ny: 3, // 8 bars
      mainBarDia: 25,
      useEnlargedCorners: false,
    };
    const res = analyzeColumn(inputs);
    const Ag = 500 * 500;
    const Asc = 8 * barAreaMm2(25);
    const Anc = Ag - Asc;
    const expectedNuz = (0.45 * 40 * Anc + 0.87 * 500 * Asc) / 1000;
    const expectedEq655 = (0.4 * 40 * Ag + 0.75 * Asc * 500) / 1000;
    const expectedEq656 = (0.35 * 40 * Ag + 0.67 * Asc * 500) / 1000;

    expect(res.Nuz_kN).toBeCloseTo(expectedNuz, 2);
    expect(res.NmaxShort_kN).toBeCloseTo(expectedEq655, 2);
    expect(res.NmaxSym_kN).toBeCloseTo(expectedEq656, 2);
    // Exact strain-compatibility top point (0.67/1.5 fcu Anc + fy/1.15 Asc) matches Eq. 6.50 within <0.7%
    const exactTopN = res.curveNMx[0].N_kN;
    expect(Math.abs(exactTopN - expectedNuz) / expectedNuz).toBeLessThan(0.007);
    // Pure tension point equals -(fy/1.15)*Asc
    const exactBotN = res.curveNMx[res.curveNMx.length - 1].N_kN;
    const expectedNt = -((500 / 1.15) * Asc) / 1000;
    expect(Math.abs(exactBotN - expectedNt) / Math.abs(expectedNt)).toBeLessThan(0.001);
  });

  it('Benchmark 2: Uniaxial N-M analytical hand-calculation verification (400x400 C40 4T25 at balanced NA x=0.5h)', () => {
    // Symmetrical 4-bar column: b=400, h=400, cover=40, link=10, bar=25 -> d' = 40+10+12.5 = 62.5mm, d = 337.5mm
    const inputs: ColumnInputs = {
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      widthMm: 400,
      depthMm: 400,
      coverMm: 40,
      linkDia: 10,
      fcu: 40,
      nx: 2,
      ny: 2, // 4 corner bars
      mainBarDia: 25,
      useEnlargedCorners: false,
      loadCases: [
        {
          id: 'LC1',
          name: 'Uniaxial Test',
          enabled: true,
          N_kN: 1200,
          MxTop_kNm: 180,
          MxBot_kNm: -180,
          MyTop_kNm: 0,
          MyBot_kNm: 0,
          Vx_kN: 0,
          Vy_kN: 50,
        },
      ],
      activeLoadCaseId: 'LC1',
    };
    const res = analyzeColumn(inputs);

    // Closed-form hand check at x = 200 mm (half depth):
    // fcd = 0.67*40/1.5 = 17.8667 MPa, s = 0.9*200 = 180 mm
    // Fc = 17.8667 * 400 * 180 / 1000 = 1286.40 kN, centroid y = 200 - 90 = +110 mm
    // Top 2T25 at y = +137.5 mm (d_bar = 62.5 mm): eps = 0.0035*(1 - 62.5/200) = 0.00240625 > 0.002174 -> fs = 500/1.15 = 434.783 MPa
    // Inside stress block (62.5 <= 180) -> net stress = 434.783 - 17.867 = 416.916 MPa
    // Bottom 2T25 at y = -137.5 mm (d_bar = 337.5 mm): eps = 0.0035*(1 - 337.5/200) = -0.00240625 -> fs = -434.783 MPa
    // As2 = 2 * pi*25^2/4 = 981.7477 mm2
    // N_hand = 1286.40 + (416.916 - 434.783)*981.7477/1000 = 1268.86 kN
    // M_hand = 1286.40*0.110 + (416.916 + 434.783)*981.7477*0.1375/1e6 = 141.504 + 114.971 = 256.48 kNm
    const fcd = (0.67 * 40) / 1.5;
    const fyd = 500 / 1.15;
    const As2 = 2 * barAreaMm2(25);
    const Fc = (fcd * 400 * 180) / 1000;
    const N_hand = Fc + ((fyd - fcd - fyd) * As2) / 1000;
    const M_hand = Fc * 0.11 + ((fyd - fcd + fyd) * As2 * 137.5) / 1e6;

    // Interpolate solver's curveNMx at N = N_hand
    const curve = res.curveNMx;
    let M_solver = 0;
    for (let i = 0; i < curve.length - 1; i++) {
      if (curve[i].N_kN >= N_hand && curve[i + 1].N_kN <= N_hand) {
        const t = (N_hand - curve[i + 1].N_kN) / (curve[i].N_kN - curve[i + 1].N_kN);
        M_solver = curve[i + 1].Mx_kNm + t * (curve[i].Mx_kNm - curve[i + 1].Mx_kNm);
        break;
      }
    }
    const relErr = Math.abs(M_solver - M_hand) / M_hand;
    expect(relErr).toBeLessThan(0.005); // < 0.5% error vs exact closed-form hand solution!
  });

  it('Benchmark 3: High-strength concrete C80 (HKCP-2020 Fig. 6.1 eps_cu & s = 0.72x)', () => {
    expect(concreteUltimateStrain(60)).toBeCloseTo(0.0035, 6);
    expect(concreteUltimateStrain(80)).toBeCloseTo(0.0035 - 0.00006 * Math.sqrt(20), 6);
    expect(concreteUltimateStrain(100)).toBeCloseTo(0.0035 - 0.00006 * Math.sqrt(40), 6);
    expect(stressBlockDepthFactor(45)).toBe(0.9);
    expect(stressBlockDepthFactor(60)).toBe(0.8);
    expect(stressBlockDepthFactor(80)).toBe(0.72);

    const res = analyzeColumn(HK_COLUMN_PRESETS.highrise_c80.inputs);
    expect(res.eps_cu).toBeCloseTo(0.00323167, 5);
    expect(res.stressBlockFactor).toBe(0.72);
    expect(res.barSummaryLabel).toContain('4T40');
    expect(res.detailing.barSizeRatioOk).toBe(true); // 32 >= (2/3)*40 = 26.67 mm
  });

  it('Benchmark 4: Table 6.11/6.12 effective length & Table 6.14 biaxial beta interpolation', () => {
    expect(lookupEffectiveLengthBeta('braced', 1, 1)).toBe(0.75);
    expect(lookupEffectiveLengthBeta('braced', 2, 3)).toBe(0.95);
    expect(lookupEffectiveLengthBeta('braced', 3, 3)).toBe(1.0);
    expect(lookupEffectiveLengthBeta('unbraced', 1, 1)).toBe(1.2);
    expect(lookupEffectiveLengthBeta('unbraced', 4, 1)).toBe(2.2);

    expect(lookupTable614Beta(0.0)).toBeCloseTo(1.0, 4);
    expect(lookupTable614Beta(0.25)).toBeCloseTo(0.71, 4); // midpoint of 0.77 and 0.65
    expect(lookupTable614Beta(0.6)).toBeCloseTo(0.3, 4);
    expect(lookupTable614Beta(0.85)).toBeCloseTo(0.3, 4);
  });

  it('Benchmark 5: Slender braced column Madd & iterative K factor (Eq. 6.48 - 6.53)', () => {
    const base = HK_COLUMN_PRESETS.slender_lobby.inputs;
    const resIter = analyzeColumn({ ...base, iterateKFactor: true });
    const resCons = analyzeColumn({ ...base, iterateKFactor: false });

    const cIter = resIter.activeCaseResult;
    const cCons = resCons.activeCaseResult;

    // L0 = 6.5m, Cond 2-2 braced -> beta = 0.85 -> le = 5.525m -> le/h = 13.8125? Wait:
    // Verify exact slenderness classification threshold
    const expectedLe = 0.85 * 6.5;
    expect(cIter.lexM).toBeCloseTo(expectedLe, 4);

    // Force clear slender case L0 = 7.5m -> le = 6.375m -> le/h = 15.9375 >= 15
    const slenderResIter = analyzeColumn({ ...base, clearHeightM: 7.5, iterateKFactor: true });
    const slenderResCons = analyzeColumn({ ...base, clearHeightM: 7.5, iterateKFactor: false });
    expect(slenderResIter.activeCaseResult.isSlender).toBe(true);
    expect(slenderResCons.activeCaseResult.Kx).toBe(1.0);
    expect(slenderResIter.activeCaseResult.Kx).toBeLessThanOrEqual(1.0);
    expect(slenderResIter.activeCaseResult.MaddX_kNm).toBeGreaterThan(0);
    expect(slenderResCons.activeCaseResult.MaddX_kNm).toBeGreaterThanOrEqual(
      slenderResIter.activeCaseResult.MaddX_kNm
    );
  });

  it('Benchmark 6: Rectangular biaxial bending (Eq. 6.57 / 6.58) & exact vs BD simplified DCR', () => {
    const res = analyzeColumn(HK_COLUMN_PRESETS.residential_rect.inputs);
    const lc2 = res.caseResults.find((c) => c.caseId === 'LC2')!;
    // Mx > My on square section -> governingAxis must be 'x'
    expect(lc2.governingAxis).toBe('x');
    expect(lc2.Mprime_kNm).toBeCloseTo(
      Math.abs(lc2.Mdx_kNm) + lc2.betaBiaxial * (res.hPrimeMm / res.bPrimeMm) * Math.abs(lc2.Mdy_kNm),
      3
    );
    expect(lc2.dcrExact).toBeGreaterThan(0);
    expect(lc2.dcrSimplified).toBeGreaterThan(0);
    // Both exact and simplified contours should be populated
    expect(res.biaxialSliceExact.length).toBe(72);
    expect(res.biaxialSliceCode.length).toBe(8);
  });

  it('Benchmark 7: Circular column exact area, isotropic N-M-M capacity, and Eq. 6.58a-c shear', () => {
    const circSpiral = analyzeColumn(HK_COLUMN_PRESETS.circular_pier.inputs);
    const circLinks = analyzeColumn({
      ...HK_COLUMN_PRESETS.circular_pier.inputs,
      circLinkType: 'circular-links',
    });

    // Exact area match pi*D^2/4
    expect(circSpiral.Ag_mm2).toBeCloseTo((Math.PI * 600 * 600) / 4, 2);

    // Axisymmetry check: Mx and My capacities at same axial load must match within < 0.2%
    expect(Math.abs(circSpiral.M0X_kNm - circSpiral.M0Y_kNm) / circSpiral.M0X_kNm).toBeLessThan(0.002);

    // Eq. 6.58a exact geometry verification
    const r = 300;
    const rs = 300 - 40 - 10 - 12.5; // 237.5 mm
    const sinAlpha = (2 * rs) / (Math.PI * r);
    const alpha = Math.asin(sinAlpha);
    const expectedBvd = r * r * (Math.PI / 2 + alpha + sinAlpha * Math.cos(alpha));
    const expectedDeff = r * (1 + sinAlpha);
    expect(circSpiral.activeCaseResult.shear.bvd_mm2).toBeCloseTo(expectedBvd, 1);
    expect(circSpiral.activeCaseResult.shear.d_eff_mm).toBeCloseTo(expectedDeff, 2);

    // High shear comparison: Spiral (Eq. 6.58c) requires less Asv than Circular Links (Eq. 6.58b)
    const highShearCases = HK_COLUMN_PRESETS.circular_pier.inputs.loadCases.map((c) => ({
      ...c,
      N_kN: 450,
      Vy_kN: 750,
      Vx_kN: 0,
    }));
    const spiralHighV = analyzeColumn({
      ...HK_COLUMN_PRESETS.circular_pier.inputs,
      circLinkType: 'spiral',
      loadCases: highShearCases,
    });
    const linksHighV = analyzeColumn({
      ...HK_COLUMN_PRESETS.circular_pier.inputs,
      circLinkType: 'circular-links',
      loadCases: highShearCases,
    });
    expect(linksHighV.activeCaseResult.shear.AsvReq_mm2).toBeGreaterThan(
      spiralHighV.activeCaseResult.shear.AsvReq_mm2
    );
    expect(circLinks.linkSummaryLabel).toContain('Links');
    expect(circSpiral.linkSummaryLabel).toContain('Spiral');
  });

  it('Benchmark 8: 3D Failure Surface symmetry & monotonic expansion with steel area', () => {
    const lowSteel = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      mainBarDia: 16,
    });
    const highSteel = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      mainBarDia: 32,
    });

    // Square section symmetry
    expect(Math.abs(lowSteel.M0X_kNm - lowSteel.M0Y_kNm)).toBeLessThan(0.05);
    expect(Math.abs(lowSteel.MbalX_kNm - lowSteel.MbalY_kNm)).toBeLessThan(0.5);

    // Monotonic capacity growth with larger reinforcement
    expect(highSteel.Nuz_kN).toBeGreaterThan(lowSteel.Nuz_kN);
    expect(highSteel.M0X_kNm).toBeGreaterThan(lowSteel.M0X_kNm);
    expect(highSteel.activeCaseResult.MresCapAtN_kNm).toBeGreaterThan(
      lowSteel.activeCaseResult.MresCapAtN_kNm
    );
    expect(highSteel.surface3D.rings.length).toBe(20);
  });

  it('Benchmark 9: Enlarged corner bars Cl. 9.9.2.1(a) 2/3 bar diameter ratio guardrail', () => {
    const okRes = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      useEnlargedCorners: true,
      cornerBarDia: 32,
      mainBarDia: 25, // 25 >= 2/3 * 32 = 21.33 -> OK
    });
    expect(okRes.detailing.barSizeRatioOk).toBe(true);

    const failRes = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      useEnlargedCorners: true,
      cornerBarDia: 40,
      mainBarDia: 20, // 20 < 2/3 * 40 = 26.67 -> FAIL
    });
    expect(failRes.detailing.barSizeRatioOk).toBe(false);
    expect(failRes.overallStatus).toBe('FAIL');
  });

  it('Benchmark 10: HKCP-2020 Cl. 9.5 & 9.9.2 ductility steel ratio (0.8%-4.0%) & critical zone lcr', () => {
    expect(calcCriticalZoneMm(0.08, 500, 3000)).toBe(500);  // max(1.0*500, 3000/6)
    expect(calcCriticalZoneMm(0.25, 500, 3000)).toBe(750);  // max(1.5*500, 500)
    expect(calcCriticalZoneMm(0.45, 500, 3000)).toBe(1000); // max(2.0*500, 500)

    // Too little steel (< 0.8%) fails even though BS 8110 allows 0.4%
    const underSteel = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      widthMm: 600,
      depthMm: 600,
      nx: 2,
      ny: 2,
      mainBarDia: 20, // 4T20 = 1257 mm2 / 360000 = 0.35% < 0.8%
    });
    expect(underSteel.rhoPct).toBeLessThan(0.8);
    expect(underSteel.detailing.rhoOk).toBe(false);
    expect(underSteel.overallStatus).toBe('FAIL');
  });

  it('Benchmark 11: Multi-Load-Case Envelope governing detection & disable filtering', () => {
    const base = HK_COLUMN_PRESETS.residential_rect.inputs;
    const res = analyzeColumn(base);
    expect(res.caseResults.length).toBe(4);
    const maxDcr = Math.max(...res.caseResults.map((c) => c.dcrExact));
    expect(res.governingCaseResult.dcrExact).toBeCloseTo(maxDcr, 6);

    // Disable governing case and confirm governing shifts to next enabled case
    const govId = res.governingCaseResult.caseId;
    const resDisabled = analyzeColumn({
      ...base,
      loadCases: base.loadCases.map((c) => (c.id === govId ? { ...c, enabled: false } : c)),
    });
    expect(resDisabled.governingCaseResult.caseId).not.toBe(govId);
  });

  it('Benchmark 12: Exceeding pure compression N > Nuz flags FAIL cleanly without NaN', () => {
    const res = analyzeColumn({
      ...HK_COLUMN_PRESETS.residential_rect.inputs,
      loadCases: [
        {
          id: 'OVER',
          name: 'Extreme Overload',
          enabled: true,
          N_kN: 25000,
          MxTop_kNm: 100,
          MxBot_kNm: -100,
          MyTop_kNm: 50,
          MyBot_kNm: -50,
          Vx_kN: 20,
          Vy_kN: 20,
        },
      ],
      activeLoadCaseId: 'OVER',
    });
    expect(Number.isFinite(res.activeCaseResult.dcrExact)).toBe(true);
    expect(res.activeCaseResult.dcrExact).toBeGreaterThan(1.0);
    expect(res.activeCaseResult.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('Benchmark 13: C80 High-Strength Circular Spiral Column (Fig. 6.1, 3D surface, Eq. 6.58a-c & Cl. 6.1.2.5(k) tension shear)', () => {
    const c80Spiral = analyzeColumn({
      ...HK_COLUMN_PRESETS.circular_pier.inputs,
      diameterMm: 800,
      clearHeightM: 4.5,
      coverMm: 40,
      fcu: 80,
      mainSteelGrade: '500B',
      linkSteelGrade: '500B',
      circBarCount: 16,
      circBarDia: 32,
      circLinkType: 'spiral',
      linkDia: 12,
      linkSpacingCritMm: 100,
      linkSpacingGenMm: 200,
      activeLoadCaseId: 'LC3',
      loadCases: [
        {
          id: 'LC3',
          name: 'Low-N High-V Wind',
          enabled: true,
          N_kN: 1800,
          MxTop_kNm: 1580,
          MxBot_kNm: -1320,
          MyTop_kNm: 820,
          MyBot_kNm: -680,
          Vx_kN: 580,
          Vy_kN: 1150,
        },
        {
          id: 'LC4',
          name: 'Tension Uplift',
          enabled: true,
          N_kN: -850,
          MxTop_kNm: -920,
          MxBot_kNm: 760,
          MyTop_kNm: -640,
          MyBot_kNm: 510,
          Vx_kN: 340,
          Vy_kN: 520,
        },
      ],
    });

    // 1. Fig. 6.1 C80 high-strength parameters
    expect(c80Spiral.eps_cu).toBeCloseTo(0.0035 - 0.00006 * Math.sqrt(20), 6);
    expect(c80Spiral.stressBlockFactor).toBe(0.72);

    // 2. 3D Failure Surface balanced-peak ring axisymmetry (< 0.25% spread)
    const peakRing = c80Spiral.surface3D.rings[8];
    const radii = peakRing.map((p) => Math.hypot(p.Mx, p.My));
    const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
    const spreadPct = ((Math.max(...radii) - Math.min(...radii)) / meanR) * 100;
    expect(spreadPct).toBeLessThan(0.25);
    expect(meanR).toBeGreaterThan(2300);

    // 3. Eq. 6.58a & Eq. 6.58c circular spiral shear at LC3 (closed-form check)
    const lc3 = c80Spiral.caseResults[0];
    expect(lc3.shear.v_max_MPa).toBe(7.0); // min(0.8*sqrt(80)=7.155, 7.0)
    expect(lc3.shear.bvd_mm2).toBeCloseTo(412177.75, 0);
    // Independent Python: Table6.3 C80 cap, size floor 1 with qualifying links;
    // end-moment/shear envelope is NOT co-located, so no compression credit.
    expect(lc3.shear.vc_MPa).toBeCloseTo(1.080352538232, 8);
    expect(lc3.shear.vcEnhanced_MPa).toBeCloseTo(1.080352538232, 8);
    expect(lc3.shear.AsvReq_mm2).toBeCloseTo(423.656048807492, 6);

    // 4. Cl. 6.1.2.5(k) Eq. 6.22 axial tension (N = -850 kN) MUST reduce vc' below vc
    const lc4 = c80Spiral.caseResults[1];
    expect(lc4.shear.vcEnhanced_MPa).toBeLessThan(lc4.shear.vc_MPa);
    // Conservative q=1 tension bound because co-located section was not supplied.
    expect(lc4.shear.vcEnhanced_MPa).toBeCloseTo(0.065739776021, 8);
    expect(lc4.shear.AsvReq_mm2).toBeCloseTo(298.727354405308, 6);
  });
});
