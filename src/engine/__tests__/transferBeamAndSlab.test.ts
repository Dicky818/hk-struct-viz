import { describe, expect, it } from 'vitest';
import { analyzeBeam, HK_BEAM_PRESETS } from '../beamSolver';
import { analyzeSlab } from '../slabSolver';
import { HK_SLAB_PRESETS } from '../../store/useSlabStore';

describe('Transfer Beam — HK BD CoP 2013 + Apr 2024 Amend. Cl. 6.9 STM Benchmarks', () => {
  it('TB-01: HK Podium Deep Transfer Beam preset matches independent Python benchmark (<0.5% error)', () => {
    const res = analyzeBeam(HK_BEAM_PRESETS.transferBeam.inputs);
    expect(res.transferBeam).toBeDefined();
    const tb = res.transferBeam!;

    // Geometry & Deep-Beam Regime (Cl. 5.2.1.1(a) & Cl. 6.1.2.1(a))
    expect(tb.isDeepBeam).toBe(true);
    expect(tb.regime).toBe('DEEP_BEAM_STM');
    expect(tb.clearSpanMm).toBeCloseTo(5000, 1);
    expect(tb.l0OverH).toBeCloseTo(5000 / 2600, 3); // 1.923 <= 2.0
    expect(tb.avMinMm).toBeCloseTo(2050, 1);
    expect(tb.shortShearSpanApplicable).toBe(true);

    // Cl. 6.9.2 Strut Angle within 25..60 deg
    expect(tb.zStmMm).toBeCloseTo(2136.9, 1);
    expect(tb.thetaLeftDeg).toBeCloseTo(35.46, 1);
    expect(tb.thetaWithin25To60).toBe(true);

    // Cl. 6.9.3.1 - 6.9.3.3 Official HK BD Apr 2024 Stress Limits (fcu = 50, m = 1.0)
    expect(tb.fceStrutMPa).toBeCloseTo(16.0, 4); // 0.32 * 50 (Eq. 6.74)
    expect(tb.fceNodeCCC_MPa).toBeCloseTo(22.5, 4); // 0.45 * 50 (Eq. 6.75)
    expect(tb.fceNodeCCT_MPa).toBeCloseTo(20.0, 4); // 0.40 * 50 (Eq. 6.76)
    expect(tb.fcbBedded_MPa).toBeCloseTo(20.0, 4); // 0.40 * 50 (Eq. 6.79)

    // Forces & Tie Demand (Cl. 6.9.3.4 Eq. 6.81)
    expect(tb.Pd_col_kN).toBeCloseTo(6080, 1);
    expect(tb.T_tie_kN).toBeCloseTo(4579.9, 0);
    expect(tb.As_tie_req_mm2).toBeCloseTo(10528.5, 0);
    expect(tb.As_tie_prov_mm2).toBeCloseTo(12 * Math.PI * 20 * 20, 0);
    expect(tb.tieUtilRatio).toBeLessThan(1.0);

    // Strut & Bearing Stresses
    expect(tb.sigmaStrutMPa).toBeCloseTo(8.34, 1);
    expect(tb.sigmaNodeTopCCC_MPa).toBeCloseTo(7.51, 1);
    expect(tb.sigmaNodeSupCCT_MPa).toBeCloseTo(3.48, 1);

    // Cl. 6.9.3.5 Orthogonal Web Steel >= 0.25% & Cl. 5.5(g) Hs/700
    expect(tb.webRhoProvidedPct).toBeGreaterThanOrEqual(0.25);
    expect(tb.webSteelOk).toBe(true);
    expect(tb.lateralDriftLimitMm).toBeCloseTo(5500 / 700, 2);

    // Traceable provenance steps emitted
    const stepIds = res.steps.map((s) => s.stepId);
    expect(stepIds).toContain('beam.transfer.regime');
    expect(stepIds).toContain('beam.transfer.stm_strut_nodes');
    expect(stepIds).toContain('beam.transfer.stm_tie_web');
    expect(stepIds).toContain('beam.transfer.short_shear');
    expect(tb.status).toBe('PASS');
  });

  it('TB-02: Fail-closed when bottom STM tie steel As,prov < As,tie_req (Eq. 6.81)', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      asProvMode: 'manual',
      mainBarCount: 6, // 6T40 = 7540 mm2 < 10528.5 mm2 required by STM tie
    });
    expect(res.transferBeam?.tieUtilRatio).toBeGreaterThan(1.0);
    expect(res.transferBeam?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TB-03: Fail-closed when orthogonal web steel falls below Cl. 6.9.3.5 0.25% minimum', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      transferWebBarDia: 12,
      transferWebSpacingMm: 250, // 2 * 113.1 / (1000 * 250) = 0.090% < 0.25%
    });
    expect(res.transferBeam?.webSteelOk).toBe(false);
    expect(res.transferBeam?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TB-04: Fail-closed when upper transferred column bearing exceeds Eq. 6.79 (0.40 fcu)', () => {
    const res = analyzeBeam({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      pointLoadGk: 9500,
      pointLoadQk: 3000, // Pd = 18100 kN on 900x900 = 22.35 MPa > 20.0 MPa
    });
    expect(res.transferBeam?.topBearingUtilRatio).toBeGreaterThan(1.0);
    expect(res.transferBeam?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TB-05: Non-transfer beam preset remains 100% untouched without transferBeam payload', () => {
    const res = analyzeBeam(HK_BEAM_PRESETS.residential.inputs);
    expect(res.transferBeam).toBeUndefined();
    expect(res.steps.some((s) => s.stepId.startsWith('beam.transfer.'))).toBe(false);
  });
});

