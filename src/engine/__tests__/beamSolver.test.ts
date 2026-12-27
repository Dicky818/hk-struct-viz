import { describe, expect, it } from 'vitest';
import {
  analyzeBeam,
  calcEffectiveFlangeWidthHK2013,
  calcProvidedFlexuralCapacityHK2013,
  CONCRETE_UNIT_WEIGHT_KN_M3,
  createDefaultBeamLoadCases,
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
    // Independent arithmetic: Table 6.3 Note 3, printed p.49 / PDF p.63,
    // uses C60 directly (official upper cap 80, not legacy solver cap 40).
    expectWithinRel(res.vc_MPa, 0.8309540507111064);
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
      const totalTdl = 0.5 * res.tdlPeakWd_kNm * res.totalLengthM;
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
          spanMode: 'equal',
          spanM: 6.0,
          leftSupport: 'pinned',
          rightSupport: 'roller',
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
      spanMode: 'equal',
      spanM: 6.0,
      leftSupport: 'pinned',
      rightSupport: 'roller',
      loadCases: undefined,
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

describe('v0.5.0 Beam Major Upgrade: Flanged T/L Beams, End Supports, Unequal Spans, Multi-Load-Case Envelope, 24.5 kN/m3 & K > K\' Fix', () => {
  it('uses official HK BD CoP DIL 2011 Appendix A (p. 20) reinforced concrete unit weight = 24.5 kN/m3', () => {
    expect(CONCRETE_UNIT_WEIGHT_KN_M3).toBe(24.5);
    // Rectangular 300 x 600 mm -> Ac = 0.18 m2 -> sw = 24.5 * 0.18 = 4.41 kN/m
    const rect = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      sectionType: 'rectangular',
      widthMm: 300,
      depthMm: 600,
      includeSelfWeight: true,
    });
    expectWithinRel(rect.selfWeight_kNm, 4.41, 1e-4);

    // T-Beam bw=300, h=600, manual beff=1200, hf=150 -> Ac = 0.18 + 0.9*0.15 = 0.315 m2 -> sw = 7.7175 kN/m
    const tbeam = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      sectionType: 't-beam',
      flangeWidthMode: 'manual',
      flangeWidthMm: 1200,
      flangeThicknessMm: 150,
      widthMm: 300,
      depthMm: 600,
      includeSelfWeight: true,
    });
    expectWithinRel(tbeam.selfWeight_kNm, 7.7175, 1e-4);
  });

  it('computes effective flange width b_eff strictly per HK CoP Concrete 2013 Cl. 5.2.1.2(a) Eq. 5.1-5.3', () => {
    // Simply-supported T-beam: L=8.0m -> lpi=8000mm, bw=350, bi=2400
    // beff,i = min(0.2*2400 + 0.1*8000 = 1280, 0.2*8000 = 1600, 2400) = 1280 mm
    // T-beam beff = 350 + 2*1280 = 2910 mm; L-beam beff = 350 + 1280 = 1630 mm
    const tRes = calcEffectiveFlangeWidthHK2013({
      sectionType: 't-beam',
      bwMm: 350,
      flangeWidthMode: 'auto',
      manualFlangeWidthMm: 1000,
      slabClearDistMm: 2400,
      govSpanM: 8.0,
      leftSupport: 'pinned',
      rightSupport: 'roller',
      spanCount: 1,
    });
    expectWithinRel(tRes.beffMm, 2910, 1e-4);

    const lRes = calcEffectiveFlangeWidthHK2013({
      sectionType: 'l-beam',
      bwMm: 350,
      flangeWidthMode: 'auto',
      manualFlangeWidthMm: 1000,
      slabClearDistMm: 2400,
      govSpanM: 8.0,
      leftSupport: 'pinned',
      rightSupport: 'roller',
      spanCount: 1,
    });
    expectWithinRel(lRes.beffMm, 1630, 1e-4);
  });

  it('designs Flanged T-beam across all regimes: NA in flange, NA in web Eq. 6.17-6.18, Doubly flanged & Hogging flange-in-tension', () => {
    // Case 1: NA in flange (small sagging moment) -> behaves as rectangular with b = beff
    const inFlange = designBeamFlexureHK2013({
      M_kNm: 250,
      b: 300,
      d: 530,
      d_prime: 50,
      h: 600,
      fcu: 40,
      fy: 500,
      sectionType: 't-beam',
      beff: 1200,
      hf: 150,
      momentSign: 'sagging',
    });
    expect(inFlange.flangeCondition).toBe('na-in-flange');
    expect(inFlange.mode).toBe('singly_reinforced');
    expect(inFlange.bComp_mm).toBe(1200);

    // Case 2: NA in web, singly reinforced -> exact HKCP-2020 Cl. 6.1.2.4(d) Eq. 6.17 & Eq. 6.18
    // bw=300, beff=900, hf=100, d=530, fcu=40, M=850 kNm
    // beta_f = 0.45*(100/530)*(1 - 300/900)*(1 - 100/1060) + 0.156*(300/900) = 0.051265 + 0.052 = 0.103265
    // Mf_lim = 0.103265 * 40 * 900 * 530^2 / 1e6 = 1044.27 kNm >= 850 kNm
    // Eq. 6.17: As = (850e6 + 0.10*40*300*530*(0.45*530 - 100)) / (0.87*500*(530 - 50))
    //              = (850e6 + 88.1496e6) / 208800 = 4493.05 mm2
    const inWebSingly = designBeamFlexureHK2013({
      M_kNm: 850,
      b: 300,
      d: 530,
      d_prime: 50,
      h: 600,
      fcu: 40,
      fy: 500,
      sectionType: 't-beam',
      beff: 900,
      hf: 100,
      momentSign: 'sagging',
    });
    expect(inWebSingly.flangeCondition).toBe('na-in-web-singly');
    expect(inWebSingly.mode).toBe('singly_reinforced');
    expectWithinRel(inWebSingly.beta_f!, 0.103265, 1e-3);
    expectWithinRel(inWebSingly.As_req_mm2, 4493.05, 1e-3);

    // Case 3: M > beta_f * fcu * beff * d^2 -> Doubly reinforced flanged beam (As' > 0)
    const inWebDoubly = designBeamFlexureHK2013({
      M_kNm: 1200,
      b: 300,
      d: 530,
      d_prime: 50,
      h: 600,
      fcu: 40,
      fy: 500,
      sectionType: 't-beam',
      beff: 900,
      hf: 100,
      momentSign: 'sagging',
    });
    expect(inWebDoubly.flangeCondition).toBe('na-in-web-doubly');
    expect(inWebDoubly.mode).toBe('doubly_reinforced');
    expect(inWebDoubly.As_prime_req_mm2).toBeGreaterThan(500);

    // Case 4: Hogging zone -> top flange in tension, web bw in compression & Table 9.1(ii) 0.26% min steel
    const hog = designBeamFlexureHK2013({
      M_kNm: 250,
      b: 300,
      d: 530,
      d_prime: 50,
      h: 600,
      fcu: 40,
      fy: 500,
      sectionType: 't-beam',
      beff: 1200,
      hf: 150,
      momentSign: 'hogging',
    });
    expect(hog.flangeCondition).toBe('flange-in-tension');
    expect(hog.bComp_mm).toBe(300);
    // Table 9.1(ii) T-beam fy=500 -> 0.26% * alpha_min * bw * h
    const alphaMin40 = Math.max((40 * Math.pow(40, 2 / 3)) / 500, 1.0);
    expectWithinRel(hog.As_min_mm2, 0.0026 * alphaMin40 * 300 * 600, 1e-3);
  });

  it('matches exact analytical solutions for independent Fixed-Fixed and Fixed-Pinned end supports', () => {
    // Fixed-Fixed single span L=6m under pure UDL wd=14 kN/m:
    // Exact M_end = -wL^2/12 = -42.0 kNm, M_mid = +wL^2/24 = +21.0 kNm
    const ff = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      supportType: 'simply-supported',
      leftSupport: 'fixed',
      rightSupport: 'fixed',
      spanM: 6.0,
      includeSelfWeight: false,
      gkExtra: 10,
      qk: 0,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
      loadCases: undefined,
    });
    expectWithinRel(Math.abs(ff.maxHogging_kNm), 42.0);
    expectWithinRel(ff.maxSagging_kNm, 21.0);

    // Fixed-Pinned (propped cantilever) L=8m under pure UDL wd=14 kN/m:
    // Exact M_fixed = -wL^2/8 = -112.0 kNm, R_left = 5wL/8 = 70 kN, R_right = 3wL/8 = 42 kN
    const fp = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      supportType: 'simply-supported',
      leftSupport: 'fixed',
      rightSupport: 'pinned',
      spanM: 8.0,
      includeSelfWeight: false,
      gkExtra: 10,
      qk: 0,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
      loadCases: undefined,
    });
    expectWithinRel(Math.abs(fp.maxHogging_kNm), 112.0);
    expectWithinRel(fp.reactions_kN[0], 70.0);
    expectWithinRel(fp.reactions_kN[1], 42.0);
  });

  it('matches exact Three-Moment Equation for unequal continuous spans (4m + 8m)', () => {
    // 2-span unequal continuous beam: L1 = 4m, L2 = 8m, pinned-roller outer supports, pure UDL wd = 14 kN/m
    // Three-moment equation: 2*M_B*(L1+L2) = -w*(L1^3 + L2^3)/4
    // M_B = -14 * (64 + 512) / (8 * 12) = -84.0 kNm
    const unequal = analyzeBeam({
      ...HK_BEAM_PRESETS.officeContinuous.inputs,
      supportType: 'continuous',
      spanCount: 2,
      spanMode: 'unequal',
      spanLengthsM: [4.0, 8.0],
      leftSupport: 'pinned',
      rightSupport: 'roller',
      includeSelfWeight: false,
      gkExtra: 10,
      qk: 0,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
      redistributionPct: 0,
      loadCases: undefined,
    });
    expect(unequal.totalLengthM).toBe(12.0);
    expectWithinRel(Math.abs(unequal.maxHogging_kNm), 84.0);
    const sumR = unequal.reactions_kN.reduce((a, b) => a + b, 0);
    expectWithinRel(sumR, 14 * 12, 1e-4);
  });

  it('computes Multi-Load-Case Pattern Envelope strictly bounding every enabled load case', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.officeContinuous.inputs,
      loadCases: createDefaultBeamLoadCases(true),
      activeLoadCaseId: 'envelope',
    });
    expect(res.loadCaseResults.length).toBe(4);
    const lc1 = res.loadCaseResults.find((c) => c.id === 'LC1')!;
    const lc2 = res.loadCaseResults.find((c) => c.id === 'LC2')!;
    // Pattern loading (LC2 odd spans loaded) must amplify sagging moment beyond uniform LC1
    expect(res.maxSagging_kNm).toBeGreaterThanOrEqual(lc1.maxSagging_kNm);
    expect(res.maxSagging_kNm).toBeGreaterThanOrEqual(lc2.maxSagging_kNm);
    // Every station envelope must strictly contain every individual case
    for (let i = 0; i < res.stations.length; i++) {
      const st = res.stations[i];
      for (const lcr of res.loadCaseResults) {
        expect(st.M_envMax).toBeGreaterThanOrEqual(lcr.stations[i].M - 1e-6);
        expect(st.M_envMin).toBeLessThanOrEqual(lcr.stations[i].M + 1e-6);
      }
    }
  });

  it('FIX: displays Doubly Reinforced formula (not Singly) when K > K\' (e.g. K > 0.156)', () => {
    const heavyDoubly = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      sectionType: 'rectangular',
      widthMm: 300,
      depthMm: 500,
      fcu: 35,
      gkExtra: 45,
      qk: 45,
      loadCases: undefined,
    });
    expect(heavyDoubly.flexure.K).toBeGreaterThan(0.156);
    expect(heavyDoubly.flexure.mode).toBe('doubly_reinforced');
    const kStep = heavyDoubly.steps.find((s) => s.stepId === 'beam.flexure.k_factor')!;
    expect(kStep.formulaLatex).toContain('Doubly Reinforced');
    expect(kStep.formulaLatex).not.toContain('Singly');
    expect(kStep.substitutionLatex).toContain('Doubly');
  });
});

