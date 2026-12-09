import { describe, expect, it } from 'vitest';
import { analyzeBeam, HK_BEAM_PRESETS } from '../beamSolver';
import { analyzeSlab } from '../slabSolver';
import { HK_SLAB_PRESETS } from '../../store/useSlabStore';
import type { BeamInputs } from '../../types/structural';
import type { SlabInputs } from '../../types/slab';

describe('Transfer Beam — HK BD CoP 2013 + Apr 2024 Amend. Cl. 6.9 P0/P1 Benchmarks', () => {
  it('TB-01: HK Podium Deep Transfer Beam preset matches hand calc & never emits unqualified global PASS', () => {
    const res = analyzeBeam(HK_BEAM_PRESETS.transferBeam.inputs);
    expect(res.transferBeam).toBeDefined();
    const tb = res.transferBeam!;

    // Geometry & Deep-Beam Regime (Cl. 5.2.1.1(a) L/h <= 2.0 vs l0/h)
    expect(tb.clearSpanMm).toBeCloseTo(5000, 1);
    expect(tb.l0OverH).toBeCloseTo(5000 / 2600, 3);
    expect(tb.spanOverH).toBeCloseTo(6000 / 2600, 3);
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

    // P0 Honesty Gate: local checks pass, global verdict is NOT_ASSESSED (never unqualified PASS)
    expect(tb.localCheckStatus).toBe('PASS');
    expect(tb.status).toBe('NOT_ASSESSED');
    expect(res.overallStatus).toBe('NOT_ASSESSED');

    // Traceable provenance steps emitted with verified PDF pages
    const stepIds = res.steps.map((s) => s.stepId);
    expect(stepIds).toContain('beam.transfer.regime');
    expect(stepIds).toContain('beam.transfer.stm_strut_nodes');
    expect(stepIds).toContain('beam.transfer.stm_tie_web');
    expect(stepIds).toContain('beam.transfer.short_shear');
    expect(stepIds).toContain('beam.transfer.scope_gate');

    const regimeStep = res.steps.find((s) => s.stepId === 'beam.transfer.regime')!;
    expect(regimeStep.copSource.pdfPage).toBe(6); // Apr 2024 Amend. p.6 (Cl. 6.9.2), with sourcePages [36, 43] -> PDF 50/57
    expect(regimeStep.sourcePages).toEqual([36, 43]);
    const stmStep = res.steps.find((s) => s.stepId === 'beam.transfer.stm_strut_nodes')!;
    expect(stmStep.copSource.codeId).toBe('HK-BD-COP-CONC-2013-A2024');
    expect(stmStep.copSource.pdfPage).toBe(7); // Apr 2024 Amend. p.7
  });

  it('TB-ENV-AB / TB-ENV-BA: Coexistent multi-load-case envelope catches extraPoint_kN bearing failure & is order-invariant', () => {
    const lcA = {
      id: 'LC-A',
      name: 'LC-A Base',
      enabled: true,
      gammaG: 1.4,
      gammaGMin: 1.0,
      gammaQ: 1.6,
      patternMode: 'all-spans' as const,
      extraUdl_kNm: 0,
      extraPoint_kN: 0,
      axialScale: 1.4,
    };
    const lcB = {
      id: 'LC-B',
      name: 'LC-B Heavy Column +16000 kN',
      enabled: true,
      gammaG: 1.0,
      gammaGMin: 1.0,
      gammaQ: 1.0,
      patternMode: 'all-spans' as const,
      extraUdl_kNm: 0,
      extraPoint_kN: 16000,
      axialScale: 1.0,
    };

    const base: BeamInputs = {
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      pointLoadGk: 3200,
      pointLoadQk: 1000,
      transferColWidthMm: 900,
      transferColDepthMm: 900,
      fcu: 50,
    };

    const resAB = analyzeBeam({ ...base, loadCases: [lcA, lcB] });
    const resBA = analyzeBeam({ ...base, loadCases: [lcB, lcA] });

    // LC-B has Pd = 1.0*3200 + 1.0*1000 + 16000 = 20200 kN -> 20200e3 / (900*900) = 24.938 MPa > 20.0 MPa FAIL!
    expect(resAB.transferBeam!.Pd_col_kN).toBeCloseTo(20200, 1);
    expect(resAB.transferBeam!.sigmaNodeTopCCC_MPa).toBeCloseTo(20200e3 / (900 * 900), 3);
    expect(resAB.transferBeam!.governingCaseIds.topBearing).toBe('LC-B');
    expect(resAB.transferBeam!.status).toBe('FAIL');
    expect(resAB.overallStatus).toBe('FAIL');

    // Exact order invariance: [LC-A, LC-B] === [LC-B, LC-A]
    expect(resBA.transferBeam!.Pd_col_kN).toBeCloseTo(resAB.transferBeam!.Pd_col_kN, 6);
    expect(resBA.transferBeam!.sigmaNodeTopCCC_MPa).toBeCloseTo(resAB.transferBeam!.sigmaNodeTopCCC_MPa, 6);
    expect(resBA.transferBeam!.sigmaStrutMPa).toBeCloseTo(resAB.transferBeam!.sigmaStrutMPa, 6);
    expect(resBA.transferBeam!.governingCaseIds.topBearing).toBe('LC-B');
    expect(resBA.overallStatus).toBe('FAIL');

    // Disabling LC-B falls back cleanly to LC-A (Pd = 1.4*3200 + 1.6*1000 = 6080 kN -> 7.506 MPa <= 20 MPa)
    const resDisabled = analyzeBeam({
      ...base,
      loadCases: [lcA, { ...lcB, enabled: false }],
    });
    expect(resDisabled.transferBeam!.Pd_col_kN).toBeCloseTo(6080, 1);
    expect(resDisabled.transferBeam!.governingCaseIds.topBearing).toBe('LC-A');
    expect(resDisabled.transferBeam!.localCheckStatus).toBe('PASS');
    expect(resDisabled.overallStatus).toBe('NOT_ASSESSED');
  });

  it('BEAM-offset: Checks BOTH left and right struts and picks the higher stress (right strut governs when shorter)', () => {
    // Load near LEFT support (1.8 m of 6.0 m): shallower RIGHT strut governs (17.32 MPa > 16.0 MPa FAIL),
    // catching the v0.15.1 bug where checking only the left strut (15.72 MPa) falsely passed!
    const resNearLeft = analyzeBeam({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      pointLoadPosM: 1.8,
      pointLoadGk: 8000,
      pointLoadQk: 2000,
    });
    const tbL = resNearLeft.transferBeam!;
    expect(tbL.sigmaStrutRightMPa).toBeGreaterThan(tbL.sigmaStrutLeftMPa);
    expect(tbL.governingStrutSide).toBe('right');
    expect(tbL.sigmaStrutMPa).toBeCloseTo(tbL.sigmaStrutRightMPa, 6);
    expect(tbL.sigmaStrutMPa).toBeGreaterThan(tbL.fceStrutMPa);
    expect(tbL.status).toBe('FAIL');
    expect(resNearLeft.overallStatus).toBe('FAIL');

    // Exact mirror symmetry when load is near RIGHT support (4.2 m of 6.0 m): left strut governs with identical stress
    const resNearRight = analyzeBeam({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      pointLoadPosM: 4.2,
      pointLoadGk: 8000,
      pointLoadQk: 2000,
    });
    const tbR = resNearRight.transferBeam!;
    expect(tbR.governingStrutSide).toBe('left');
    expect(tbR.sigmaStrutMPa).toBeCloseTo(tbL.sigmaStrutMPa, 4);
  });

  it('TB-STRICT-below / TB-STRICT-above: Zero 1e-6 tolerance padding at 0.40 fcu bearing boundary', () => {
    // fcu = 50 -> fcb = 20.0 MPa; 900x900 = 810000 mm2 -> exact limit Pd = 16200 kN
    const mk = (pdKN: number): BeamInputs => ({
      ...HK_BEAM_PRESETS.transferBeam.inputs,
      pointLoadGk: pdKN,
      pointLoadQk: 0,
      transferColWidthMm: 900,
      transferColDepthMm: 900,
      fcu: 50,
      loadCases: [
        {
          id: 'LC1',
          name: 'Unit Factor',
          enabled: true,
          gammaG: 1.0,
          gammaGMin: 1.0,
          gammaQ: 1.0,
          patternMode: 'all-spans',
          extraUdl_kNm: 0,
          extraPoint_kN: 0,
          axialScale: 1.0,
        },
      ],
    });
    // 16199.99 kN -> 19.99998765 MPa <= 20.0 MPa
    const below = analyzeBeam(mk(16199.99));
    // 16200.01 kN -> 20.00001235 MPa > 20.0 MPa (within old 1e-6 padding if ratio 1.0000006!)
    const above = analyzeBeam(mk(16200.01));

    expect(below.transferBeam!.topBearingUtilRatio).toBeLessThanOrEqual(1.0);
    expect(above.transferBeam!.topBearingUtilRatio).toBeGreaterThan(1.0);
    expect(above.transferBeam!.status).toBe('FAIL');
    expect(above.overallStatus).toBe('FAIL');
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
      transferWebSpacingMm: 250,
    });
    expect(res.transferBeam?.webSteelOk).toBe(false);
    expect(res.transferBeam?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TB-05: Non-transfer beam preset remains 100% untouched without transferBeam payload', () => {
    const res = analyzeBeam(HK_BEAM_PRESETS.residential.inputs);
    expect(res.transferBeam).toBeUndefined();
    expect(res.steps.some((s) => s.stepId.startsWith('beam.transfer.'))).toBe(false);
  });
});

