import { describe, expect, it } from 'vitest';
import fixture from '../../data/audit061/slab.json';
import { analyzeSlab } from '../slabSolver';
import { calculateSlabTable63, classifySolidSlabShear } from '../slabShear';
import type { SlabInputs } from '../../types/slab';

const inputs = fixture.inputs as SlabInputs;
// Independent Python arithmetic, docs/audits/v0.6.1/hand/slab.py; no solver-derived expectations.
const expected = {
  sw: 14.7, g: 16.7, n: 42.58, M: 191.61, V: 127.74, d: 565,
  K: 0.01000391573341687, z: 536.75, x: 70.625,
  As: 820.6478968247595, Asmin: 956.3541716271541, Asp: 2094.3951023931954,
  rho: 0.3706893986536629, kd: 0.9172820306881316, kf: 1.338865900164339,
  v: 0.22608849557522123, vc: 0.5575627695492896,
  linkedVc: 0.6078422457823731, vmax: 6.196773353931867,
};
function withinHalfPercent(actual: number, reference: number) {
  expect(Math.abs(actual - reference) / Math.abs(reference)).toBeLessThan(0.005);
}

describe('v0.6.1 fixed ONE solid slab fixture — independent hand-calculated chain', () => {
  it('loads -> 1m strip -> actions -> effective depth -> required/provided steel -> unlinked shear', () => {
    const r = analyzeSlab(inputs); const s = r.strips.find(s => s.id === 'ow_ss_mid')!;
    for (const [actual, ref] of [
      [r.selfWeightKPa, expected.sw], [r.gkTotalKPa, expected.g], [r.nUlsKPa, expected.n],
      [r.loadWorkings.current.stripLineLoadKNPerM, expected.n], [r.maxMomentKNmPerM, expected.M],
      [r.maxShearKNPerM, expected.V], [s.dEffMm, expected.d], [s.K, expected.K],
      [s.zMm, expected.z], [s.xMm, expected.x], [s.AsReqMm2PerM, expected.As],
      [s.AsMinMm2PerM, expected.Asmin], [s.AsProvMm2PerM, expected.Asp],
      [r.slabShearStressMPa, expected.v], [r.slabVcMPa, expected.vc], [r.slabVmaxMPa, expected.vmax],
    ]) withinHalfPercent(actual, ref);
    expect(r.solidSlabShear?.stripId).toBe('ow_ss_mid');
    expect(r.solidSlabShear?.AsEffectiveMm2PerM).toBeCloseTo(expected.Asp, 8);
    expect(r.solidSlabShear?.rhoPct).toBeCloseTo(expected.rho, 10);
    expect(r.solidSlabShear?.depthFactor).toBeCloseTo(expected.kd, 10);
    expect(r.solidSlabShear?.fcuShear).toBe(60);
    expect(r.solidSlabShear?.strengthFactor).toBeCloseTo(expected.kf, 10);
    expect(r.solidSlabShear?.vcWithMinimumLinksMPa).toBeCloseTo(expected.linkedVc, 10);
    expect(r.solidSlabShear?.regime).toBe('NO_LINKS');
    expect(r.slabShearStatus).toBe('PASS');
    // Observed pristine v0.6.0 = 0.530999111556921 MPa (C40 cap + reversed size floor).
    expect(r.slabVcMPa).not.toBeCloseTo(0.530999111556921, 5);
    expect(r.steps.map(s => s.stepId).slice(0, 6)).toEqual([
      'slab.load', 'slab.geometry.depth', 'slab.moment.dist', 'slab.flexure.primary', 'slab.flexure.as', 'slab.linear.shear',
    ]);
    const trace = r.steps.find(s => s.stepId === 'slab.linear.shear')!;
    expect(trace.copSource.pdfPage).toBe(74);
    expect(trace.copSource.tableOrFigure).toContain('PDF p.63');
    expect(trace.workingGroups?.map(g => g.id)).toEqual(['effective-steel', 'table63-guards', 'demand-regime']);
    expect(trace.substitutionLatex).toContain('0.557563');
  });

  it('changing only load changes demand/required As, never provided-steel vc; no demand-driven linked capacity credit', () => {
    const r = analyzeSlab({ ...inputs, qkImposedKPa: 60 });
    expect(r.slabVcMPa).toBeCloseTo(expected.vc, 10);
    expect(r.strips[0].AsReqMm2PerM).toBeGreaterThan(expected.As);
    expect(r.slabShearStressMPa).toBeGreaterThan(expected.vc);
    expect(r.slabShearStatus).toBe('WARN');
    expect(r.solidSlabShear?.linkDesignAsvPerS).toBeGreaterThan(0);
  });

  it('unconfirmed support anchorage cannot return a verified shear PASS', () => {
    const r = analyzeSlab({ ...inputs, slabShearAnchorageConfirmed: false });
    expect(r.slabShearStatus).toBe('WARN');
    expect(r.warningsEn.some(w => w.includes('curtailment/anchorage'))).toBe(true);
  });

  it('continuous/cantilever shear pairs top provided steel with top effective depth, not first bottom strip', () => {
    for (const support of ['continuous', 'cantilever'] as const) {
      const r = analyzeSlab({ ...inputs, oneWaySupport: support, topBarDia: 16, topBarSpacingMm: 200 });
      expect(r.solidSlabShear?.stripId).toBe(support === 'continuous' ? 'ow_cont_sup' : 'ow_cant_top');
      expect(r.solidSlabShear?.dMm).toBe(567);
      // pi*16²/4 * 1000/200, independently specified area, not required As.
      expect(r.solidSlabShear?.AsEffectiveMm2PerM).toBeCloseTo(1005.3096491487338, 8);
      const changedBottom = analyzeSlab({ ...inputs, oneWaySupport: support, topBarDia: 16, topBarSpacingMm: 200, barSpacingXmm: 300 });
      expect(changedBottom.slabVcMPa).toBeCloseTo(r.slabVcMPa, 10);
    }
  });

  it('unresolved slab modes retain engineering reliance hold after constant repair', () => {
    for (const patch of [
      { slabType: 'flat-slab' as const },
      { slabType: 'waffle' as const, waffleDirection: 'two-way' as const },
    ]) {
      const r = analyzeSlab({ ...inputs, ...patch });
      expect(r.solidSlabShear).toBeUndefined();
      expect(r.warningsEn.some(w => w.includes('ENGINEERING RELIANCE PROHIBITED'))).toBe(true);
    }
    const tw = analyzeSlab({ ...inputs, slabType: 'two-way' });
    expect(tw.solidSlabShear?.edges?.length).toBeGreaterThanOrEqual(2);
    expect(tw.shearRelianceHold).toBeUndefined();
  });
});