describe('v0.17.0 Exact 0.45 fcu Rectangular Stress-Block Flexural Capacity (Mu_cap_kNm)', () => {
  it('BM1 singly-reinforced rectangular (3T25): exact equilibrium gives 307.30 kN·m (not linear 321.70 kN·m) and excludes top carrier bars', () => {
    const bm1 = analyzeBeam({
      ...HK_BEAM_PRESETS.residential.inputs,
      tdlGkPeak: 0,
      tdlQkPeak: 0,
      pointLoadGk: 0,
      pointLoadQk: 0,
    });
    // Exact check: As_prov = 3 * pi * 25^2 / 4 = 1472.6216 mm^2
    // T = 0.87 * 500 * 1472.6216 = 640590.38 N
    // s = T / (0.45 * 35 * 300) = 135.5747 mm; z = 547.5 - s/2 = 479.7127 mm
    // Mu = T * z / 1e6 = 307.2993 kN·m
    expect(bm1.flexure.mode).toBe('singly_reinforced');
    expectWithinRel(bm1.flexure.Mu_cap_kNm, 307.2993, 1e-4);

    // Changing nominal top carrier bars in singly-reinforced mode must NOT inflate Mu
    const bigCarriers = designBeamFlexureHK2013({
      M_kNm: 214.983,
      b: 300,
      d: 547.5,
      d_prime: 48,
      h: 600,
      fcu: 35,
      fy: 500,
      mainBarDia: 25,
      compBarDia: 32,
      asProvMode: 'manual',
      manualBarCount: 3,
      manualCompBarCount: 6,
    });
    expect(bigCarriers.mode).toBe('singly_reinforced');
    expect(bigCarriers.Mu_cap_kNm).toBeCloseTo(307.2993, 2);
  });

  it('caps over-reinforced singly-reinforced rectangular section at balanced concrete capacity K\' fcu b d²', () => {
    const over = designBeamFlexureHK2013({
      M_kNm: 214.983,
      b: 300,
      d: 547.5,
      d_prime: 48,
      h: 600,
      fcu: 35,
      fy: 500,
      mainBarDia: 40,
      compBarDia: 16,
      asProvMode: 'manual',
      manualBarCount: 6, // 7539.8 mm² >> balanced steel
      manualCompBarCount: 2,
    });
    const Mu_bal = (0.156 * 35 * 300 * 547.5 * 547.5) / 1e6; // 491.0007 kNm
    expectWithinRel(over.Mu_cap_kNm, Mu_bal, 1e-4);
  });

  it('handles flanged T-beam sagging both when stress block stays in flange and when large As_prov pushes stress block into web', () => {
    // 1. Light steel -> s <= hf (flange block)
    const inFlange = calcProvidedFlexuralCapacityHK2013({
      bw: 300,
      beff: 1500,
      hf: 150,
      d: 550,
      d_prime: 50,
      fcu: 35,
      fy: 500,
      As_prov_mm2: 2000,
      As_prime_eff_mm2: 0,
      K_prime: 0.156,
      stressBlockFactor: 0.9,
      alpha_z: 0.45,
      eps_cu: 0.0035,
    });
    // T = 870 kN, s = 870e3 / (0.45*35*1500) = 36.825 mm < 150 mm; d-s/2 = 531.59 > 0.95*550=522.5 -> 0.95d cap!
    expect(inFlange.s_cap_mm).toBeLessThan(150);
    expectWithinRel(inFlange.Mu_cap_kNm, (870_000 * 0.95 * 550) / 1e6, 1e-4);

    // 2. Heavy steel -> s > hf (extends into web)
    // C_flange_full = 0.45 * 35 * 1500 * 150 = 3,543,750 N (needs As > 8146 mm²)
    const inWeb = calcProvidedFlexuralCapacityHK2013({
      bw: 300,
      beff: 1000,
      hf: 100,
      d: 530,
      d_prime: 50,
      fcu: 40,
      fy: 500,
      As_prov_mm2: 4800, // T = 2,088,000 N > C_flange_full (0.45*40*1000*100 = 1,800,000 N)
      As_prime_eff_mm2: 0,
      K_prime: 0.156,
      stressBlockFactor: 0.9,
      alpha_z: 0.45,
      eps_cu: 0.0035,
    });
    // Cc_ovh = 0.45*40*700*100 = 1,260,000 N; remaining web = 828,000 N -> s = 828,000 / (0.45*40*300) = 153.333 mm
    // M = 1,260,000*(530-50) + 828,000*(530-76.6667) = 604.8e6 + 375.36e6 = 980.16 kNm
    expect(inWeb.s_cap_mm).toBeGreaterThan(100);
    expectWithinRel(inWeb.Mu_cap_kNm, 980.16, 1e-4);
  });

  it('doubly-reinforced section uses strain-compatible f_sc (catching unyielded compression steel in C80 / high redistribution)', () => {
    // High redistribution beta_b = 0.70 (IVE CH4 p.35 scenario: fcu=40, b=550, d=570, d'=70)
    // K' = 0.402*(0.7-0.4) - 0.18*(0.3)^2 = 0.1044 -> x_max ~ 172.1 mm -> d'/x_max = 0.407 > 0.379 -> f_sc < 435 MPa!
    const K_prime_30 = 0.402 * 0.3 - 0.18 * 0.09;
    const res = calcProvidedFlexuralCapacityHK2013({
      bw: 550,
      beff: 550,
      hf: 0,
      d: 570,
      d_prime: 70,
      fcu: 40,
      fy: 500,
      As_prov_mm2: 6000,
      As_prime_eff_mm2: 3496,
      K_prime: K_prime_30,
      stressBlockFactor: 0.9,
      alpha_z: 0.45,
      eps_cu: 0.0035,
    });
    expect(res.fsc_cap_MPa).toBeGreaterThan(350);
    expect(res.fsc_cap_MPa).toBeLessThan(0.87 * 500);
    // Must be strictly less than naive 0.87*fy assumption
    const naiveCap = (K_prime_30 * 40 * 550 * 570 * 570 + 0.87 * 500 * 3496 * 500) / 1e6;
    expect(res.Mu_cap_kNm).toBeLessThan(naiveCap);
  });
});

