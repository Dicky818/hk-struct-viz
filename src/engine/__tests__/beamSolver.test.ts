import { describe, expect, it } from 'vitest';
import {
  analyzeBeam,
  designBeamFlexureHK2013,
  designBeamShearHK2013,
  HK_BEAM_PRESETS,
} from '../beamSolver';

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

describe('Equilibrium & HK CoP Guardrails', () => {
  it('satisfies vertical static equilibrium across all three support types', () => {
    for (const preset of Object.values(HK_BEAM_PRESETS)) {
      const res = analyzeBeam(preset.inputs);
      const sumReactions = res.reactions_kN.reduce((a, b) => a + b, 0);
      const numPointLoads = preset.inputs.supportType === 'two-span-continuous' ? 2 : 1;
      const totalLoad = res.wd_kNm * res.totalLengthM + numPointLoads * res.Pd_kN;
      expect(Math.abs(sumReactions - totalLoad)).toBeLessThan(1e-4);
      // Every calculation step must carry verified HK BD CoP provenance metadata
      expect(res.steps.length).toBeGreaterThanOrEqual(8);
      for (const step of res.steps) {
        expect(step.copSource.codeTitle.length).toBeGreaterThan(10);
        expect(step.copSource.clause.length).toBeGreaterThan(3);
        expect(step.copSource.pdfPage).toBeGreaterThan(0);
      }
    }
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
      axialNk: 800, // 1.4*800 = 1120 kN > 0.1*35*300*600/1e3 = 630 kN
    });
    expect(res.axialIgnoredOk).toBe(false);
    expect(res.overallStatus).toBe('FAIL');
  });
});
