import { describe, expect, it } from 'vitest';
import {
  analyzeBeam,
  designBeamFlexureHK2013,
  designBeamShearHK2013,
  HK_BEAM_PRESETS,
  HKCP_BAR_SIZES,
} from '../beamSolver';
import type { SpanCount, TdlShape } from '../../types/structural';

const TOL_REL = 0.005; // 0.5% relative tolerance per structural-qa-benchmark skill

function expectWithinRel(actual: number, expected: number, relTol = TOL_REL) {
  if (expected === 0) {
    expect(Math.abs(actual)).toBeLessThan(1e-6);
    return;
  }
  const relErr = Math.abs(actual - expected) / Math.abs(expected);
  expect(relErr).toBeLessThanOrEqual(relTol);
}

describe('HK BD CoP Concrete 2013 Beam Benchmarks (structural-qa-benchmark)', () => {
  it('BM-01-C35-SINGLY: Singly reinforced rectangular beam C35', () => {
    const res = designBeamFlexureHK2013({
      M_kNm: 240,
      b: 300,
      d: 535,
      d_prime: 50,
      fcu: 35,
      fy: 500,
    });
    expect(res.mode).toBe('singly_reinforced');
    expectWithinRel(res.K, 0.07986);
    expect(res.K_prime).toBe(0.156);
    expectWithinRel(res.z_mm, 482.35);
    expectWithinRel(res.x_mm, 117.01);
    expectWithinRel(res.As_req_mm2, 1143.83);
    expect(res.As_prime_req_mm2).toBe(0);
  });

  it('BM-02-C35-DOUBLY: Doubly reinforced rectangular beam C35', () => {
    const res = designBeamFlexureHK2013({
      M_kNm: 480,
      b: 300,
      d: 485,
      d_prime: 55,
      fcu: 35,
      fy: 500,
    });
    expect(res.mode).toBe('doubly_reinforced');
    expectWithinRel(res.K, 0.19434);
    expect(res.K_prime).toBe(0.156);
    expectWithinRel(res.z_mm, 376.79);
    expectWithinRel(res.x_mm, 240.47);
    expectWithinRel(res.As_req_mm2, 2857.05);
    expectWithinRel(res.As_prime_req_mm2, 506.29);
  });

  it('BM-03-C60-HSC: High-strength concrete C60 tier (45 < fcu <= 70)', () => {
    const res = designBeamFlexureHK2013({
      M_kNm: 520,
      b: 350,
      d: 585,
      d_prime: 55,
      fcu: 60,
      fy: 500,
    });
    expect(res.mode).toBe('singly_reinforced');
    expectWithinRel(res.K, 0.07236);
    expect(res.K_prime).toBe(0.12);
    expectWithinRel(res.z_mm, 533.42);
    expectWithinRel(res.x_mm, 128.95);
    expectWithinRel(res.As_req_mm2, 2241.01);
  });

  it('BM-04-C80-UHSC: Very high-strength C80 tier (70 < fcu <= 100, K_prime = 0.094)', () => {
    const res = designBeamFlexureHK2013({
      M_kNm: 600,
      b: 350,
      d: 585,
      d_prime: 55,
      fcu: 80,
      fy: 500,
    });
    expect(res.mode).toBe('singly_reinforced');
    expectWithinRel(res.K, 0.06262);
    expect(res.K_prime).toBe(0.094);
    expectWithinRel(res.z_mm, 540.99);
    expectWithinRel(res.x_mm, 122.25);
    expectWithinRel(res.As_req_mm2, 2549.61);
  });

  it('SH-01-C35-DESIGN-LINKS: Beam shear design links per Eq. 6.19 & Table 6.2/6.3', () => {
    const res = designBeamShearHK2013({
      V_kN: 260,
      bv: 300,
      d: 535,
      As_prov: 1520,
      fcu: 35,
      fyv: 500,
    });
    expect(res.status).toBe('DESIGN_LINKS');
    expectWithinRel(res.v_MPa, 1.6199);
    expectWithinRel(res.v_max_MPa, 4.7329);
    expectWithinRel(res.vc_MPa, 0.6943);
    expect(res.vr_MPa).toBe(0.4);
    expectWithinRel(res.Asv_over_sv!, 0.6384);
  });

  it('SH-02-C60-VR-SCALING: HK high-strength vr = 0.4*(60/40)^(2/3) = 0.5241 MPa', () => {
    const res = designBeamShearHK2013({
      V_kN: 170,
      bv: 300,
      d: 535,
      As_prov: 1520,
      fcu: 60,
      fyv: 500,
    });
    expect(res.status).toBe('MIN_LINKS');
    expectWithinRel(res.v_MPa, 1.0592);
    expectWithinRel(res.vc_MPa, 0.7259);
    expectWithinRel(res.vr_MPa, 0.5241);
    expectWithinRel(res.Asv_over_sv!, 0.3615);
  });

  it('SH-03-C80-VMAX-7MPA: HK shear ceiling capped at 7.0 MPa triggers FAIL_WEB_CRUSHING', () => {
    const res = designBeamShearHK2013({
      V_kN: 1200,
      bv: 300,
      d: 535,
      As_prov: 2450,
      fcu: 80,
      fyv: 500,
    });
    expect(res.status).toBe('FAIL_WEB_CRUSHING');
    expect(res.v_max_MPa).toBe(7.0);
    expectWithinRel(res.v_MPa, 7.4766);
    expect(res.Asv_over_sv).toBeNull();
  });
});

