import { describe, expect, it } from 'vitest';
import {
  analyzePadFooting,
  DEFAULT_PAD_FOOTING_INPUTS,
} from '../padFootingSolver';
import {
  DEFAULT_PROJECT_BENCHMARK,
  evaluateProjectModel,
} from '../projectTransferSolver';
import {
  DEFAULT_MULTI_STOREY_WIND,
  dilTable312ReductionPct,
  evaluateMultiStoreyWind,
  interpolateWind2019Qz,
} from '../projectWindMultiStorey';

describe('Phase 3: Pad Footing Cracked-Base Uplift & BD Foundations 2017 Cl. 2.5.4 Stability', () => {
  it('matches exact uniaxial cracked-base redistribution when opt-in enabled', () => {
    const res = analyzePadFooting({
      ...DEFAULT_PAD_FOOTING_INPUTS,
      lxM: 2.4,
      lyM: 2.4,
      thicknessMm: 550,
      backfillDepthM: 0.4,
      includeOverburdenInSls: true,
      soilBearingKPa: 400,
      soilBearingBasis: 'gross',
      soilProvenanceNote: 'BD Foundations 2017 Cat. 2',
      nSlsKN: 800,
      mxSlsKNm: 480,
      mySlsKNm: 0,
      nUlsKN: 1120,
      mxUlsKNm: 672,
      myUlsKNm: 0,
      allowCrackedUpliftRedistribution: true,
    });

    // Independent exact formula check using exact nTotalBaseKN (including footing SW + backfill around col)
    const nTot = res.sls.nTotalBaseKN;
    const ex = 480 / nTot;
    const expectedLeff = 3 * (2.4 / 2 - ex);
    const expectedQmax = (2 * nTot) / (2.4 * expectedLeff);

    expect(res.blocked).toBe(false);
    expect(res.sls.upliftDetected).toBe(true);
    expect(res.sls.crackedRedistribution?.active).toBe(true);
    expect(res.sls.crackedRedistribution?.mode).toBe('uniaxial');
    expect(res.sls.crackedRedistribution?.effectiveLengthM).toBeCloseTo(expectedLeff, 4);
    expect(res.sls.crackedRedistribution?.qMaxCrackedKPa).toBeCloseTo(expectedQmax, 2);
    expect(res.sls.comparedMaxKPa).toBeCloseTo(expectedQmax, 2);
    expect(res.verdicts.slsBearing).toBe('PASS');
  });

  it('converges for biaxial cracked-base redistribution when both Mx and My cause corner uplift', () => {
    const res = analyzePadFooting({
      ...DEFAULT_PAD_FOOTING_INPUTS,
      soilBearingKPa: 450,
      nSlsKN: 800,
      mxSlsKNm: 320,
      mySlsKNm: 260,
      nUlsKN: 1120,
      mxUlsKNm: 448,
      myUlsKNm: 364,
      allowCrackedUpliftRedistribution: true,
    });

    expect(res.blocked).toBe(false);
    expect(res.sls.crackedRedistribution?.mode).toBe('biaxial');
    expect(res.sls.crackedRedistribution?.converged).toBe(true);
    expect(res.sls.crackedRedistribution?.qMaxCrackedKPa).toBeGreaterThan(res.sls.grossCorners.qMax);
  });

  it('computes BD CoP Foundations Cl. 2.5.4 Overturning (>= 2.0) and Sliding (>= 1.5) FOS exactly', () => {
    const res = analyzePadFooting({
      ...DEFAULT_PAD_FOOTING_INPUTS,
      nSlsKN: 800,
      mxSlsKNm: 480,
      mySlsKNm: 0,
      hxSlsKN: 60,
      hySlsKN: 0,
      baseFrictionCoeff: 0.45,
      enableStabilityChecks: true,
      allowCrackedUpliftRedistribution: true,
    });

    const nTot = res.sls.nTotalBaseKN;
    const expectedFosOt = (nTot * 1.2) / (480 + 60 * 0.55);
    const expectedFosSlide = (0.45 * nTot) / 60;

    expect(res.stability?.assessed).toBe(true);
    expect(res.stability?.fosOverturningX).toBeCloseTo(expectedFosOt, 4);
    expect(res.stability?.fosSliding).toBeCloseTo(expectedFosSlide, 4);
    expect(res.stability?.overturningVerdict).toBe('WARN'); // ~2.15 within 15% of 2.0
    expect(res.stability?.slidingVerdict).toBe('PASS');
    expect(res.verdicts.slidingOverturning).toBe('WARN');
  });

  it('fails stability FOS when horizontal shear exceeds sliding threshold (< 1.5)', () => {
    const res = analyzePadFooting({
      ...DEFAULT_PAD_FOOTING_INPUTS,
      nSlsKN: 600,
      hxSlsKN: 300,
      baseFrictionCoeff: 0.45,
      enableStabilityChecks: true,
    });

    expect(res.stability?.fosSliding).toBeLessThan(1.5);
    expect(res.stability?.slidingVerdict).toBe('FAIL');
    expect(res.verdicts.slidingOverturning).toBe('FAIL');
  });
});