describe('Transfer Slab / Transfer Plate — HK BD CoP 2013 + Apr 2024 Cl. 6.9 P0/P1 Benchmarks', () => {
  it('TS-01: HK High-Rise Transfer Plate preset matches hand calc & never emits unqualified global PASS', () => {
    const res = analyzeSlab(HK_SLAB_PRESETS.transfer_plate.inputs);
    expect(res.slabType).toBe('transfer-slab');
    expect(res.transferSlab).toBeDefined();
    const tp = res.transferSlab!;

    // Multi-layer effective depth (2 layers T32, pitch = 32 + 50 = 82 mm)
    expect(tp.barLayers).toBe(2);
    expect(tp.layerPitchMm).toBe(82);
    expect(tp.dxMultiMm).toBeCloseTo(2093, 1);
    expect(tp.dyMultiMm).toBeCloseTo(2061, 1);
    expect(tp.dBotAvgMm).toBeCloseTo(2077, 1);
    expect(tp.dTopAvgMm).toBeCloseTo(2077, 1);

    // Self-weight & Transferred Gravity
    expect(tp.plateSelfWeightKPa).toBeCloseTo(53.9, 2);
    expect(tp.wUlsKPa).toBeCloseTo(90.46, 2);
    expect(tp.N_up_ULS_kN).toBeCloseTo(11980, 1);
    expect(tp.V_lower_ULS_kN).toBeCloseTo(11980 + 90.46 * 8.4 * 8.4, 0);

    // Dual Punching Shear: concentric upper beta=1.0 (+w*Ainside), lower simplified beta=1.15 (-w*Ainside)
    expect(tp.upperPunching.betaFace).toBeCloseTo(1.0, 4);
    expect(tp.upperPunching.Vcut1_kN).toBeGreaterThan(tp.N_up_ULS_kN);
    expect(tp.lowerPunching.Vcut1_kN).toBeLessThan(tp.V_lower_ULS_kN);
    expect(tp.upperPunching.status).toBe('PASS');
    expect(tp.lowerPunching.status).toBe('PASS');

    // P0 Honesty Gate: local checks pass, global verdict is NOT_ASSESSED (never unqualified PASS)
    expect(tp.localCheckStatus).toBe('PASS');
    expect(tp.status).toBe('NOT_ASSESSED');
    expect(res.overallStatus).toBe('NOT_ASSESSED');
    expect(res.steps.map((s) => s.stepId)).toContain('slab.transfer.scope_gate');
  });

  it('TP-M800 & TP07: Exact Eq. 6.40/6.41 moment transfer Mt catches column-face punching FAIL', () => {
    // TP-M800: h=700, c=50, 1L T32, cx=cy=400, fcu=60, internal, Mt=800 kNm
    const tpM800: SlabInputs = {
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      lxM: 7.0,
      lyM: 7.0,
      thicknessMm: 700,
      coverMm: 50,
      fcu: 60,
      columnLocation: 'internal',
      colWidthXmm: 400,
      colWidthYmm: 400,
      transferUpperColXmm: 400,
      transferUpperColYmm: 400,
      transferUpperLoadGkKN: 1400,
      transferUpperLoadQkKN: 200,
      transferBarLayers: 1,
      barDiaX: 32,
      barDiaY: 32,
      topBarDia: 32,
      gkFinishesKPa: 2.0,
      qkImposedKPa: 2.0,
      includeSelfWeight: true,
      useExactMomentTransfer: true,
      mtTransferKNm: 800,
    };
    const rM800 = analyzeSlab(tpM800);
    // dTop = 700 - 50 - 16 = 634, dyTop = 602 -> dTopAvg = 618? Wait: check TP-M800 uses 1L -> dBot/Top avg = 618 mm or 2L = 577 mm
    expect(rM800.transferSlab!.lowerPunching.useExactMomentTransfer).toBe(true);
    expect(rM800.transferSlab!.lowerPunching.VeffFace_kN).toBeGreaterThan(rM800.transferSlab!.V_lower_ULS_kN + 2999);
    expect(rM800.transferSlab!.lowerPunching.status).toBe('FAIL');
    expect(rM800.overallStatus).toBe('FAIL');

    // TP07: Standard transfer plate with Mt = 50000 kNm -> Veff = 18362.86 + 62500 = 80862.86 kN -> v0 = 8.111 MPa > 5.657 MPa FAIL
    const rTP07 = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      useExactMomentTransfer: true,
      mtTransferKNm: 50000,
    });
    expect(rTP07.transferSlab!.lowerPunching.VeffFace_kN).toBeCloseTo(80862.86, 0);
    expect(rTP07.transferSlab!.lowerPunching.v0FaceMPa).toBeCloseTo(8.111, 2);
    expect(rTP07.transferSlab!.lowerPunching.status).toBe('FAIL');
    expect(rTP07.overallStatus).toBe('FAIL');
  });

  it('TP06: Independent bottom vs top multi-layer effective depths when topBarDia differs from barDiaX/Y', () => {
    const res = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      barDiaX: 32,
      barDiaY: 32,
      topBarDia: 40,
      transferBarLayers: 2,
    });
    const tp = res.transferSlab!;
    // Bottom: 2L T32 -> dBotAvg = 2077 mm; Top: 2L T40 (pitch = 40+50=90) -> dxTop = 2085, dyTop = 2045 -> dTopAvg = 2065 mm
    expect(tp.dBotAvgMm).toBeCloseTo(2077, 1);
    expect(tp.dTopAvgMm).toBeCloseTo(2065, 1);
    expect(tp.upperPunching.dAvgMm).toBeCloseTo(2077, 1);
    expect(tp.lowerPunching.dAvgMm).toBeCloseTo(2065, 1);
  });

  it('TP04 & TP05: Fig. 6.15 truncated edge/corner perimeters + overlapping loaded-footprint detection (NOT_ASSESSED)', () => {
    const rCorner = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      columnLocation: 'corner',
    });
    const tpC = rCorner.transferSlab!;
    expect(tpC.lowerPunching.u0Mm).toBe(2400); // cx + cy = 1200 + 1200
    expect(tpC.lowerPunching.u1GrossMm).toBeCloseTo(2400 + 3 * 2077, 1); // 8631 mm
    expect(tpC.overlappingFootprints).toBe(true);
    expect(tpC.lowerPunching.status).toBe('NOT_ASSESSED');
    expect(rCorner.overallStatus).not.toBe('PASS');

    const rEdge = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      columnLocation: 'edge',
    });
    const tpE = rEdge.transferSlab!;
    expect(tpE.lowerPunching.u0Mm).toBe(3600); // 2cx + cy
    expect(tpE.lowerPunching.u1GrossMm).toBeCloseTo(3600 + 6 * 2077, 1); // 16062 mm
    expect(tpE.overlappingFootprints).toBe(true);
    expect(tpE.lowerPunching.status).toBe('NOT_ASSESSED');
  });

  it('TP08: Cl. 6.1.5.7(g) Fig. 6.14 opening radial deduction within 6d reduces u1_eff exactly', () => {
    const res = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      columnLocation: 'internal',
      hasOpening: true,
      openingOffsetXmm: 2200,
      openingOffsetYmm: 0,
      openingWidthXmm: 800,
      openingWidthYmm: 800,
    });
    const tp = res.transferSlab!;
    expect(tp.openingWithin6d).toBe(true);
    expect(tp.openingDeductMm).toBeCloseTo(1651.333, 2);
    expect(tp.lowerPunching.u1GrossMm).toBeCloseTo(29724, 1);
    expect(tp.lowerPunching.u1Mm).toBeCloseTo(28072.667, 2);
  });

  it('TP09 & TP10: Upper column signed downward enclosed load (+w*Ainside) & strict vc boundary without 1e-6 padding', () => {
    // At baseline: dBot=2077, u1_up = 3600 + 12*2077 = 28524 mm, Ainside = (0.9+6.231)^2 = 50.851161 m2, w = 90.46 kPa
    // w*Ainside = 4599.996 kN, vc = 0.7294787 MPa -> V_limit = vc * u1 * d / 1000 = 43217.5 kN -> N_up_limit = 38617.5 kN
    const base = HK_SLAB_PRESETS.transfer_plate.inputs;
    const probe = analyzeSlab(base).transferSlab!.upperPunching;
    const wUls = analyzeSlab(base).transferSlab!.wUlsKPa;
    const VcutLimit = (probe.vcMPa * probe.u1Mm * probe.dAvgMm) / 1000;
    const NupLimit = VcutLimit - wUls * probe.AinsideM2;

    const rBelow = analyzeSlab({
      ...base,
      transferUpperLoadGkKN: (NupLimit * 0.9999) / 1.4,
      transferUpperLoadQkKN: 0,
    });
    const rAbove = analyzeSlab({
      ...base,
      transferUpperLoadGkKN: (NupLimit * 1.0001) / 1.4,
      transferUpperLoadQkKN: 0,
    });

    expect(rBelow.transferSlab!.upperPunching.v1OverVc).toBeCloseTo(0.9999, 3);
    expect(rBelow.transferSlab!.upperPunching.linksRequired).toBe(false);
    expect(rBelow.transferSlab!.upperPunching.status).toBe('PASS');

    expect(rAbove.transferSlab!.upperPunching.v1OverVc).toBeCloseTo(1.0001, 3);
    expect(rAbove.transferSlab!.upperPunching.linksRequired).toBe(true);
    expect(rAbove.transferSlab!.upperPunching.status).toBe('WARN');
  });

  it('TS-02: Fail-closed when upper transferred column causes punching or bearing failure on thin plate', () => {
    const res = analyzeSlab({
      ...HK_SLAB_PRESETS.transfer_plate.inputs,
      thicknessMm: 800,
      transferUpperLoadGkKN: 14000,
      transferUpperLoadQkKN: 4000,
    });
    expect(res.transferSlab?.upperPunching.status).toBe('FAIL');
    expect(res.transferSlab?.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  it('TS-03: Fail-closed when multi-layer steel is reduced below Cl. 6.9.3.5 minimum', () => {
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