describe('Transfer Slab / Transfer Plate — HK BD CoP 2013 + Apr 2024 Cl. 6.9 Benchmarks', () => {
  it('TS-01: HK High-Rise Transfer Plate preset matches independent Python benchmark (<0.5% error)', () => {
    const res = analyzeSlab(HK_SLAB_PRESETS.transfer_plate.inputs);
    expect(res.slabType).toBe('transfer-slab');
    expect(res.transferSlab).toBeDefined();
    const tp = res.transferSlab!;

    // Multi-layer effective depth (2 layers T32, pitch = 32 + 50 = 82 mm)
    expect(tp.barLayers).toBe(2);
    expect(tp.layerPitchMm).toBe(82);
    expect(tp.dxMultiMm).toBeCloseTo(2200 - (50 + 16 + 0.5 * 82), 1); // 2093 mm
    expect(tp.dyMultiMm).toBeCloseTo(2093 - 32, 1); // 2061 mm
    expect(tp.dAvgMm).toBeCloseTo(2077, 1);

    // Self-weight & Transferred Gravity
    expect(tp.plateSelfWeightKPa).toBeCloseTo(2.2 * 24.5, 2); // 53.90 kPa
    expect(tp.wUlsKPa).toBeCloseTo(1.4 * (53.9 + 5.0) + 1.6 * 5.0, 2); // 90.46 kPa
    expect(tp.N_up_ULS_kN).toBeCloseTo(1.4 * 6500 + 1.6 * 1800, 1); // 11980 kN
    expect(tp.V_lower_ULS_kN).toBeCloseTo(11980 + 90.46 * 8.4 * 8.4, 0); // 18362.9 kN

    // Dual Punching Shear (Cl. 6.1.5.7 Eq. 6.42 & Table 6.3)
    const vMaxExp = Math.min(0.8 * Math.sqrt(50), 7.0);
    expect(tp.upperPunching.vMaxLimitMPa).toBeCloseTo(vMaxExp, 3);
    expect(tp.upperPunching.u0Mm).toBe(3600);
    expect(tp.upperPunching.v0FaceMPa).toBeCloseTo((1.15 * 11980 * 1000) / (3600 * 2077), 2);
    expect(tp.lowerPunching.u0Mm).toBe(4800);
    expect(tp.lowerPunching.v0FaceMPa).toBeCloseTo((1.15 * tp.V_lower_ULS_kN * 1000) / (4800 * 2077), 2);
    expect(tp.upperPunching.status).toBe('PASS');
    expect(tp.lowerPunching.status).toBe('PASS');

    // 3D Strut-and-Tie Model (Cl. 6.9 Apr 2024 Amend.)
    expect(tp.zStmMm).toBeCloseTo(0.85 * 2077, 1); // 1765.45 mm
    expect(tp.thetaDeg).toBeCloseTo((Math.atan2(1765.45, 3000) * 180) / Math.PI, 1); // 30.48 deg
    expect(tp.thetaWithin25To60).toBe(true);
    expect(tp.fceStrutMPa).toBeCloseTo(16.0, 4); // 0.32 * 50
    expect(tp.fcbBeddedMPa).toBeCloseTo(20.0, 4); // 0.40 * 50
    expect(tp.sigmaBearUpperMPa).toBeCloseTo((11980 * 1000) / (900 * 900), 2); // 14.79 MPa <= 20
    expect(tp.sigmaBearLowerMPa).toBeCloseTo((tp.V_lower_ULS_kN * 1000) / (1200 * 1200), 2); // 12.75 MPa <= 20
    expect(tp.stmMinSteelOk).toBe(true);
    expect(tp.isMassConcrete).toBe(true);
    expect(tp.lateralDriftLimitMm).toBeCloseTo(6000 / 700, 2);

    // Traceable provenance steps emitted
    const stepIds = res.steps.map((s) => s.stepId);
    expect(stepIds).toContain('slab.transfer.loads_depth');
    expect(stepIds).toContain('slab.transfer.dual_punching');
    expect(stepIds).toContain('slab.transfer.stm_3d');
    expect(stepIds).toContain('slab.flexure.governing');
    expect(tp.status).toBe('PASS');
    expect(res.overallStatus).toBe('PASS');
  });

  it('TS-02: Fail-closed when upper transferred column causes punching or bearing failure on thin plate', () => {
    const res = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      thicknessMm: 800,
      transferUpperLoadGkKN: 14000,
      transferUpperLoadQkKN: 4000, // N_up_ULS = 26000 kN -> bearing 32.1 MPa > 20 & punching crushing!
    });
    expect(res.transferSlab?.upperPunching.status).toBe('FAIL');
    expect(res.transferSlab?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TS-03: Fail-closed when multi-layer steel is reduced below Table 9.1 / Cl. 6.9.3.5 minimum', () => {
    const res = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      transferBarLayers: 1,
      barDiaX: 16,
      barDiaY: 16,
      topBarDia: 16,
      barSpacingXmm: 200,
      barSpacingYmm: 200,
      topBarSpacingMm: 200,
    });
    expect(res.transferSlab?.stmMinSteelOk).toBe(false);
    expect(res.transferSlab?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TS-04: Toggling includeSelfWeight updates transfer plate self-weight and lower reaction transparently', () => {
    const on = analyzeSlab({ ...HK_SLAB_PRESETS.transfer_plate.inputs, includeSelfWeight: true });
    const off = analyzeSlab({ ...HK_SLAB_PRESETS.transfer_plate.inputs, includeSelfWeight: false });
    expect(on.selfWeightKPa).toBeCloseTo(53.9, 2);
    expect(off.selfWeightKPa).toBe(0);
    expect(on.transferSlab!.V_lower_ULS_kN - off.transferSlab!.V_lower_ULS_kN).toBeCloseTo(
      1.4 * 53.9 * 8.4 * 8.4,
      0
    );
  });
});
