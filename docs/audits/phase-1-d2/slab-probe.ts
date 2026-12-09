import { analyzeSlab } from '../../../src/engine/slabSolver';
import { HK_SLAB_PRESETS } from '../../../src/store/useSlabStore';
import { calcTable63Vc } from '../../../src/engine/hkcpMaterials';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Audit-only: no mutation of imports, product, saved inputs or baselines.
// Independent Table 6.3 expression; all probes keep 0.15 < rho < 3,
// so the <=0.15 table-row interpretation is not involved.
function independentVc(fcu: number, As: number, bd: number, d: number, links = false) {
  const rho = Math.min(3, 100 * As / bd);
  const kd = Math.max(links ? 1 : 0.67, (400 / d) ** 0.25);
  const kf = fcu > 25 ? (Math.min(fcu, 80) / 25) ** (1 / 3) : 1;
  assert(rho > 0.15 && rho < 3, 'Probe must avoid table row/clamp ambiguities');
  return { rho, kd, kf, vc: 0.79 / 1.25 * rho ** (1 / 3) * kd * kf };
}
const cases = [
  { id: 'flat-C40-deep', inputs: { ...HK_SLAB_PRESETS.commercial_flat_slab.inputs, fcu: 40 as const, lxM: 10, lyM: 10, thicknessMm: 800, hasDropPanel: false, hasOpening: false, useExactMomentTransfer: true, mtTransferKNm: 0, topBarDia: 25 as const, topBarSpacingMm: 150, barDiaX: 25 as const, barDiaY: 25 as const, barSpacingXmm: 100, barSpacingYmm: 100, gkFinishesKPa: 12, qkImposedKPa: 2 } },
  { id: 'flat-C80-shallow', inputs: { ...HK_SLAB_PRESETS.commercial_flat_slab.inputs, fcu: 80 as const, hasDropPanel: false, hasOpening: false, useExactMomentTransfer: true, mtTransferKNm: 0 } },
  { id: 'waffle-C40-deep-one-way', inputs: { ...HK_SLAB_PRESETS.carpark_waffle.inputs, thicknessMm: 600, waffleDirection: 'one-way' as const, lxM: 6, lyM: 6, ribWidthMm: 175, gkFinishesKPa: 12, qkImposedKPa: 10 } },
  { id: 'ordinary-one-way-C80', inputs: { ...HK_SLAB_PRESETS.balcony_one_way.inputs, fcu: 80 as const, thicknessMm: 600, barDiaX: 20 as const, barDiaY: 20 as const, topBarDia: 20 as const, barSpacingXmm: 100, barSpacingYmm: 100, topBarSpacingMm: 100, slabShearAnchorageConfirmed: true } },
];
const results = cases.map(({ id, inputs }) => {
  const r = analyzeSlab(inputs);
  const s = r.solidSlabShear;
  const refStrip = s ? r.strips.find(x => x.id === s.stripId)! : r.strips[0];
  const d = s?.dMm ?? r.dxMm;
  const lineRule = independentVc(inputs.fcu, refStrip.AsProvMm2PerM, 1000 * d, d);
  const classifyLine = (vc: number) => r.slabShearStressMPa > r.slabVmaxMPa || (r.slabShearStressMPa > vc && inputs.thicknessMm < 200) ? 'FAIL' : r.slabShearStressMPa > vc ? 'WARN' : 'PASS';
  const p = r.punching;
  const topAs = Math.PI * inputs.topBarDia ** 2 / 4 * 1000 / inputs.topBarSpacingMm;
  const punchRule = p.applicable ? independentVc(inputs.fcu, topAs, 1000 * p.dEffMm, p.dEffMm) : null;
  const ribAs = Math.round(inputs.waffleBarsPerRib) * Math.PI * inputs.barDiaX ** 2 / 4;
  const ribRule = r.waffle.applicable ? independentVc(inputs.fcu, ribAs, inputs.ribWidthMm * r.dxMm, r.dxMm) : null;
  return { id, inputs, original: { overall: r.overallStatus, nUlsKPa: r.nUlsKPa, line: { d, As: refStrip.AsProvMm2PerM, v: r.slabShearStressMPa, vc: r.slabVcMPa, status: r.slabShearStatus, usesShared: !s }, punching: p.applicable ? { d: p.dEffMm, As: topAs, vc: p.vcMPa, vFace: p.vMaxFaceMPa, vmax: p.vMaxLimitMPa, status: p.status, linksRequired: p.linksRequired, totalAsv: p.totalAsvReqMm2, rings: p.perimeters } : null, rib: r.waffle.applicable ? { d: r.dxMm, As: ribAs, v: r.waffle.ribShearStressMPa, vc: r.waffle.ribVcMPa, status: r.waffle.ribShearStatus } : null, otherDecisions: { flexure: r.strips.map(x => ({id: x.id, status: x.status, AsReq: x.AsReqMm2PerM})), deflection: r.deflection.status, cracking: r.cracking.status }, warningCount: r.warnings.length }, independentSameSection: { line: { ...lineRule, statusUsingExistingLineClassifier: classifyLine(lineRule.vc) }, punching: punchRule ? { ...punchRule, firstRingNoLinksSafe: p.perimeters[1].vMPa <= punchRule.vc, firstRingDemandOverVc: p.perimeters[1].vMPa / punchRule.vc, firstRingExistingRegimeWithIndependentVc: p.perimeters[1].vMPa <= punchRule.vc ? 'SAFE_NO_LINKS' : p.perimeters[1].vMPa <= 1.6 * punchRule.vc ? 'EQ_6_44' : p.perimeters[1].vMPa <= 2 * punchRule.vc ? 'EQ_6_45' : 'OVER_2VC', firstRingAsvUsingExistingFormula: p.perimeters[1].vMPa <= punchRule.vc ? 0 : Math.max((p.perimeters[1].vMPa - punchRule.vc) * p.perimeters[1].uEffMm * p.dEffMm / 435, p.vrMPa * p.perimeters[1].uEffMm * p.dEffMm / 435) } : null, rib: ribRule ? { ...ribRule, statusUsingExistingRibClassifier: r.waffle.ribShearStressMPa > r.slabVmaxMPa ? 'FAIL' : r.waffle.ribShearStressMPa > ribRule.vc ? 'WARN' : 'PASS' } : null } };
});
assert.equal(results[0].original.punching?.status, 'PASS');
assert.equal(results[0].independentSameSection.punching?.firstRingNoLinksSafe, false);
assert.equal(results[0].independentSameSection.punching?.firstRingExistingRegimeWithIndependentVc, 'EQ_6_44');
assert.equal(results[1].original.punching?.status, 'WARN');
assert.equal(results[1].independentSameSection.punching?.firstRingNoLinksSafe, true);
assert.equal(results[2].original.rib?.status, 'PASS');
assert.equal(results[2].independentSameSection.rib?.statusUsingExistingRibClassifier, 'WARN');
assert.equal(results[3].original.line.usesShared, false);
assert(Math.abs(results[3].original.line.vc - results[3].independentSameSection.line.vc) < 1e-12);
assert(results.every(x => x.original.overall === 'WARN'), 'No whole-slab PASS is claimed');
console.log(JSON.stringify({ sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sourceHashes: Object.fromEntries(['src/engine/slabSolver.ts', 'src/engine/hkcpMaterials.ts', 'src/engine/slabShear.ts', 'src/store/useSlabStore.ts'].map(p => [p, createHash('sha256').update(readFileSync(p)).digest('hex')])), label: 'Original solver outputs plus independent Table 6.3 same-section comparison; no corrected solver or E2E verdict claimed', helperOnlyLinkedDiagnostic: { original: calcTable63Vc(40, 3000, 1000000, 1000, true), independent: independentVc(40, 3000, 1000000, 1000, true), note: 'No tracked shared caller passes true; intermediate diagnostic only' }, results }, null, 2));
