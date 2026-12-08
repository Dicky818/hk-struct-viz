import { describe, expect, it } from 'vitest';
import { analyzeSlab } from '../slabSolver';
import { HK_SLAB_PRESETS } from '../../store/useSlabStore';
import { calcHkAlphaMin, calcHkVr, lookupTable65Alpha } from '../slabTables';
import type { SlabInputs } from '../../types/slab';

function clonePreset(id: keyof typeof HK_SLAB_PRESETS, patch: Partial<SlabInputs> = {}): SlabInputs {
  return { ...HK_SLAB_PRESETS[id].inputs, ...patch };
}

describe('HKCP-2020 Slab Solver — Structural QA Benchmarks', () => {
  // Benchmark 1: One-Way Continuous Slab (Table 6.4 exact coefficients)
  it('Benchmark 1: One-Way Continuous Slab matches Table 6.4 exact coefficients (0.086 Fl, 0.063 Fl, 0.60 F)', () => {
    const inputs = clonePreset('balcony_one_way', {
      slabType: 'one-way',
      oneWaySupport: 'continuous',
      lxM: 4.0,
      thicknessMm: 160,
      includeSelfWeight: true,
      gkFinishesKPa: 2.0,
      qkImposedKPa: 3.0,
    });
    const res = analyzeSlab(inputs);
    const sw = 0.16 * 24.5; // 3.92 kPa
    const nUls = 1.4 * (sw + 2.0) + 1.6 * 3.0; // 13.088 kPa
    const expectedM = 0.086 * nUls * 4.0 * 4.0;
    const expectedV = 0.6 * nUls * 4.0;

    expect(res.nUlsKPa).toBeCloseTo(nUls, 3);
    expect(res.maxMomentKNmPerM).toBeCloseTo(expectedM, 3);
    expect(res.maxShearKNPerM).toBeCloseTo(expectedV, 3);
    expect(res.strips.find((s) => s.id === 'ow_cont_int')?.momentKNmPerM).toBeCloseTo(
      0.063 * nUls * 16,
      3
    );
  });

  // Benchmark 2: One-Way Cantilever Slab & Cl. 9.4.1 > 1200 mm Guardrail
  it('Benchmark 2: One-Way Cantilever Slab computes 0.5*n*L^2 and triggers Cl. 9.4.1 warning when L > 1.2 m', () => {
    const inputs = clonePreset('balcony_one_way', {
      slabType: 'one-way',
      oneWaySupport: 'cantilever',
      lxM: 1.5,
      thicknessMm: 140,
      includeSelfWeight: false,
      gkFinishesKPa: 5.0,
      qkImposedKPa: 4.0,
    });
    const res = analyzeSlab(inputs);
    const nUls = 1.4 * 5.0 + 1.6 * 4.0; // 13.4 kPa
    expect(res.maxMomentKNmPerM).toBeCloseTo(0.5 * nUls * 1.5 * 1.5, 3);
    expect(res.warnings.some((w) => w.includes('Cl. 9.4.1'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('150 mm'))).toBe(true);
  });

  // Benchmark 3: Two-Way Simply Supported Slab (Table 6.5 Eq. 6.26–6.27 exact check)
  it('Benchmark 3: Two-Way Simply Supported Slab matches Table 6.5 (ly/lx = 1.50 -> alphaSx=0.104, alphaSy=0.046)', () => {
    const { alphaSx, alphaSy } = lookupTable65Alpha(1.5);
    expect(alphaSx).toBeCloseTo(0.104, 3);
    expect(alphaSy).toBeCloseTo(0.046, 3);

    const inputs = clonePreset('residential_two_way', {
      twoWayCase: 'table65_simply_supported',
      lxM: 4.0,
      lyM: 6.0,
      includeSelfWeight: false,
      gkFinishesKPa: 4.0,
      qkImposedKPa: 2.0,
    });
    const res = analyzeSlab(inputs);
    const nUls = 1.4 * 4.0 + 1.6 * 2.0; // 8.8 kPa
    const exactAlphaSx = Math.pow(1.5, 4) / (8 * (1 + Math.pow(1.5, 4))); // Eq. 6.26 = 0.10438
    const exactAlphaSy = Math.pow(1.5, 2) / (8 * (1 + Math.pow(1.5, 4))); // Eq. 6.27 = 0.04639
    expect(res.strips.find((s) => s.id === 'tw_x_pos')?.momentKNmPerM).toBeCloseTo(
      exactAlphaSx * nUls * 16,
      3
    );
    expect(res.strips.find((s) => s.id === 'tw_y_pos')?.momentKNmPerM).toBeCloseTo(
      exactAlphaSy * nUls * 16,
      3
    );
  });

  // Benchmark 4: Two-Way Restrained Slab Case 1 Interior & Table 6.7 Shear (ly/lx = 1.25)
  it('Benchmark 4: Two-Way Interior Panel (Table 6.6 Case 1 & Table 6.7) at ly/lx = 1.25', () => {
    const inputs = clonePreset('residential_two_way', {
      twoWayCase: 'case1_interior',
      lxM: 4.8,
      lyM: 6.0, // ly/lx = 1.25 (midpoint between 1.2 and 1.3)
      includeSelfWeight: false,
      gkFinishesKPa: 5.0,
      qkImposedKPa: 2.5,
    });
    const res = analyzeSlab(inputs);
    // Verbatim HKCP-2020 Table 6.6 Case 1: betaSxNeg at 1.2=0.042, 1.3=0.046 -> 0.044; betaSxPos at 1.2=0.032, 1.3=0.035 -> 0.0335
    // Verbatim HKCP-2020 Table 6.7 Case 1: betaVxCont at 1.2=0.39, 1.3=0.41 -> 0.40; betaVyCont = 0.33
    expect(res.twoWay?.betaSxNeg).toBeCloseTo(0.044, 4);
    expect(res.twoWay?.betaSxPos).toBeCloseTo(0.0335, 4);
    expect(res.twoWay?.betaSyNeg).toBeCloseTo(0.032, 4);
    expect(res.twoWay?.betaSyPos).toBeCloseTo(0.024, 4);
    expect(res.twoWay?.betaVxCont).toBeCloseTo(0.40, 3);
    expect(res.twoWay?.betaVyCont).toBeCloseTo(0.33, 3);
  });

  // Benchmark 5: Two-Way Case 4 Corner Torsion Steel (0.75 * Asx_mid)
  it('Benchmark 5: Two-Way Case 4 (Two Adjacent Discontinuous Edges) requires 0.75*Asx corner torsion steel', () => {
    const inputs = clonePreset('residential_two_way', {
      twoWayCase: 'case4_two_adj_disc',
    });
    const res = analyzeSlab(inputs);
    const asx = res.strips.find((s) => s.id === 'tw_x_pos')!.AsReqMm2PerM;
    expect(res.twoWay?.cornerTorsionAsMm2PerM).toBeCloseTo(0.75 * asx, 2);
  });

  // Benchmark 6: Flat Slab Table 6.10 Moment Apportionment (75/25 Neg, 55/45 Pos)
  it('Benchmark 6: Flat Slab without Drop Panel follows Table 6.10 exact 75%/25% Neg and 55%/45% Pos split', () => {
    const inputs = clonePreset('commercial_flat_slab', {
      hasDropPanel: false,
      hasOpening: false,
      lxM: 7.5,
      lyM: 7.5,
    });
    const res = analyzeSlab(inputs);
    expect(res.flatSlab?.negColPct).toBeCloseTo(75, 2);
    expect(res.flatSlab?.negMidPct).toBeCloseTo(25, 2);
    expect(res.flatSlab?.posColPct).toBeCloseTo(55, 2);
    expect(res.flatSlab?.posMidPct).toBeCloseTo(45, 2);
    expect(res.deflection.flatSlabDropFactor).toBeCloseTo(0.9, 3);
  });

  // Benchmark 7: Flat Slab Punching Shear Eq. 6.40, 6.42, 6.43 & HKCP vr (Table 6.2)
  it('Benchmark 7: Flat Slab Punching Shear matches exact u0, u1 (1.5d), Veff (1.15*Vt), and HKCP vr', () => {
    const inputs = clonePreset('commercial_flat_slab', {
      lxM: 7.0,
      lyM: 7.0,
      thicknessMm: 275,
      coverMm: 25,
      topBarDia: 20,
      colWidthXmm: 600,
      colWidthYmm: 600,
      hasDropPanel: false,
      hasColumnHead: false,
      hasOpening: false,
      useExactMomentTransfer: false, // beta = 1.15
      columnLocation: 'internal',
      fcu: 45,
      includeSelfWeight: false,
      gkFinishesKPa: 8.0,
      qkImposedKPa: 4.0,
    });
    const res = analyzeSlab(inputs);
    const nUls = 1.4 * 8.0 + 1.6 * 4.0; // 17.6 kPa
    const Vt = nUls * 49; // 862.4 kN
    const Veff = 1.15 * Vt; // 991.76 kN
    const d = 275 - 25 - 20; // 230 mm
    const u0 = 4 * 600; // 2400 mm
    const u1 = 4 * (600 + 3 * d); // 5160 mm

    expect(res.punching.Vt_kN).toBeCloseTo(Vt, 2);
    expect(res.punching.Veff_kN).toBeCloseTo(Veff, 2);
    expect(res.punching.vMaxFaceMPa).toBeCloseTo((Veff * 1000) / (u0 * d), 3);
    expect(res.punching.perimeters[1].uEffMm).toBeCloseTo(u1, 1);
    expect(res.punching.perimeters[1].vMPa).toBeCloseTo((Veff * 1000) / (u1 * d), 3);
    expect(calcHkVr(45)).toBeCloseTo(0.4 * Math.pow(45 / 40, 2 / 3), 4);
    expect(calcHkVr(100)).toBeCloseTo(0.4 * Math.pow(80 / 40, 2 / 3), 4); // capped at fcu = 80
  });

  // Benchmark 8: Fig. 6.14 Opening Radial Projection Deduction within 6d
  it('Benchmark 8: MEP Opening within 6d reduces effective punching perimeter u1 and raises v1 (Fig. 6.14)', () => {
    const noOpen = analyzeSlab(
      clonePreset('commercial_flat_slab', { hasOpening: false })
    );
    const withOpen = analyzeSlab(
      clonePreset('commercial_flat_slab', {
        hasOpening: true,
        openingOffsetXmm: 700,
        openingOffsetYmm: 0,
        openingWidthXmm: 450,
        openingWidthYmm: 450,
      })
    );
    expect(withOpen.punching.openingWithin6d).toBe(true);
    expect(withOpen.punching.openingIgnoredSmall).toBe(false);
    expect(withOpen.punching.perimeters[1].uOpeningDeductMm).toBeGreaterThan(200);
    expect(withOpen.punching.perimeters[1].uEffMm).toBeLessThan(noOpen.punching.perimeters[1].uEffMm);
    expect(withOpen.punching.perimeters[1].vMPa).toBeGreaterThan(noOpen.punching.perimeters[1].vMPa);
  });

  // Benchmark 9: Punching Shear Link Hard Block for Thin Slab (h <= 200 mm, Cl. 6.1.5.7(e))
  it('Benchmark 9: Flat Slab with h <= 200 mm triggers hard FAIL when v1 > vc (links prohibited)', () => {
    const res = analyzeSlab(
      clonePreset('commercial_flat_slab', {
        lxM: 7.5,
        lyM: 7.5,
        thicknessMm: 185,
        hasDropPanel: false,
        hasOpening: false,
        colWidthXmm: 450,
        colWidthYmm: 450,
      })
    );
    expect(res.punching.linksRequired).toBe(true);
    expect(res.punching.thicknessUnder200Block).toBe(true);
    expect(res.punching.status).toBe('FAIL');
    expect(res.overallStatus).toBe('FAIL');
  });

  // Benchmark 10: Punching Shear Hard Failure when v1 > 2 * vc (Cl. 6.1.5.7(e) cap)
  it('Benchmark 10: Heavy Flat Slab load pushing v1 > 2*vc triggers over2VcFailure FAIL', () => {
    const res = analyzeSlab(
      clonePreset('commercial_flat_slab', {
        lxM: 9.5,
        lyM: 9.5,
        thicknessMm: 225,
        hasDropPanel: false,
        colWidthXmm: 400,
        colWidthYmm: 400,
        qkImposedKPa: 10.0,
      })
    );
    expect(res.punching.over2VcFailure).toBe(true);
    expect(res.punching.perimeters[1].regime).toBe('OVER_2VC');
    expect(res.punching.status).toBe('FAIL');
  });

  // Benchmark 11: Edge Column Eq. 6.39 Maximum Transfer Moment Mt,max = 0.15 * be * d^2 * fcu
  it('Benchmark 11: Flat Slab Edge Column checks Eq. 6.39 Mt,max and flags excessive transfer moment', () => {
    const res = analyzeSlab(
      clonePreset('commercial_flat_slab', {
        columnLocation: 'edge',
        hasDropPanel: false,
        colWidthXmm: 500,
        colWidthYmm: 500,
        thicknessMm: 220,
        coverMm: 30,
        topBarDia: 16,
        fcu: 35,
        mtTransferKNm: 450,
      })
    );
    // be = 500 + 500 = 1000 mm, dTop = 220 - 30 - 8 = 182 mm -> Mt,max = 0.15 * 1000 * 182^2 * 35 / 1e6 = 173.9 kNm
    expect(res.flatSlab?.edgeBeMm).toBeCloseTo(1000, 1);
    expect(res.flatSlab?.edgeMtMaxKNm).toBeCloseTo(173.901, 1);
    expect(res.flatSlab?.edgeMtOk).toBe(false);
    expect(res.overallStatus).toBe('FAIL');
  });

  // Benchmark 12: Waffle Slab Cl. 6.1.4 Geometry, Eq. 6.36 Rib Shear & Flanged Table 7.3 Deflection
  it('Benchmark 12: Waffle Slab verifies Cl. 6.1.4 rules (sr<=1500, h_rib<=4bw, hf>=max(50,clear/10)) & flanged Table 7.3', () => {
    const okRes = analyzeSlab(clonePreset('carpark_waffle'));
    expect(okRes.waffle.applicable).toBe(true);
    expect(okRes.waffle.ribSpacingOk).toBe(true);
    expect(okRes.waffle.ribDepthOk).toBe(true);
    expect(okRes.waffle.toppingOk).toBe(true);
    // bw/b = 175/900 = 0.194 <= 0.3 -> flanged continuous basic l/d = 21.0 (Table 7.3)
    expect(okRes.deflection.basicRatioTable73).toBeCloseTo(21.0, 2);

    // Violate rib depth (> 4 bw) and topping thickness (< clear/10)
    const badRes = analyzeSlab(
      clonePreset('carpark_waffle', {
        thicknessMm: 650,
        toppingMm: 55, // clear = 900 - 120 = 780 -> min hf = 78 mm
        ribWidthMm: 120, // 4*bw = 480 < 595
      })
    );
    expect(badRes.waffle.ribDepthOk).toBe(false);
    expect(badRes.waffle.toppingOk).toBe(false);
    expect(badRes.overallStatus).toBe('FAIL');
  });

  // Benchmark 13: High-Strength Concrete C80 alpha_min Minimum Steel Scaling (HKCP-2020 Cl. 9.3.1.1)
  it('Benchmark 13: C80 Slab automatically scales As,min by HKCP-2020 alpha_min = 40*fcu^(2/3)/fy', () => {
    const alpha80 = calcHkAlphaMin(80, 500);
    expect(alpha80).toBeCloseTo((40 * Math.pow(80, 2 / 3)) / 500, 4);
    expect(alpha80).toBeGreaterThan(1.48);

    const res = analyzeSlab(clonePreset('residential_two_way', { fcu: 80 }));
    expect(res.alphaMin).toBeCloseTo(alpha80, 4);
    expect(res.rhoMinPct).toBeCloseTo(0.13 * alpha80, 3);
  });

  // Benchmark 14: SLS Deflection 10/L Long-Span Reduction & Crack Width Eq. 7.1 Monotonicity
  it('Benchmark 14: Span > 10 m triggers Table 7.3 10/L factor and Eq. 7.1 crack width increases with bar spacing', () => {
    const longRes = analyzeSlab(
      clonePreset('carpark_waffle', { lxM: 12.0, lyM: 12.0 })
    );
    expect(longRes.deflection.longSpanFactor).toBeCloseTo(10 / 12, 4);

    // Check crack width curve strictly increases with spacing (75 mm -> 350 mm)
    const curve = longRes.cracking.spacingCurve;
    expect(curve.length).toBeGreaterThanOrEqual(10);
    expect(curve[curve.length - 1].wkMm).toBeGreaterThan(curve[0].wkMm);
  });

  // Benchmark 15: Every Slab Type Emits Full HK BD CoP Traceable Steps with Valid PDF Page Numbers
  it('Benchmark 15: All 4 slab presets produce complete HKCP-2020 traceable steps with clauses and PDF page refs', () => {
    for (const presetId of Object.keys(HK_SLAB_PRESETS)) {
      const res = analyzeSlab(HK_SLAB_PRESETS[presetId].inputs);
      expect(res.steps.length).toBeGreaterThanOrEqual(5);
      for (const st of res.steps) {
        expect(st.copSource.clause.length).toBeGreaterThan(3);
        expect(st.copSource.pdfPage).toBeGreaterThan(0);
        expect(st.formulaLatex.length).toBeGreaterThan(3);
        expect(st.substitutionLatex.length).toBeGreaterThan(3);
      }
    }
  });
});
