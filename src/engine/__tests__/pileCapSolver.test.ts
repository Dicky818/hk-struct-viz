import { describe, expect, it } from 'vitest';
import {
  analyzePileCap,
  DEFAULT_PILE_CAP_INPUTS,
  type PileCapInputs,
} from '../pileCapSolver';
import { initialPileCapInputs, parsePileCapProject } from '../../store/usePileCapStore';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('pileCapSolver HKCP-2013 Cl. 6.7.3 & CoP Foundations 2017 Ch. 5', () => {
  it('reproduces IVE CON4339 CH7 §7.2.4 4-pile square cap benchmark (PC1) to high precision', () => {
    const res = analyzePileCap(clone(DEFAULT_PILE_CAP_INPUTS));
    expect(res.valid).toBe(true);
    expect(res.blocked).toBe(false);
    expect(res.geometry.capLxMm).toBe(2100);
    expect(res.geometry.capLyMm).toBe(2100);
    expect(res.geometry.dDesignMm).toBe(595);
    expect(res.loads.nUlsColKN).toBe(2500);
    expect(res.loads.pSlsMaxKN).toBeCloseTo(425, 4);
    expect(res.truss.tensionPerChordXKN).toBeCloseTo(709.0336, 3);
    expect(res.truss.asReqXMm2).toBeCloseTo(3259.92, 1);
    expect(res.truss.asProvXMm2).toBeCloseTo(3455.75, 1);
    expect(res.shear.u0Mm).toBe(1700);
    expect(res.shear.vMaxAppliedMPa).toBeCloseTo(2.4716, 3);
    expect(res.shear.avXMm).toBeCloseTo(327.5, 4);
    expect(res.shear.vcBaseXMPa).toBeCloseTo(0.417, 2);
    expect(res.shear.vcEnhXMPa).toBeCloseTo(1.1365, 2);
    expect(res.shear.vAppliedXMPa).toBeCloseTo(1.0004, 3);
    expect(res.shear.punchingRequired).toBe(false);
    expect(res.verdicts.overall).toBe('PASS');
    expect(res.verdicts.pileGeotechCapacity).toBe('NOT_ASSESSED');
    expect(res.verdicts.groupSettlementLateral).toBe('NOT_ASSESSED');
  });

  it('reproduces IVE CON4339 CH7 Self-Assessment Q.3 exercise', () => {
    const q3 = analyzePileCap({
      ...clone(DEFAULT_PILE_CAP_INPUTS),
      gkKN: 1200,
      qkKN: 750,
      pileDiaMm: 460,
      barCountX: 13,
      barCountY: 13,
      pileAllowableLoadKN: 650,
    });
    expect(q3.valid).toBe(true);
    expect(q3.loads.nUlsColKN).toBe(2880);
    expect(q3.truss.asReqXMm2).toBeCloseTo(3755.2, 0);
    expect(q3.shear.vMaxAppliedMPa).toBeCloseTo(2.847, 2);
    expect(q3.shear.avXMm).toBeCloseTo(324.5, 4);
    expect(q3.shear.vcBaseXMPa).toBeCloseTo(0.440, 2);
    expect(q3.shear.vcEnhXMPa).toBeCloseTo(1.210, 2);
    expect(q3.shear.punchingRequired).toBe(false);
  });

  it('designs 2-pile beam-type cap with 2d/av enhancement and blocks out-of-plane My != 0', () => {
    const base2: PileCapInputs = {
      ...clone(DEFAULT_PILE_CAP_INPUTS),
      pileCount: 2,
      pileDiaMm: 600,
      pileSpacingXMm: 1800,
      thicknessMm: 850,
      colCxMm: 450,
      colCyMm: 450,
      fcu: 40,
      barDiaXMm: 25,
      barCountX: 8,
      gkKN: 1600,
      qkKN: 900,
      mxSlsKNm: 150,
      mxUlsKNm: 210,
      includeCapSelfWeight: true,
      pileAllowableLoadKN: 1600,
    };
    const ok = analyzePileCap(base2);
    expect(ok.valid).toBe(true);
    expect(ok.shear.enhFactorX).toBeGreaterThan(2.5); // 2d/av > 1.5d/av
    expect(ok.loads.equilibriumResidualKN).toBeLessThan(1e-6);

    const blockedMy = analyzePileCap({ ...base2, mySlsKNm: 50 });
    expect(blockedMy.blocked).toBe(true);
    expect(blockedMy.verdicts.overall).toBe('BLOCKED');
  });

  it('designs 3-pile equilateral triangle cap using T = F*L/(9d) and exact truncated-triangle area', () => {
    const res = analyzePileCap({
      ...clone(DEFAULT_PILE_CAP_INPUTS),
      pileCount: 3,
      pileDiaMm: 600,
      pileSpacingXMm: 1800,
      thicknessMm: 850,
      colCxMm: 500,
      colCyMm: 500,
      fcu: 40,
      barDiaXMm: 25,
      barCountX: 7,
      barDiaYMm: 25,
      barCountY: 7,
      gkKN: 2100,
      qkKN: 1200,
      includeCapSelfWeight: false,
      pileAllowableLoadKN: 1350,
    });
    expect(res.valid).toBe(true);
    const d = 850 - 75 - 25 - 12.5; // 737.5 mm
    const expectedT = (4860 * 1800) / (9 * d);
    expect(res.truss.tensionPerChordXKN).toBeCloseTo(expectedT, 2);
    expect(res.geometry.polygonMm).toHaveLength(6);
    expect(res.loads.equilibriumResidualKN).toBeLessThan(1e-6);
  });

  it('enforces L/phi > 3 rules (3phi strip shear weighting, 1.5phi tie band, and 1.5d punching check)', () => {
    const res = analyzePileCap({
      ...clone(DEFAULT_PILE_CAP_INPUTS),
      pileDiaMm: 400,
      pileSpacingXMm: 1800,
      pileSpacingYMm: 1800,
      thicknessMm: 550,
      colCxMm: 400,
      colCyMm: 400,
      barCountX: 16,
      barCountY: 16,
      concentrateBarsInPileBands: false,
      gkKN: 800,
      qkKN: 500,
      pileAllowableLoadKN: 450,
    });
    expect(res.valid).toBe(true);
    expect(res.geometry.wideSpacingTriggered).toBe(true);
    expect(res.shear.punchingRequired).toBe(true);
    expect(res.truss.asEffXMm2).toBeCloseTo(res.truss.asProvXMm2 * (1900 / 2500), 2);
    expect(res.shear.vcEffXMPa).toBeLessThan(res.shear.vcEnhXMPa);
    expect(res.shear.u1Mm).toBe(2 * 800 + 12 * res.geometry.dDesignMm);
    expect(res.shear.vPunchKN).toBeCloseTo(1220.0, 1);
    expect(res.shear.v1MPa).toBeGreaterThan(0.35);
  });

  it('fails closed BLOCKED on tension/uplift pile or missing P_allow / GI provenance (incl. legacy JSON/URL import)', () => {
    const uplift = analyzePileCap({
      ...clone(DEFAULT_PILE_CAP_INPUTS),
      gkKN: 600,
      qkKN: 200,
      mxSlsKNm: 1400,
      mxUlsKNm: 1960,
    });
    expect(uplift.blocked).toBe(true);
    expect(uplift.loads.tensionPileDetected).toBe(true);

    const noPAllow = analyzePileCap({ ...clone(DEFAULT_PILE_CAP_INPUTS), pileAllowableLoadKN: null });
    expect(noPAllow.blocked).toBe(true);

    const noProv = analyzePileCap({ ...clone(DEFAULT_PILE_CAP_INPUTS), pileProvenanceNote: '   ' });
    expect(noProv.blocked).toBe(true);

    // Legacy JSON omitting pileAllowableLoadKN must NOT silently fall back to 600 kN
    const parsed = parsePileCapProject({ element: 'pile-cap', inputs: { pileCount: 4, pileDiaMm: 450, thicknessMm: 700 } });
    expect(parsed?.pileAllowableLoadKN).toBeNull();
    expect(parsed?.pileProvenanceNote).toBe('');
    expect(analyzePileCap(parsed!).blocked).toBe(true);

    // Corrupt #state hash fails closed too
    const corrupt = initialPileCapInputs('#state=not-valid-base64!!!');
    expect(corrupt.pileAllowableLoadKN).toBeNull();
  });
});
