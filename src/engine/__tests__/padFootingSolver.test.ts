import { describe, expect, it } from 'vitest';
import {
  analyzePadFooting,
  DEFAULT_PAD_FOOTING_INPUTS,
  type PadFootingInputs,
} from '../padFootingSolver';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('Stage C: Single-Column Rectangular RC Pad Footing (HK BD Foundation 2017 & Concrete 2013)', () => {
  it('PF1: Concentric square footing matches exact hand calculation and maintains integral equilibrium', () => {
    const res = analyzePadFooting(clone(DEFAULT_PAD_FOOTING_INPUTS));
    expect(res.blocked).toBe(false);
    expect(res.verdicts.slsBearing).toBe('PASS');
    expect(res.verdicts.ulsFlexureX).toBe('PASS');
    expect(res.verdicts.ulsFlexureY).toBe('PASS');
    expect(res.verdicts.ulsOneWayShearX).toBe('PASS');
    expect(res.verdicts.ulsOneWayShearY).toBe('PASS');
    expect(res.verdicts.ulsPunching).toBe('PASS');
    // Honest unassessed checks NEVER hidden
    expect(res.verdicts.settlement).toBe('NOT_ASSESSED');
    expect(res.verdicts.slidingOverturning).toBe('NOT_ASSESSED');

    // Hand check: A = 2.4*2.4 = 5.76 m², q_sw = 24.5*0.55 = 13.475 kPa, q_soil = 18*0.4 = 7.2 kPa
    // q_gross = 900/5.76 + 13.475 + 7.2 = 156.25 + 20.675 = 176.925 kPa
    expect(res.sls.grossCorners.qMax).toBeCloseTo(176.925, 4);
    expect(res.sls.grossCorners.qMin).toBeCloseTo(176.925, 4);
    expect(res.sls.integralEquilibriumResidualKN).toBeLessThan(1e-9);

    // ULS net: p = 1320/5.76 = 229.1667 kPa; a = (2.4-0.45)/2 = 0.975 m
    // M_ux = 2.4 * 229.1667 * 0.975^2 / 2 = 261.421875 kNm
    expect(res.uls.flexureX.momentKNm).toBeCloseTo(261.421875, 4);
    expect(res.uls.flexureY.momentKNm).toBeCloseTo(261.421875, 4);
  });

  it('PF2: Uniaxial eccentric footing inside middle-third satisfies trapezoidal integral equilibrium', () => {
    const inp: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      soilBearingKPa: 300,
      lxM: 2.8,
      lyM: 2.4,
      thicknessMm: 600,
      nSlsKN: 1000,
      mxSlsKNm: 280,
      mySlsKNm: 0,
      nUlsKN: 1450,
      mxUlsKNm: 400,
      myUlsKNm: 0,
    };
    const res = analyzePadFooting(inp);
    expect(res.blocked).toBe(false);
    expect(res.sls.grossCorners.qMin).toBeGreaterThan(0);
    expect(res.sls.grossCorners.qMax).toBeGreaterThan(res.sls.grossCorners.qAvg);
    expect(res.sls.integralEquilibriumResidualKN).toBeLessThan(1e-9);
    expect(res.sls.integralMomentXResidualKNm).toBeLessThan(1e-9);
    expect(res.verdicts.slsBearing).toBe('PASS');
    // Eccentricity warns on punching without blindly applying flat-slab beta
    expect(res.verdicts.ulsPunching).toBe('WARN');
  });

  it('PF3: Exact middle-third boundary (q_min = 0 kPa) triggers WARN without blocking', () => {
    // A=5.76, sw+soil=20.675 kPa -> overburden = 119.088 kN. Choose N_sls = 880.912 kN -> N_tot = 1000.000 kN
    // Middle third e_x = Lx / 6 = 0.40 m -> Mx_sls = 400.000 kNm -> q_min = 0.000 kPa exactly!
    const inp: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      soilBearingKPa: 380,
      nSlsKN: 880.912,
      mxSlsKNm: 400,
      mySlsKNm: 0,
      nUlsKN: 1320,
      mxUlsKNm: 500, // e_uls = 0.3788 < 0.40 (full contact)
      myUlsKNm: 0,
    };
    const res = analyzePadFooting(inp);
    expect(res.blocked).toBe(false);
    expect(res.sls.atMiddleThirdBoundary).toBe(true);
    expect(res.sls.grossCorners.qMin).toBeCloseTo(0, 4);
    expect(res.verdicts.slsBearing).toBe('WARN');
  });

  it('PF4: Partial uplift (q_min < 0) triggers Fail-Closed BLOCKED without clamping negative pressure to zero', () => {
    const inp: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      nSlsKN: 700,
      mxSlsKNm: 420,
      mySlsKNm: 180,
      nUlsKN: 1000,
      mxUlsKNm: 600,
      myUlsKNm: 260,
    };
    const res = analyzePadFooting(inp);
    expect(res.blocked).toBe(true);
    expect(res.sls.upliftDetected).toBe(true);
    expect(res.sls.grossCorners.qMin).toBeLessThan(0); // NOT clamped to 0!
    expect(res.verdicts.slsBearing).toBe('BLOCKED');
    expect(res.verdicts.ulsFlexureX).toBe('BLOCKED');
    expect(res.verdicts.ulsPunching).toBe('BLOCKED');
  });

  it('PF5: Thin footing fails punching shear at h=350mm and recovers PASS when thickened to h=550mm', () => {
    const thin: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      lxM: 2.6,
      lyM: 2.6,
      thicknessMm: 350,
      colCxMm: 400,
      colCyMm: 400,
      nSlsKN: 1100,
      nUlsKN: 1650,
      barDiaX: 20,
      barSpacingXMm: 150,
      barDiaY: 20,
      barSpacingYMm: 150,
    };
    const resThin = analyzePadFooting(thin);
    expect(resThin.verdicts.ulsPunching).toBe('FAIL');

    const thick: PadFootingInputs = { ...thin, thicknessMm: 550 };
    const resThick = analyzePadFooting(thick);
    expect(resThick.verdicts.ulsPunching).toBe('PASS');
    expect(resThick.verdicts.ulsOneWayShearX).toBe('PASS');
  });

  it('Missing soil allowable bearing pressure or provenance fails closed (never fakes PASS)', () => {
    const missingQa = analyzePadFooting({ ...clone(DEFAULT_PAD_FOOTING_INPUTS), soilBearingKPa: null });
    expect(missingQa.blocked).toBe(true);
    expect(missingQa.verdicts.slsBearing).toBe('BLOCKED');

    const missingProv = analyzePadFooting({ ...clone(DEFAULT_PAD_FOOTING_INPUTS), soilProvenanceNote: '   ' });
    expect(missingProv.blocked).toBe(true);
    expect(missingProv.verdicts.slsBearing).toBe('BLOCKED');
  });

  it('90° rotation invariance & moment sign-reversal symmetry hold exactly', () => {
    const base: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      lxM: 2.8,
      lyM: 2.2,
      colCxMm: 500,
      colCyMm: 350,
      layerOrder: 'mean-symmetric',
      nSlsKN: 950,
      mxSlsKNm: 180,
      mySlsKNm: 90,
      nUlsKN: 1400,
      mxUlsKNm: 260,
      myUlsKNm: 130,
    };
    const rot90: PadFootingInputs = {
      ...base,
      lxM: base.lyM,
      lyM: base.lxM,
      colCxMm: base.colCyMm,
      colCyMm: base.colCxMm,
      mxSlsKNm: base.mySlsKNm,
      mySlsKNm: base.mxSlsKNm,
      mxUlsKNm: base.myUlsKNm,
      myUlsKNm: base.mxUlsKNm,
    };
    const rBase = analyzePadFooting(base);
    const rRot = analyzePadFooting(rot90);
    expect(rBase.sls.grossCorners.qMax).toBeCloseTo(rRot.sls.grossCorners.qMax, 8);
    expect(rBase.sls.grossCorners.qMin).toBeCloseTo(rRot.sls.grossCorners.qMin, 8);
    expect(rBase.uls.flexureX.momentKNm).toBeCloseTo(rRot.uls.flexureY.momentKNm, 8);
    expect(rBase.uls.flexureY.momentKNm).toBeCloseTo(rRot.uls.flexureX.momentKNm, 8);
    expect(rBase.uls.oneWayShearX.vMPa).toBeCloseTo(rRot.uls.oneWayShearY.vMPa, 8);
    expect(rBase.uls.punching.v1MPa).toBeCloseTo(rRot.uls.punching.v1MPa, 8);

    // Sign reversal symmetry: (-Mx, -My) yields identical qMax, qMin, Mux, Muy
    const flipped = analyzePadFooting({
      ...base,
      mxSlsKNm: -base.mxSlsKNm,
      mySlsKNm: -base.mySlsKNm,
      mxUlsKNm: -base.mxUlsKNm,
      myUlsKNm: -base.myUlsKNm,
    });
    expect(flipped.sls.grossCorners.qMax).toBeCloseTo(rBase.sls.grossCorners.qMax, 8);
    expect(flipped.sls.grossCorners.qMin).toBeCloseTo(rBase.sls.grossCorners.qMin, 8);
    expect(flipped.uls.flexureX.momentKNm).toBeCloseTo(rBase.uls.flexureX.momentKNm, 8);
  });

  it('Marks 1.5d punching perimeter as NOT_ASSESSED when perimeter extends outside compact footing', () => {
    const compact: PadFootingInputs = {
      ...clone(DEFAULT_PAD_FOOTING_INPUTS),
      lxM: 1.4,
      lyM: 1.4,
      thicknessMm: 550,
      colCxMm: 450,
      colCyMm: 450,
      nSlsKN: 350,
      nUlsKN: 520,
    };
    const res = analyzePadFooting(compact);
    expect(res.uls.punching.perimeterInsideFooting).toBe(false);
    expect(res.verdicts.ulsPunching).toBe('NOT_ASSESSED');
  });
});
