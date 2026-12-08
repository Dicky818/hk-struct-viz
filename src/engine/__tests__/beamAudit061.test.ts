import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import katex from 'katex';
import type { BeamInputs } from '../../types/structural';
import { analyzeBeam, designBeamShearHK2013 } from '../beamSolver';
import { resolveBeamConcreteShear } from '../beamShearTrace';

const snapshot = JSON.parse(fs.readFileSync(new URL('../../data/audit061/beam.json', import.meta.url), 'utf8'));
const inputs = snapshot.inputs as BeamInputs;
// Independent literals from docs/audits/v0.6.1/hand/beam.py; never from solver.
const expected = {
  selfWeight: 4.84365, wd: 182.78111, R: 365.56222, M: 365.56222,
  K: 0.056413922839506164, z: 559.6814026151999, x: 100.79649346200029,
  As: 1501.5201784684186, AsMin: 315.11869955114724, AsProv: 1608.495438637974,
  Vd: 255.893554, v: 1.4216308555555555, vc: 0.8150231319507271,
  vr: 0.5241482788417793, vmax: 6.196773353931867, ratio: 0.4183501542102265,
};
const close = (actual: number, value: number) => {
  // Strict arithmetic regression tolerance; tighter than engineering 0.5% gate.
  expect(Math.abs(actual - value)).toBeLessThanOrEqual(Math.max(1e-9, Math.abs(value) * 1e-10));
};