describe('v0.2.0 Upgrades: 2-5 Spans DSM, UDL+TDL, Movable Point Load, HKCP-2020 Bars, Shear Link Grade & As,prov', () => {
  it('exposes all 10 HKCP-2020 / CS2:2012 standard nominal bar diameters (6 to 50 mm)', () => {
    expect(HKCP_BAR_SIZES).toEqual([6, 8, 10, 12, 16, 20, 25, 32, 40, 50]);
  });

  it('satisfies exact vertical static equilibrium across all presets and 2-to-5 span continuous beams', () => {
    for (const preset of Object.values(HK_BEAM_PRESETS)) {
      const res = analyzeBeam(preset.inputs);
      const sumReactions = res.reactions_kN.reduce((a, b) => a + b, 0);
      const totalUdl = res.wd_kNm * res.totalLengthM;
      const totalTdl = 0.5 * res.tdlPeakWd_kNm * preset.inputs.spanM * res.spanCount;
      const totalLoad = totalUdl + totalTdl + res.Pd_kN;
      expect(Math.abs(sumReactions - totalLoad)).toBeLessThan(1e-3);
      expect(res.steps.length).toBeGreaterThanOrEqual(8);
    }

    // Explicitly verify 2, 3, 4, and 5 continuous spans with combined UDL + TDL + off-center Point Load
    const spans: SpanCount[] = [2, 3, 4, 5];
    const shapes: TdlShape[] = ['symmetric', 'ascending', 'descending'];
    for (const sc of spans) {
      for (const sh of shapes) {
        const res = analyzeBeam({
          ...HK_BEAM_PRESETS.officeContinuous.inputs,
          supportType: 'continuous',
          spanCount: sc,
          spanM: 6.0,
          tdlShape: sh,
          tdlGkPeak: 12,
          tdlQkPeak: 8,
          pointLoadGk: 40,
          pointLoadQk: 20,
          pointLoadPosM: sc * 6.0 * 0.37, // arbitrary non-symmetric location
          redistributionPct: 10,
        });
        expect(res.spanCount).toBe(sc);
        expect(res.supportPositionsM.length).toBe(sc + 1);
        expect(res.reactions_kN.length).toBe(sc + 1);
        const sumR = res.reactions_kN.reduce((a, b) => a + b, 0);
        const expectedTotal =
          res.wd_kNm * res.totalLengthM +
          0.5 * res.tdlPeakWd_kNm * 6.0 * sc +
          res.Pd_kN;
        expect(Math.abs(sumR - expectedTotal)).toBeLessThan(1e-2);
      }
    }
  });

  it('matches exact analytical closed-form moments for 2-span, 3-span UDL and symmetric TDL beams', () => {
    // Classic 3-span equal continuous beam under pure UDL: interior hogging moment = -0.10 * w * L^2
    const res3 = analyzeBeam({
      ...HK_BEAM_PRESETS.officeContinuous.inputs,
      supportType: 'continuous',
      spanCount: 3,
      spanM: 6.0,
      includeSelfWeight: false,
      gkExtra: 10,
      qk: 0,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
      redistributionPct: 0,
    });
    // wd = 1.4 * 10 = 14 kN/m, L = 6 m => M_hog = -0.10 * 14 * 36 = -50.4 kNm
    expectWithinRel(Math.abs(res3.maxHogging_kNm), 50.4);

    // Simply supported beam with pure symmetric TDL: M_mid = w_peak * L^2 / 12
    const resTdl = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      supportType: 'simply-supported',
      spanM: 6.0,
      includeSelfWeight: false,
      gkExtra: 0,
      qk: 0,
      tdlShape: 'symmetric',
      tdlGkPeak: 10, // wd_peak = 14 kN/m
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
    });
    // Exact M_mid = 14 * 36 / 12 = 42.0 kNm
    expectWithinRel(resTdl.maxSagging_kNm, 42.0);
  });

  it('matches exact movable point load bending moment M_max = P*a*b/L at arbitrary position', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      supportType: 'simply-supported',
      spanM: 8.0,
      includeSelfWeight: false,
      gkExtra: 0,
      qk: 0,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 100, // Pd = 140 kN
      pointLoadQk: 0,
      pointLoadPosM: 2.0, // a = 2m, b = 6m => M_max = 140 * 2 * 6 / 8 = 210 kNm
    });
    expectWithinRel(res.maxSagging_kNm, 210.0, 0.01);
    expectWithinRel(res.reactions_kN[0], 105.0);
    expectWithinRel(res.reactions_kN[1], 35.0);
  });

  it('applies shear link steel grade (Grade 250 R vs Grade 500B T) to Asv/sv and spacing', () => {
    const res500 = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      linkSteelGrade: '500B',
      linkDia: 10,
    });
    const res250 = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      linkSteelGrade: '250',
      linkDia: 10,
    });
    expect(res500.effectiveFyv).toBe(500);
    expect(res250.effectiveFyv).toBe(250);
    expect(res500.shear.linkLabel.startsWith('T10')).toBe(true);
    expect(res250.shear.linkLabel.startsWith('R10')).toBe(true);
    // Grade 250 requires double Asv/sv compared to Grade 500
    expectWithinRel(res250.shear.Asv_over_sv!, res500.shear.Asv_over_sv! * 2);
  });

  it('supports manual As,prov override: flags FAIL when insufficient and reduces fs when over-provided', () => {
    const under = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      asProvMode: 'manual',
      mainBarDia: 12,
      mainBarCount: 2, // 226 mm² << req
    });
    expect(under.flexure.asProvOk).toBe(false);
    expect(under.overallStatus).toBe('FAIL');

    const baseAuto = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      asProvMode: 'auto',
      mainBarDia: 25,
    });
    const overProv = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      asProvMode: 'manual',
      mainBarDia: 25,
      mainBarCount: baseAuto.flexure.barCount + 2,
    });
    expect(overProv.flexure.asProvOk).toBe(true);
    expect(overProv.flexure.As_prov_mm2).toBeGreaterThan(baseAuto.flexure.As_prov_mm2);
    expect(overProv.deflection.fs_MPa).toBeLessThan(baseAuto.deflection.fs_MPa);
  });

  it('blocks moment redistribution when fcu > 70 N/mm2 per Cl. 6.1.2.4(b)', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.officeContinuous.inputs,
      fcu: 80,
      redistributionPct: 20,
    });
    expect(res.flexure.beta_b).toBe(1.0);
    expect(res.warnings.some((w) => w.includes('Eq. 6.3'))).toBe(true);
  });

  it('flags axial force exceeding 0.1*fcu*Ac per Cl. 6.1.2.4(a)', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      axialNk: 800,
    });
    expect(res.axialIgnoredOk).toBe(false);
    expect(res.overallStatus).toBe('FAIL');
  });
});