describe('Solid slab Table 6.3 primary-source discrete guards', () => {
  const section = { fcu: 60, AsEffectiveMm2: expected.Asp, bMm: 1000, dMm: 565 };
  it('Table 6.8 strict equality never silently earns optimistic no-links/minimum-links classification', () => {
    const p = { vcNoLinks: 1, vcWithLinks: 1.2, vr: .4, vmax: 7, hMm: 600, anchorageConfirmed: true };
    expect(classifySolidSlabShear({ ...p, v: 1 })).toEqual({ regime: 'MINIMUM_LINKS_REQUIRED', status: 'WARN', boundaryReview: true });
    expect(classifySolidSlabShear({ ...p, v: 1.2 + .4 })).toEqual({ regime: 'DESIGNED_LINKS_REQUIRED', status: 'WARN', boundaryReview: true });
    expect(classifySolidSlabShear({ ...p, v: .999999 }).status).toBe('PASS');
    expect(classifySolidSlabShear({ ...p, v: 7 }).regime).not.toBe('CRUSHING');
    expect(classifySolidSlabShear({ ...p, v: 7.000001 }).status).toBe('FAIL');
    expect(classifySolidSlabShear({ ...p, v: 1, hMm: 199 }).status).toBe('FAIL');
  });
  it('Note 3 no concrete enhancement at C25 or lower, matching displayed piecewise formula', () => {
    expect(calculateSlabTable63({ ...section, fcu: 25 }).strengthFactor).toBe(1);
    expect(calculateSlabTable63({ ...section, fcu: 20 }).strengthFactor).toBe(1);
    expect(analyzeSlab(inputs).steps.find(s => s.stepId === 'slab.linear.shear')?.formulaLatex).toContain('f_{cu}\\le25');
  });
  it('Note 2 applies min .67 WITHOUT links and min 1 WITH qualifying minimum links', () => {
    const none = calculateSlabTable63(section);
    const links = calculateSlabTable63({ ...section, qualifyingMinimumLinks: true });
    expect(none.depthFactor).toBeCloseTo(expected.kd, 10);
    expect(links.depthFactor).toBe(1);
    expect(calculateSlabTable63({ ...section, dMm: 3000 }).depthFactor).toBe(0.67);
    const shallow = calculateSlabTable63({ ...section, dMm: 200 });
    expect(shallow.depthFactor).toBeCloseTo(1.189207115002721, 10);
    expect(calculateSlabTable63({ ...section, dMm: 200, qualifyingMinimumLinks: true }).depthFactor).toBe(shallow.depthFactor);
  });
  it('Note 3 caps C80, not C40; table rho rows guard .15 and 3; gamma_m = 1.25', () => {
    const c40 = calculateSlabTable63({ ...section, fcu: 40 });
    const c80 = calculateSlabTable63({ ...section, fcu: 80 });
    expect(c80.fcuShear).toBe(80);
    expect(calculateSlabTable63({ ...section, fcu: 100 }).vcMPa).toBe(c80.vcMPa);
    expect(c80.vcMPa / c40.vcMPa).toBeCloseTo(1.2599210498948732, 10);
    expect(calculateSlabTable63({ ...section, AsEffectiveMm2: 1 }).rhoPct).toBe(.15);
    expect(calculateSlabTable63({ ...section, AsEffectiveMm2: 999999 }).rhoPct).toBe(3);
    expect(calculateSlabTable63({ fcu: 25, AsEffectiveMm2: 4000, bMm: 1000, dMm: 400 }).vcMPa).toBeCloseTo(.632, 10);
    expect(() => calculateSlabTable63({ ...section, dMm: 0 })).toThrow();
  });
});
