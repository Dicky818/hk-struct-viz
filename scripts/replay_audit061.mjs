#!/usr/bin/env node
/** Run the production TypeScript engines, not a second implementation of the equations.
 * npm ci; node scripts/replay_audit061.mjs [path/to/checked-out-version]
 * The inputs are always this script's frozen v0.6.1 fixtures, including when replaying v0.6.0.
 */
import { createServer } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(here, '..'));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const pkg = await read(path.join(root, 'package.json'));
const server = await createServer({ root, configFile: false, logLevel: 'silent', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
try {
  const out = { engineVersion: pkg.version, fixtureVersion: '0.6.1' };
  for (const element of ['beam', 'slab', 'column', 'wall']) {
    const fixture = await read(path.join(here, '../src/data/audit061', `${element}.json`));
    const engine = await server.ssrLoadModule(`/src/engine/${element}Solver.ts`);
    const result = engine[`analyze${element[0].toUpperCase()}${element.slice(1)}`](fixture.inputs);
    if (element === 'beam') {
      const {wd_kNm, d_mm, maxSagging_kNm, maxShear_kN, shear} = result;
      out.beam = {wd_kNm, d_mm, maxSagging_kNm, maxShear_kN, shear};
    } else if (element === 'slab') {
      const {nUlsKPa, dxMm, maxMomentKNmPerM, maxShearKNPerM, slabShearStressMPa, slabVcMPa, slabShearStatus} = result;
      out.slab = {nUlsKPa, dxMm, maxMomentKNmPerM, maxShearKNPerM, slabShearStressMPa, slabVcMPa, slabShearStatus, regime: result.solidSlabShear?.regime ?? null};
    } else if (element === 'column') {
      const {caseId, shear, sameSectionShear} = result.activeCaseResult;
      const fields = s => ({bvd_mm2:s.bvd_mm2, d_eff_mm:s.d_eff_mm, v_MPa:s.v_MPa, vc_MPa:s.vc_MPa, vcEnhanced_MPa:s.vcEnhanced_MPa, AsvReq_mm2:s.AsvReq_mm2, AsvProv_mm2:s.AsvProv_mm2, shearStatus:s.status});
      out.column = {caseId, envelope:fields(shear), verifiedStation:sameSectionShear?.check ? fields(sameSectionShear.check) : null};
    } else {
      const {base, top, momentEnvelope} = result;
      out.wall = {base, selected:engine.wallStation(fixture.inputs, fixture.stationM), top, governing:momentEnvelope?.governing ?? null};
    }
  }
  console.log(JSON.stringify(out, null, 2));
} finally {
  await server.close();
}
