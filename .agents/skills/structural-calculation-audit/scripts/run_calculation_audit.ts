#!/usr/bin/env tsx
/**
 * Independent Calculation & Decision-Logic Audit Suite
 * Covers Pilot Tests A, B, C, strict PASS/FAIL boundary discipline,
 * governing-case edge cases, and legacy missing-field migration checks.
 *
 * Usage:
 *   AUDIT_REPO_ROOT=/home/ubuntu/hk-struct-viz npx -y tsx scripts/run_calculation_audit.ts
 *   AUDIT_STRICT_EXIT=1 ... (exits non-zero if any discrepancy is open)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repoRoot = process.env.AUDIT_REPO_ROOT || process.cwd();

async function main() {
  const beamMod = await import(pathToFileURL(path.join(repoRoot, 'src/engine/beamSolver.ts')).href);
  const colMod = await import(pathToFileURL(path.join(repoRoot, 'src/engine/columnSolver.ts')).href);
  const slabMod = await import(pathToFileURL(path.join(repoRoot, 'src/engine/slabSolver.ts')).href);
  const pfMod = await import(pathToFileURL(path.join(repoRoot, 'src/engine/padFootingSolver.ts')).href);

  const { analyzeBeam } = beamMod;
  const { analyzeColumn } = colMod;
  const { analyzeSlab } = slabMod;
  const { analyzePadFooting } = pfMod;

  const snap = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'src/data/workedExamples.snapshot.json'), 'utf-8')
  );
  const getEx = (id: string) => snap.examples.find((e: any) => e.id === id).payload.inputs;

  const fmt = (n: number, d = 6) => (Number.isFinite(n) ? n.toFixed(d) : String(n));
  const findings: Array<{ id: string; status: 'PASS' | 'DISCREPANCY'; detail: string }> = [];
  const rec = (id: string, status: 'PASS' | 'DISCREPANCY', detail: string) => {
    findings.push({ id, status, detail });
    console.log(`[${status}] ${id}: ${detail}`);
  };

  // ============================================================
  // PILOT TEST A — Is self-weight included exactly once?
  // Frozen expectations: w = 10.0000 kN/m, RL = RR = 30.0000 kN (±0.0001),
  // M_mid = +45.0000 kN·m (±0.0001).
  // ============================================================
  const bm1 = getEx('BM1');
  const baseBeam = {
    ...bm1,
    supportType: 'simply-supported',
    spanCount: 1,
    spanM: 6.0,
    spanMode: 'equal',
    spanLengthsM: [6.0],
    leftSupport: 'pinned',
    rightSupport: 'roller',
    sectionType: 'rectangular',
    widthMm: 300,
    depthMm: ((3.0 / 24.5) / 0.300) * 1000, // Exact 408.16326530612247 mm => SW = 3.000000 kN/m at 24.5 kN/m3
    qk: 0,
    tdlGkPeak: 0,
    tdlQkPeak: 0,
    pointLoadGk: 0,
    pointLoadQk: 0,
    axialNk: 0,
    redistributionPct: 0,
    loadCases: [
      {
        id: 'LC-STATIC',
        name: 'Unfactored Static 1.0G',
        enabled: true,
        gammaG: 1.0,
        gammaGMin: 1.0,
        gammaQ: 0.0,
        patternMode: 'all-spans',
        extraUdl_kNm: 0,
        extraPoint_kN: 0,
        axialScale: 1.0,
      },
    ],
    activeLoadCaseId: 'LC-STATIC',
  };

  const resA1 = analyzeBeam({ ...baseBeam, includeSelfWeight: false, gkExtra: 10.0 });
  const resA2 = analyzeBeam({ ...baseBeam, includeSelfWeight: true, gkExtra: 7.0 });
  const lcA1 = resA1.loadCaseResults[0].ulsTrace.spans[0];
  const lcA2 = resA2.loadCaseResults[0].ulsTrace.spans[0];

  const checkA = (label: string, lc: any, res: any, expSw: number, expExtra: number) => {
    const errW = Math.abs(lc.totalUdl_kNm - 10.0);
    const errSw = Math.abs(lc.characteristicSelfWeight_kNm - expSw);
    const errEx = Math.abs(lc.characteristicExtraPermanent_kNm - expExtra);
    const errRL = Math.abs(lc.reactionLeft_kN - 30.0);
    const errRR = Math.abs(lc.reactionRight_kN - 30.0);
    const errM = Math.abs(res.maxSagging_kNm - 45.0);
    const ok = errW <= 1e-4 && errSw <= 1e-4 && errEx <= 1e-4 && errRL <= 1e-4 && errRR <= 1e-4 && errM <= 1e-4;
    rec(
      `PILOT-A (${label})`,
      ok ? 'PASS' : 'DISCREPANCY',
      `SW=${fmt(lc.characteristicSelfWeight_kNm, 4)} (exp ${expSw}), Extra=${fmt(lc.characteristicExtraPermanent_kNm, 4)} (exp ${expExtra}), Total=${fmt(lc.totalUdl_kNm, 4)}, RL=${fmt(lc.reactionLeft_kN, 4)}, RR=${fmt(lc.reactionRight_kN, 4)}, M_mid=${fmt(res.maxSagging_kNm, 4)} kN·m`
    );
  };
  checkA('A1 SW=OFF, extra=10', lcA1, resA1, 0, 10);
  checkA('A2 SW=ON, extra=7, SW=3', lcA2, resA2, 3, 7);

  const resA1Again = analyzeBeam({ ...baseBeam, includeSelfWeight: false, gkExtra: 10.0 });
  const toggleOk =
    Math.abs(resA1Again.maxSagging_kNm - resA1.maxSagging_kNm) < 1e-9 &&
    Math.abs(resA1Again.loadCaseResults[0].ulsTrace.spans[0].characteristicSelfWeight_kNm - 0) < 1e-9;
  rec('PILOT-A (A1→A2→A1 toggle)', toggleOk ? 'PASS' : 'DISCREPANCY', `Repeated A1 matches initial A1 identically (M=${fmt(resA1Again.maxSagging_kNm, 6)})`);

  // ============================================================
  // PILOT TEST B — Column Braced Strict < 15 Both Axes (Cl. 6.2.1.1(b))
  // ============================================================
  const cl1 = getEx('CL1');
  const baseCol = {
    ...cl1,
    shape: 'rectangular',
    bracing: 'braced',
    endCondTopX: 1,
    endCondBotX: 1,
    endCondTopY: 1,
    endCondBotY: 1,
    loadCases: [
      {
        id: 'LC1',
        name: 'Audit Compression',
        enabled: true,
        N_kN: 1200,
        MxTop_kNm: 80,
        MxBot_kNm: -40,
        MyTop_kNm: 60,
        MyBot_kNm: -30,
        Vx_kN: 40,
        Vy_kN: 30,
      },
    ],
    activeLoadCaseId: 'LC1',
  };

  const runB = (label: string, L0: number, h: number, b: number, expSlender: boolean, expX: boolean, expY: boolean) => {
    const r = analyzeColumn({ ...baseCol, clearHeightM: L0, depthMm: h, widthMm: b });
    const c = r.governingCaseResult;
    const pathOk =
      c.isSlender === expSlender &&
      c.isSlenderX === expX &&
      c.isSlenderY === expY &&
      (expX ? c.MaddX_kNm > 0 : c.MaddX_kNm === 0) &&
      (expY ? c.MaddY_kNm > 0 : c.MaddY_kNm === 0);
    rec(
      `PILOT-B (${label})`,
      pathOk ? 'PASS' : 'DISCREPANCY',
      `ratios=(${fmt(c.slenderRatioX, 4)}, ${fmt(c.slenderRatioY, 4)}), isSlender=${c.isSlender} (X=${c.isSlenderX}, Y=${c.isSlenderY}), MaddX=${fmt(c.MaddX_kNm, 3)}, MaddY=${fmt(c.MaddY_kNm, 3)} kN·m`
    );
  };

  runB('(14.99, 14.99) -> SHORT', (14.99 * 400) / 750, 400, 400, false, false, false);
  runB('(15.00, 14.99) -> SLENDER X', 8.0, 400, (0.75 * 8000) / 14.99, true, true, false);
  runB('(14.99, 15.00) -> SLENDER Y (reversed)', 8.0, (0.75 * 8000) / 14.99, 400, true, false, true);
  runB('(14.99, 15.01) -> SLENDER Y', 8.0, (0.75 * 8000) / 14.99, (0.75 * 8000) / 15.01, true, false, true);

  for (const [tag, patch] of [
    ['clearHeightM=NaN', { clearHeightM: Number.NaN }],
    ['clearHeightM=0', { clearHeightM: 0 }],
    ['endCondTopY=4 in braced', { endCondTopY: 4 }],
    ['endCondTopY=undefined (missing)', { endCondTopY: undefined }],
  ] as const) {
    let threw = false;
    let msg = '';
    try {
      const r = analyzeColumn({ ...baseCol, ...patch });
      msg = `DID NOT BLOCK! Returned overallStatus=${r.overallStatus}`;
    } catch (e) {
      threw = true;
      msg = `Blocked via Error: ${e instanceof Error ? e.message : String(e)}`;
    }
    rec(`PILOT-B (${tag})`, threw ? 'PASS' : 'DISCREPANCY', msg);
  }

  // ============================================================
  // PILOT TEST C — Governing Case Survives Trip Into Report (Cl. 5.1.3.3)
  // ============================================================
  const colCBase = {
    ...cl1,
    shape: 'rectangular',
    widthMm: 500,
    depthMm: 500,
    clearHeightM: 3.0,
    bracing: 'braced',
    endCondTopX: 1,
    endCondBotX: 1,
    endCondTopY: 1,
    endCondBotY: 1,
    fcu: 45,
    nx: 3,
    ny: 3,
    mainBarDia: 25,
  };
  const lcA = { id: 'LC-A', name: 'Case A (Max Axial)', enabled: true, N_kN: 3400, MxTop_kNm: 40, MxBot_kNm: -20, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 20, Vy_kN: 0 };
  const lcB = { id: 'LC-B', name: 'Case B (Max Moment)', enabled: true, N_kN: 2000, MxTop_kNm: 360, MxBot_kNm: -180, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 60, Vy_kN: 0 };
  const lcC = { id: 'LC-C', name: 'Case C (Combined Governing)', enabled: true, N_kN: 450, MxTop_kNm: -260, MxBot_kNm: 130, MyTop_kNm: 210, MyBot_kNm: -105, Vx_kN: 50, Vy_kN: 40 };

  const rC_ABC = analyzeColumn({ ...colCBase, loadCases: [lcA, lcB, lcC], activeLoadCaseId: 'LC-A' });
  const rC_CBA = analyzeColumn({ ...colCBase, loadCases: [lcC, lcB, lcA], activeLoadCaseId: 'LC-A' });
  const rC_BAC = analyzeColumn({ ...colCBase, loadCases: [lcB, lcA, lcC], activeLoadCaseId: 'LC-B' });
  const rC_NoC = analyzeColumn({ ...colCBase, loadCases: [lcA, lcB, { ...lcC, enabled: false }], activeLoadCaseId: 'LC-A' });

  const dcrMap = Object.fromEntries(rC_ABC.caseResults.map((c: any) => [c.caseId, c.dcrExact]));
  const cGovernsAllOrders =
    rC_ABC.governingCaseResult.caseId === 'LC-C' &&
    rC_CBA.governingCaseResult.caseId === 'LC-C' &&
    rC_BAC.governingCaseResult.caseId === 'LC-C';
  const signPreserved =
    rC_ABC.governingCaseResult.N_kN === 450 &&
    rC_ABC.governingCaseResult.Mdx_kNm < 0 &&
    rC_ABC.governingCaseResult.Mdy_kNm > 0 &&
    Math.abs(rC_ABC.governingCaseResult.Mdx_kNm - (-260)) < 1e-6 &&
    Math.abs(rC_ABC.governingCaseResult.Mdy_kNm - 210) < 1e-6;
  rec(
    'PILOT-C (Combined Case C governs & order-invariant)',
    cGovernsAllOrders && signPreserved ? 'PASS' : 'DISCREPANCY',
    `DCRs: A=${fmt(dcrMap['LC-A'], 4)}, B=${fmt(dcrMap['LC-B'], 4)}, C=${fmt(dcrMap['LC-C'], 4)}; gov([A,B,C])=${rC_ABC.governingCaseResult.caseId}, gov([C,B,A])=${rC_CBA.governingCaseResult.caseId}, gov([B,A,C])=${rC_BAC.governingCaseResult.caseId}; signs preserved=${signPreserved}`
  );

  const expectedWinnerAB = dcrMap['LC-B'] >= dcrMap['LC-A'] ? 'LC-B' : 'LC-A';
  rec(
    'PILOT-C (Disable C -> switches to verified winner A/B)',
    rC_NoC.governingCaseResult.caseId === expectedWinnerAB ? 'PASS' : 'DISCREPANCY',
    `When LC-C disabled, gov=${rC_NoC.governingCaseResult.caseId} (expected ${expectedWinnerAB})`
  );

  const rTie = analyzeColumn({
    ...colCBase,
    loadCases: [
      { ...lcB, id: 'TIE-1', name: 'Tie 1' },
      { ...lcB, id: 'TIE-2', name: 'Tie 2' },
    ],
    activeLoadCaseId: 'TIE-1',
  });
  rec(
    'PILOT-C (Equal-DCR tie rule)',
    rTie.governingCaseResult.caseId === 'TIE-1' ? 'PASS' : 'DISCREPANCY',
    `Deterministic first-in-order tie rule: selected ${rTie.governingCaseResult.caseId}`
  );

  // Edge 1: ALL load cases disabled
  const rAllDisabled = analyzeColumn({
    ...colCBase,
    loadCases: [
      { ...lcA, enabled: false },
      { ...lcB, enabled: false },
    ],
    activeLoadCaseId: 'LC-A',
  });
  rec(
    'EDGE-COL (All load cases disabled)',
    rAllDisabled.overallStatus !== 'PASS' ? 'PASS' : 'DISCREPANCY',
    `When ALL load cases have enabled=false, overallStatus=${rAllDisabled.overallStatus} (gov=${rAllDisabled.governingCaseResult.caseId})`
  );

  // Edge 2: Shear-FAIL case with lower flexure DCR vs governingCaseResult
  const lcFlexHigher = { id: 'LC-FLEX', name: 'Higher Flexure PASS', enabled: true, N_kN: 1500, MxTop_kNm: 260, MxBot_kNm: -130, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 20, Vy_kN: 0 };
  const lcShearFail = { id: 'LC-SHEAR', name: 'Lower Flexure SHEAR FAIL', enabled: true, N_kN: 1500, MxTop_kNm: 50, MxBot_kNm: -25, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 1800, Vy_kN: 0 };
  const rShearGov = analyzeColumn({ ...colCBase, loadCases: [lcFlexHigher, lcShearFail], activeLoadCaseId: 'LC-FLEX' });
  rec(
    'EDGE-COL (Shear-FAIL case vs governingCaseResult)',
    rShearGov.overallStatus === 'FAIL' && rShearGov.governingCaseResult.caseId === 'LC-SHEAR' ? 'PASS' : 'DISCREPANCY',
    `overallStatus=${rShearGov.overallStatus}, governingCaseResult.caseId=${rShearGov.governingCaseResult.caseId} (dcr=${fmt(rShearGov.governingCaseResult.dcrExact, 3)}, shear=${rShearGov.governingCaseResult.shear.status}) vs failing LC-SHEAR (shear=${rShearGov.caseResults[1].shear.status})`
  );

  // ============================================================
  // SECTION 4 — PASS/FAIL THRESHOLD BOUNDARY DISCIPLINE
  // ============================================================
  let lo = 100;
  let hi = 600;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const r = analyzeColumn({
      ...colCBase,
      loadCases: [{ id: 'B', name: 'B', enabled: true, N_kN: 1500, MxTop_kNm: mid, MxBot_kNm: -mid / 2, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 10, Vy_kN: 0 }],
      activeLoadCaseId: 'B',
    });
    if (r.governingCaseResult.dcrExact < 1.00005) lo = mid;
    else hi = mid;
  }
  const rColBound = analyzeColumn({
    ...colCBase,
    loadCases: [{ id: 'B', name: 'B', enabled: true, N_kN: 1500, MxTop_kNm: (lo + hi) / 2, MxBot_kNm: -(lo + hi) / 4, MyTop_kNm: 0, MyBot_kNm: 0, Vx_kN: 10, Vy_kN: 0 }],
    activeLoadCaseId: 'B',
  });
  const colDcr = rColBound.governingCaseResult.dcrExact;
  rec(
    'THRESHOLD-COL (Raw DCR > 1.0000 must FAIL)',
    colDcr > 1.0 && rColBound.governingCaseResult.status === 'FAIL' ? 'PASS' : 'DISCREPANCY',
    `At raw dcrExact=${fmt(colDcr, 6)} (> 1.0), status=${rColBound.governingCaseResult.status}`
  );

  const sl1 = getEx('SL1');
  let sLo = 1.0;
  let sHi = 25.0;
  for (let i = 0; i < 40; i++) {
    const mid = (sLo + sHi) / 2;
    const rs = analyzeSlab({ ...sl1, qkImposedKPa: mid });
    if (rs.governingStrip.utilRatio < 1.0005) sLo = mid;
    else sHi = mid;
  }
  const rsBound = analyzeSlab({ ...sl1, qkImposedKPa: (sLo + sHi) / 2 });
  rec(
    'THRESHOLD-SLAB (Raw utilRatio > 1.0000 must FAIL)',
    rsBound.governingStrip.utilRatio > 1.0 && rsBound.governingStrip.status === 'FAIL' ? 'PASS' : 'DISCREPANCY',
    `At raw utilRatio=${fmt(rsBound.governingStrip.utilRatio, 6)} (> 1.0), strip status=${rsBound.governingStrip.status}, overall=${rsBound.overallStatus}`
  );

  // ============================================================
  // LEGACY SAVED-FILE MISSING FIELD CHECKS
  // ============================================================
  const pf1 = getEx('PF1');
  const pfMissing = analyzePadFooting({ ...pf1, soilBearingKPa: null });
  rec(
    'MIGRATION-PF (Missing/null soil qa fail-closed)',
    pfMissing.blocked && pfMissing.verdicts.slsBearing === 'BLOCKED' ? 'PASS' : 'DISCREPANCY',
    `soilBearingKPa=null -> blocked=${pfMissing.blocked}, slsBearing=${pfMissing.verdicts.slsBearing}`
  );

  // Legacy BeamLoadCase missing extraPoint_kN
  let beamLegacyOk = false;
  let beamLegacyMsg = '';
  try {
    const legacyCase: any = { ...baseBeam.loadCases[0] };
    delete legacyCase.extraPoint_kN;
    const rLeg = analyzeBeam({ ...baseBeam, includeSelfWeight: false, gkExtra: 10.0, loadCases: [legacyCase] });
    const rl = rLeg.loadCaseResults[0].ulsTrace.spans[0].reactionLeft_kN;
    beamLegacyOk = Number.isFinite(rl) && Math.abs(rl - 30.0) <= 1e-4;
    beamLegacyMsg = `Missing extraPoint_kN -> reactionLeft_kN=${rl}, overallStatus=${rLeg.overallStatus}`;
  } catch (e) {
    beamLegacyOk = true;
    beamLegacyMsg = `Explicitly rejected via Error: ${e instanceof Error ? e.message : String(e)}`;
  }
  rec('MIGRATION-BEAM (Missing extraPoint_kN must not leak NaN)', beamLegacyOk ? 'PASS' : 'DISCREPANCY', beamLegacyMsg);

  console.log('\n=== AUDIT SUMMARY ===');
  const passCount = findings.filter((f) => f.status === 'PASS').length;
  const discCount = findings.filter((f) => f.status === 'DISCREPANCY').length;
  console.log(`PASS: ${passCount} / ${findings.length} | OPEN DISCREPANCY: ${discCount} / ${findings.length}`);
  if (process.env.AUDIT_STRICT_EXIT === '1' && discCount > 0) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
