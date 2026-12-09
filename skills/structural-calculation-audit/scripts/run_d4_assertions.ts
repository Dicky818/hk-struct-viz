#!/usr/bin/env tsx
/** D4 technical rehearsal only. No human engineering approval. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

async function main() {
  const root = process.env.AUDIT_REPO_ROOT || process.cwd();
  const { analyzeBeam, HK_BEAM_PRESETS } = await import(pathToFileURL(path.join(root, 'src/engine/beamSolver.ts')).href);
  const findings: any[] = [];
  const rec = (id: string, ok: boolean, actual: any, expected: any) => {
    const f = { id, status: ok ? 'PASS' : 'DISCREPANCY', actual, expected };
    findings.push(f);
    console.log(`D4_FINDING ${JSON.stringify(f)}`);
  };
  const saveInput = (id: string, input: any) => console.log(`D4_INPUT ${JSON.stringify({ id, input, sha256: createHash('sha256').update(JSON.stringify(input)).digest('hex') })}`);
  const a = { id: 'LC-A', name: 'Base', enabled: true, gammaG: 1.4, gammaGMin: 1, gammaQ: 1.6, patternMode: 'all-spans', extraUdl_kNm: 0, extraPoint_kN: 0, axialScale: 1.4 };
  const b = { ...a, id: 'LC-B', name: 'Heavy', gammaG: 1, gammaQ: 1, extraPoint_kN: 16000, axialScale: 1 };
  // Same disabled-B input as the approved TB-ENV acceptance example; draft technical fixture, not signed D3 ticket.
  const m5Input = { ...HK_BEAM_PRESETS.transferBeam.inputs, pointLoadGk: 3200, pointLoadQk: 1000, transferColWidthMm: 900, transferColDepthMm: 900, fcu: 50, loadCases: [a, { ...b, enabled: false }] };
  saveInput('TB-ENV-disabled-B', m5Input);
  const m5 = analyzeBeam(m5Input);
  const t5 = m5.transferBeam;
  rec('D4-M5-COEXISTENT-LC-A', t5.Pd_col_kN === 6080 && t5.governingCaseIds.topBearing === 'LC-A', { Pd_kN: t5.Pd_col_kN, caseId: t5.governingCaseIds.topBearing }, { Pd_kN: 6080, caseId: 'LC-A' });
  rec('D4-M5-LOCAL-PASS', t5.localCheckStatus === 'PASS' && t5.unassessedItems.length > 0, { local: t5.localCheckStatus, unassessedItems: t5.unassessedItems }, { local: 'PASS', unassessedItems: 'nonempty' });
  rec('D4-M5-GLOBAL-NOT_ASSESSED', t5.globalVerdict === 'NOT_ASSESSED' && t5.status === 'NOT_ASSESSED' && m5.overallStatus === 'NOT_ASSESSED', { globalVerdict: t5.globalVerdict, status: t5.status, overall: m5.overallStatus }, { globalVerdict: 'NOT_ASSESSED', status: 'NOT_ASSESSED', overall: 'NOT_ASSESSED' });
  const heavyInput = { ...m5Input, loadCases: [a, b] };
  saveInput('TB-ENV-heavy-B', heavyInput);
  const heavy = analyzeBeam(heavyInput);
  rec('D4-M5-HEAVY-FAIL-CONTROL', heavy.transferBeam.localCheckStatus === 'FAIL' && heavy.overallStatus === 'FAIL' && heavy.transferBeam.governingCaseIds.topBearing === 'LC-B', { local: heavy.transferBeam.localCheckStatus, overall: heavy.overallStatus, caseId: heavy.transferBeam.governingCaseIds.topBearing }, { local: 'FAIL', overall: 'FAIL', caseId: 'LC-B' });

  // Eq. 6.79: limit = 0.40*50 = 20 MPa; area = 900*900 mm²;
  // Pd = r*20*810000/1000 = r*16200 kN. Inputs isolate bearing by providing ample trial tie/web/strut capacity.
  for (const [label, ratio, expectedLocal] of [['BELOW', 0.9999995, 'PASS'], ['EQUAL', 1, 'PASS'], ['ABOVE', 1.0000005, 'FAIL']] as const) {
    const input = { ...HK_BEAM_PRESETS.transferBeam.inputs, widthMm: 3000, mainBarCount: 40, transferWebBarDia: 32, transferWebSpacingMm: 100, pointLoadGk: 16200 * ratio, pointLoadQk: 0, transferColWidthMm: 900, transferColDepthMm: 900, fcu: 50, loadCases: [{ ...a, id: 'D4-B', gammaG: 1, gammaQ: 1, axialScale: 1 }] };
    saveInput(`TB-BEARING-${label}`, input);
    const r = analyzeBeam(input);
    const t = r.transferBeam;
    const raw = t.topBearingUtilRatio;
    const measured = { targetRatio: ratio, rawRatio: raw, displayedRatio: raw.toFixed(2), Pd_kN: t.Pd_col_kN, stress_MPa: t.sigmaNodeTopCCC_MPa, limit_MPa: t.fcbBedded_MPa, area_mm2: 810000, inputSha256: createHash('sha256').update(JSON.stringify(input)).digest('hex') };
    // 1e-12 tolerance verifies numerical reconstruction only; never enters a verdict comparison.
    rec(`D4-M6-${label}-RAW`, Number.isFinite(raw) && Math.abs(raw - ratio) <= 1e-12 && t.fcbBedded_MPa === 20 && Math.abs(raw - t.Pd_col_kN * 1000 / 810000 / 20) <= 1e-12 && (label === 'EQUAL' ? raw === 1 : label === 'BELOW' ? raw < 1 : raw > 1), measured, { ratio, numericalToleranceOnly: 1e-12, limit_MPa: 20 });
    const others = { tieRatio: t.tieUtilRatio, strutRatio: t.strutUtilRatio, supportRatio: t.supBearingUtilRatio, shear_MPa: t.vSupportMPa, shearLimit_MPa: t.vMaxEq619MPa, webSteelOk: t.webSteelOk, angleOk: t.thetaWithin25To60, thetaLeft: t.thetaLeftDeg, thetaRight: t.thetaRightDeg };
    rec(`D4-M6-${label}-ISOLATED`, t.tieUtilRatio < 1 && t.strutUtilRatio < 1 && t.supBearingUtilRatio < 1 && t.vSupportMPa < t.vMaxEq619MPa && t.webSteelOk && t.thetaWithin25To60, others, 'All other fail flags false');
    rec(`D4-M6-${label}-LOCAL`, t.localCheckStatus === expectedLocal, { local: t.localCheckStatus, ...measured }, { local: expectedLocal, ratio });
  }
  console.log(`D4_SUMMARY ${JSON.stringify({ total: findings.length, pass: findings.filter(f => f.status === 'PASS').length, technicalOnly: true, humanSignoff: false })}`);
  if (findings.some(f => f.status !== 'PASS')) process.exitCode = 2;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