describe('Phase 3: Multi-Storey DIL Table 3.12 & CoP Wind Effects 2019 Engine', () => {
  it('interpolates HK CoP Wind 2019 Table 3.1 Q_z exactly', () => {
    expect(interpolateWind2019Qz(5)).toBeCloseTo(1.82, 4);
    expect(interpolateWind2019Qz(10)).toBeCloseTo(2.01, 4);
    expect(interpolateWind2019Qz(15)).toBeCloseTo(2.12, 4); // Linear interp between (10, 2.01) and (20, 2.23) = 2.12
    expect(interpolateWind2019Qz(20)).toBeCloseTo(2.23, 4);
  });

  it('applies BD DIL 2011 Table 3.12 multi-storey live-load reduction percentages', () => {
    expect(dilTable312ReductionPct(1)).toBe(0);
    expect(dilTable312ReductionPct(2)).toBe(10);
    expect(dilTable312ReductionPct(3)).toBe(20);
    expect(dilTable312ReductionPct(4)).toBe(30);
    expect(dilTable312ReductionPct(5)).toBe(40);
    expect(dilTable312ReductionPct(10)).toBe(40);
  });

  it('evaluates 5-storey CoP Wind 2019 base shear, overturning moment, and Cl. 2.2.2 torsion accurately', () => {
    const evalRes = evaluateProjectModel(DEFAULT_PROJECT_BENCHMARK);
    const ms = evaluateMultiStoreyWind(DEFAULT_PROJECT_BENCHMARK, evalRes, {
      ...DEFAULT_MULTI_STOREY_WIND,
      storeys: 5,
      storeyHeightM: 3.0,
      topographyFactorSt: 1.0,
      forceCoeffCf: 1.15,
      sizeDynamicSqz: 1.0,
      directionalityFactorSd: 1.0,
      enableWind2019: true,
    });

    expect(ms.storeys).toBe(5);
    expect(ms.totalHeightM).toBeCloseTo(15.0, 4);
    expect(ms.dilReductionPct).toBe(40);
    expect(ms.totalBaseShearKN).toBeGreaterThan(150);
    expect(ms.totalOverturningMomentKNm).toBeGreaterThan(1200);
    expect(ms.torsionalEccentricityM).toBeCloseTo(0.05 * ms.breadthM, 4);

    // Verify sum of floor wind forces equals totalBaseShearKN
    const sumFloorForces = ms.storeyRows.reduce((s, r) => s + r.storeyForceKN, 0);
    expect(sumFloorForces).toBeCloseTo(ms.totalBaseShearKN, 4);

    // Verify all 4 columns have accumulated 5 storeys of gravity + wind shear/moment
    for (const cid of ['C1', 'C2', 'C3', 'C4']) {
      const col = ms.columns[cid];
      expect(col).toBeDefined();
      expect(col.nSlsGravityKN).toBeGreaterThan(200);
      expect(col.windBaseShearKN).toBeGreaterThan(ms.totalBaseShearKN / 4); // Includes ±0.05B torsional amplification
      expect(col.windBaseMomentKNm).toBeGreaterThan(50);
    }
  });
});