describe('Beam v0.6.1 fixed C60 UDL independent audit', () => {
  it('has a complete exportable input snapshot and exact loads/actions', () => {
    expect(snapshot.element).toBe('beam');
    expect(inputs.loadCases).toHaveLength(1);
    const r = analyzeBeam(inputs);
    close(r.selfWeight_kNm, expected.selfWeight);
    close(r.wd_kNm, expected.wd);
    r.reactions_kN.forEach(v => close(v, expected.R));
    close(r.reactions_kN.reduce((a,b) => a+b, 0), 731.12444);
    close(r.maxSagging_kNm, expected.M);
    expect(r.maxHogging_kNm).toBe(0);
    expect(r.loadCaseResults[0].ulsTrace!.extrema.sagging?.xM).toBe(2);
    expect(r.governingCaseSagging).toBe('LC1');
    expect(r.d_mm).toBe(600);
    expect(r.d_prime_mm).toBe(51);
    close(r.shear.V_crit_kN, expected.Vd);
    // The deliberately grid-aligned d=0.6 m avoids unverified off-grid critical shear.
    expect(r.stations.some(s => Math.abs(s.x - 0.6) < 1e-10)).toBe(true);
  });

  it('independently verifies flexure and keeps baseline flexural numbers unchanged', () => {
    const f = analyzeBeam(inputs).flexure;
    close(f.K, expected.K);
    expect(f.K_prime).toBe(0.12);
    expect(f.mode).toBe('singly_reinforced');
    close(f.z_mm, expected.z);
    close(f.x_mm, expected.x);
    close(f.As_req_mm2, expected.As);
    close(f.As_min_mm2, expected.AsMin);
    close(f.As_prov_mm2, expected.AsProv);
    expect(f.As_prime_req_mm2).toBe(0);
    expect(f.mainBarLabel).toBe('2T32');
    expect(f.asProvOk).toBe(true);
  });

  it('uses official Table 6.3 cap80, then classifies and sizes qualifying links', () => {
    const s = analyzeBeam(inputs).shear;
    close(s.v_MPa, expected.v);
    close(s.vc_MPa, expected.vc);
    close(s.vr_MPa, expected.vr);
    close(s.v_max_MPa, expected.vmax);
    close(s.Asv_over_sv!, expected.ratio);
    expect(s.status).toBe('DESIGN_LINKS');
    expect(s.linkLabel).toBe('T8-225 (2L)');
    expect(s.sv_mm).toBe(225);
    expect(0.4468042885105484).toBeGreaterThan(expected.ratio);
    expect(0.4468042885105484).toBeGreaterThan(0.3614815716150202); // minimum links
    expect(s.vc_MPa).not.toBeCloseTo(0.71198828638035, 6); // frozen 0.6.0 value
  });

  it('shows load→depth→flexure→shear guards→links with exact engine values and verified sources', () => {
    const r = analyzeBeam(inputs);
    const ids = r.steps.map(s => s.stepId);
    expect(ids).toEqual(['beam.load.uls','beam.geometry.depth','beam.axial.threshold',
      'beam.flexure.k_factor','beam.flexure.lever_arm','beam.flexure.steel',
      'beam.shear.stress','beam.shear.concrete','beam.shear.links','beam.sls.deflection']);
    const vc = r.steps.find(s => s.stepId === 'beam.shear.concrete')!;
    expect(vc.value).toBe(r.shear.vc_MPa);
    expect(vc.copSource.pdfPage).toBe(63);
    expect(vc.sourcePages).toEqual([49]);
    expect(vc.copSource.equationNo).toBeUndefined(); // Table note, no invented equation
    expect(vc.workingGroups!.map(g => g.id)).toEqual(['beam.shear.concrete.inputs','beam.shear.concrete.guards','beam.shear.concrete.result']);
    expect(vc.noteEn).toContain('not a whole-design approval');
    expect(r.steps.find(s => s.stepId === 'beam.flexure.k_factor')!.copSource.pdfPage).toBe(61);
    expect(r.steps.find(s => s.stepId === 'beam.load.uls')!.formulaKind).toBe('geometry-load');
    for (const s of r.steps) {
      if (s.stepId !== 'beam.shear.concrete' && s.stepId !== 'beam.shear.links') continue;
      for (const text of [s.formulaLatex,s.substitutionLatex,...(s.workingGroups ?? []).flatMap(g=>g.lines)]) {
        expect(() => katex.renderToString(text, { throwOnError:true })).not.toThrow();
      }
    }
  });

  it('checks strength-cap and depth-floor counterexamples without changing the worked input', () => {
    const p = {bv:300,d:600,As_prov:1608.495438637974};
    const c40 = resolveBeamConcreteShear({...p,fcu:40});
    close(c40.vc_MPa, 0.71198828638035);
    const c60 = resolveBeamConcreteShear({...p,fcu:60});
    expect(c60.fcuForVc).toBe(60);
    close(c60.sizeRaw, 0.9036020036098449);
    expect(c60.sizeFactor).toBe(1);
    expect(resolveBeamConcreteShear({...p,fcu:80}).fcuForVc).toBe(80);
    expect(resolveBeamConcreteShear({...p,fcu:100}).vc_MPa).toBe(resolveBeamConcreteShear({...p,fcu:80}).vc_MPa);
    const fail = designBeamShearHK2013({...p,fcu:80,V_kN:1300});
    expect(fail.v_max_MPa).toBe(7);
    expect(fail.status).toBe('FAIL_WEB_CRUSHING');
    expect(fail.Asv_over_sv).toBeNull();
  });

  it('rejects an infeasible 2T6 pitch instead of the frozen false overall PASS', () => {
    const r = analyzeBeam({ ...inputs, linkDia:6, qk:200 });
    // Python independent section + sampled x=4*10/60 derivation; not a second
    // worked dataset. The off-grid d=602 mm action discrepancy stays out of scope.
    close(r.shear.vc_MPa, 1.1049302349794847);
    close(r.shear.Asv_over_sv!, 1.4720704149490402);
    expect(r.shear.sv_mm).toBe(75);
    expect(r.shear.linkLabel).toContain('FAIL');
    expect(r.overallStatus).toBe('FAIL');
    expect(r.steps.find(s => s.stepId === 'beam.shear.links')!.status).toBe('FAIL');
    expect(r.warningsEn.join(' ')).toContain('No feasible selected link pitch');
    const pure = designBeamShearHK2013({bv:300,d:602,As_prov:4021.238596594935,fcu:60,linkDia:6,V_kN:585.04148,V_max_kN:877.56222});
    expect(pure.linkProvisionOk).toBe(false);
    close(pure.providedLinkRatio, 0.7539822368615503);
    expect(pure.providedLinkRatio).toBeLessThan(pure.requiredLinkRatio);
  });

  it('uses peak V for the any-section ceiling, even when reduced Vcrit is low', () => {
    const s = designBeamShearHK2013({bv:300,d:600,As_prov:1608.495438637974,fcu:80,V_kN:200,V_max_kN:1400});
    close(s.v_MPa, 1.1111111111111112);
    close(s.peakShearStress_MPa, 7.777777777777778);
    expect(s.v_max_MPa).toBe(7);
    expect(s.status).toBe('FAIL_WEB_CRUSHING');
    expect(s.Asv_over_sv).toBeNull();
    expect(s.linkProvisionOk).toBe(false);
    expect(s.linkLabel).toContain('FAIL');
  });

  it('does not classify equality v=0.5vc as the strictly-less-than nominal branch', () => {
    const p={bv:300,d:600,As_prov:1608.495438637974,fcu:60};
    const vc=resolveBeamConcreteShear(p).vc_MPa;
    const s=designBeamShearHK2013({...p,V_kN:0.5*vc*300*600/1000});
    expect(s.status).toBe('MIN_LINKS');
    expect(s.Asv_over_sv).toBeGreaterThan(0);
  });
});
