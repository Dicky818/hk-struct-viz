#!/usr/bin/env node
/** D2-SLAB-01 discovery only: no solver imports, no rewriting source files,
 * no engineering PASS and no automatic historical incident closure. Node >=18.
 * Usage: node recheck_historical_slabs.mjs INPUT_DIRECTORY [OUTPUT_DIRECTORY]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const knownTags = ['v0.1.0','v0.1.1','v0.2.0','v0.3.0','v0.3.1','v0.4.0','v0.4.1','v0.5.0','v0.5.1','v0.5.2','v0.5.3','v0.5.4','v0.5.5','v0.5.6','v0.6.0','v0.6.1','v0.7.0','v0.8.0','v0.8.1','v0.9.0','v0.10.0','v0.11.0','v0.11.1','v0.12.0','v0.13.0','v0.14.0','v0.15.0','v0.15.1','v0.16.0','v0.16.5'];
const preSlab = new Set(knownTags.slice(0,5));
const earlyOneWay = new Set(knownTags.slice(5,15));
const positive = ['lxM','lyM','thicknessMm','coverMm','fcu','barDiaX','barSpacingXmm','barDiaY','barSpacingYmm','topBarDia','topBarSpacingMm','punchLinkDia','crackLimitMm'];
const nonnegative = ['gkFinishesKPa','qkImposedKPa'];
const booleans = ['hasDropPanel','hasColumnHead','useExactMomentTransfer','applyFlatSlab09Factor','hasOpening','includeSelfWeight'];
const enumFields = {
  slabType: ['one-way','two-way','flat-slab','waffle','transfer-slab'],
  oneWaySupport: ['simply-supported','continuous','cantilever'],
  mainSteelGrade: ['250','500B','500C'], linkSteelGrade: ['250','500B','500C'],
  columnLocation: ['internal','edge','corner'], waffleDirection: ['one-way','two-way'],
  twoWayCase: ['table65_simply_supported','case1_interior','case2_one_short_disc','case3_one_long_disc','case4_two_adj_disc','case5_two_short_disc','case6_two_long_disc','case7_three_disc_one_long_cont','case8_three_disc_one_short_cont','case9_four_disc_restrained'],
};
const otherElements = new Set(['beam','column','wall','staircase','pad-footing']);
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const finite = x => typeof x === 'number' && Number.isFinite(x);
const tag = v => text(v) ? (v.startsWith('v') ? v : `v${v}`) : null;
function validateInputs(i) {
  const errors = [];
  for (const k of positive) if (!finite(i[k]) || i[k] <= 0) errors.push(`missing/invalid positive ${k}`);
  for (const k of nonnegative) if (!finite(i[k]) || i[k] < 0) errors.push(`missing/invalid nonnegative ${k}`);
  for (const k of booleans) if (typeof i[k] !== 'boolean') errors.push(`missing/invalid boolean ${k}`);
  for (const [k, values] of Object.entries(enumFields)) if (!values.includes(i[k])) errors.push(`missing/invalid enum ${k}`);
  if (!Number.isInteger(i.oneWaySpanCount) || ![2,3,4,5].includes(i.oneWaySpanCount)) errors.push('missing/invalid oneWaySpanCount');
  for (const k of ['colWidthXmm','colWidthYmm','dropSizeXmm','dropSizeYmm','columnHeadDiaMm','openingWidthXmm','openingWidthYmm','toppingMm','ribWidthMm','ribSpacingMm','solidHeadSizeMm']) {
    // Historical SlabInputs contains these fields even while the feature is off.
    if (!finite(i[k]) || i[k] <= 0) errors.push(`missing/invalid positive ${k}`);
  }
  for (const k of ['dropExtraDepthMm','mtTransferKNm','openingOffsetXmm','openingOffsetYmm']) if (!finite(i[k])) errors.push(`missing/invalid finite ${k}`);
  if (finite(i.dropExtraDepthMm) && i.dropExtraDepthMm < 0) errors.push('negative dropExtraDepthMm');
  if (!Number.isInteger(i.waffleBarsPerRib) || i.waffleBarsPerRib < 1 || i.waffleBarsPerRib > 4) errors.push('missing/invalid waffleBarsPerRib');
  if (![30,35,40,45,50,60,70,80,90,100].includes(i.fcu)) errors.push('unsupported historical ConcreteGrade');
  for (const k of ['barDiaX','barDiaY','topBarDia','punchLinkDia']) if (![6,8,10,12,16,20,25,32,40,50].includes(i[k])) errors.push(`invalid HkBarDia ${k}`);
  if (![0.1,0.2,0.3].includes(i.crackLimitMm)) errors.push('invalid crackLimitMm');
  if ('slabShearAnchorageConfirmed' in i && typeof i.slabShearAnchorageConfirmed !== 'boolean') errors.push('invalid slabShearAnchorageConfirmed');
  if ('openingCount' in i && (!Number.isInteger(i.openingCount) || i.openingCount < 0)) errors.push('invalid openingCount');
  if (finite(i.thicknessMm) && finite(i.coverMm)) {
    if (i.thicknessMm - i.coverMm - i.barDiaX / 2 <= 0 || i.thicknessMm - i.coverMm - i.barDiaX - i.barDiaY / 2 <= 0 || i.thicknessMm - i.coverMm - i.topBarDia <= 0) errors.push('nonpositive effective depth; no legacy clamp allowed');
  }
  if (i.slabType === 'waffle' && (i.toppingMm >= i.thicknessMm || i.ribWidthMm >= i.ribSpacingMm)) errors.push('invalid waffle geometry');
  return errors;
}
function screen(parsed, row) {
  if (!obj(parsed)) { row.errors.push('root is not an object'); return; }
  row.version = text(parsed.version) ? parsed.version : (text(parsed.appVersion) ? parsed.appVersion : '');
  row.exportedAt = text(parsed.exportedAt) ? parsed.exportedAt : '';
  row.element = text(parsed.element) ? parsed.element : '';
  row.projectName = parsed.projectName ?? parsed.project?.name ?? '';
  if (parsed.app !== 'HKStructViz') row.errors.push('missing/invalid app');
  if (!row.version) row.errors.push('missing version/appVersion: never infer from filename or export date');
  if (!row.exportedAt || !Number.isFinite(Date.parse(row.exportedAt))) row.errors.push('missing/invalid exportedAt; export date is not issue date');
  if ('schemaVersion' in parsed && !['1.0.0','2.0.0'].includes(parsed.schemaVersion)) row.errors.push('unsupported schemaVersion');
  const versionTag = tag(row.version);
  row.versionExposure = knownTags.includes(versionTag) ? (preSlab.has(versionTag) ? 'unaffected: no slab module' : 'affected') : 'unknown';
  if (row.versionExposure === 'unknown') row.errors.push('version not in frozen tag evidence; obtain original commit/build');
  const i = obj(parsed.inputs) ? parsed.inputs : (obj(parsed) && 'slabType' in parsed ? parsed : null);
  const slabSignal = i && ('slabType' in i || 'lxM' in i || 'thicknessMm' in i);
  if (otherElements.has(row.element) && !slabSignal && obj(parsed.inputs)) {
    if (!row.errors.length) { row.screeningStatus = 'excluded_by_evidence'; row.disposition = 'excluded by evidence'; row.reasons.push('explicit non-slab element; exclusion limited to this file and D2 slab scope'); }
    return;
  }
  if (row.element === 'project' || parsed.project) { row.errors.push('project container requires manual slab/issued-sheet inventory; never skip silently'); return; }
  if (row.element && row.element !== 'slab') row.errors.push('conflicting/unsupported element');
  if (!i) { row.errors.push('missing/invalid slab inputs'); return; }
  row.slabType = i.slabType ?? '';
  row.h_mm = finite(i.thicknessMm) ? i.thicknessMm : null;
  row.fcu_MPa = finite(i.fcu) ? i.fcu : null;
  row.errors.push(...validateInputs(i));
  if (preSlab.has(versionTag)) row.errors.push('slab payload conflicts with tag that has no slab module');
  if (i.slabType === 'transfer-slab') row.errors.push('transfer plate has separate engine; manual shared-symbol exclusion and load inventory required');
  row.isAffectedSlabType = ['two-way','flat-slab','waffle'].includes(i.slabType);
  if (row.isAffectedSlabType) row.reasons.push(`D2 high-risk type ${i.slabType}: constants/section/effective steel require review`);
  if (i.thicknessMm > 400) row.reasons.push('h > 400 mm: depth-floor candidate; check actual effective d, not h');
  if (i.fcu > 40) row.reasons.push('fcu > 40 MPa: legacy strength-cap candidate');
  if (i.slabType === 'two-way') row.reasons.push('two-way X-first / 500 fallback and governing X/Y/support steel');
  if (i.hasDropPanel) row.reasons.push('drop panel: 0.75 top-steel and dSlabAvgMm outside drop require independent verification');
  if (i.slabType === 'waffle') row.reasons.push(`rib bottom-steel/shear-section/anchorage; ${i.waffleDirection ?? 'unknown'} waffle`);
  if (i.hasOpening) row.reasons.push('opening/perimeter/steel-continuity high risk');
  if (i.hasColumnHead) row.reasons.push('column head/punching effective section high risk');
  if (i.barDiaX !== i.barDiaY || i.barSpacingXmm !== i.barSpacingYmm) row.reasons.push('unequal X/Y steel: verify demand-depth-steel pairing');
  if (i.slabType === 'one-way' && earlyOneWay.has(versionTag)) row.reasons.push('early one-way also calls legacy shared helper and generic X-first steel');
  if (i.slabType === 'one-way' && !earlyOneWay.has(versionTag) && knownTags.includes(versionTag)) row.notes.push('source routes ordinary one-way to separate slabShear engine; any case exclusion needs original issued-sheet/build evidence');
  if (versionTag === 'v0.16.5') row.notes.push('constants cap80/no-links floor0.67 corrected; D3–D5 remain held');
  row.requiresEngineerReview = row.errors.length > 0 || row.reasons.length > 0;
  if (!row.errors.length) row.screeningStatus = row.reasons.length ? 'candidate' : 'screened_no_trigger';
  row.notes.push('no-trigger is not exclusion; input file does not prove original engineering decision or actual anchorage/links');
}
async function discover(dir, root, rows, files) {
  for (const e of (await fs.readdir(dir, { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) {
      rows.push(base(path.relative(root,p), 'symbolic link not followed; possible uncounted historical files'));
    } else if (e.isDirectory()) {
      try { await discover(p, root, rows, files); } catch (error) { rows.push(base(path.relative(root,p), `directory unreadable: ${error.message}`)); }
    } else if (e.isFile() && e.name.toLowerCase().endsWith('.hkstruct.json')) files.push(p);
  }
}
function base(file, error) {
  return {file, sha256:'', element:'', version:'', exportedAt:'', projectName:'', slabType:'', h_mm:null, fcu_MPa:null, versionExposure:'unknown', isAffectedSlabType:false, screeningStatus:'unresolved', disposition:'unresolved', requiresEngineerReview:true, reasons:[], errors:error ? [error] : [], notes:[]};
}
function csvCell(x) {
  const value = Array.isArray(x) ? x.join(' | ') : (x ?? '');
  let s = String(value);
  // Prevent spreadsheet formula execution in filenames/metadata; JSON stays verbatim.
  if (/^[\s]*[=+@-]/u.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"','""')}"`;
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length < 1 || args.length > 2 || args.includes('--help')) {
    console.log('Usage: node recheck_historical_slabs.mjs INPUT_DIRECTORY [OUTPUT_DIRECTORY]\nNode >=18. Recursive *.hkstruct.json discovery; default output is INPUT_DIRECTORY/d2-slab-screening.');
    process.exitCode = args.includes('--help') ? 0 : 2; return;
  }
  const root = await fs.realpath(path.resolve(args[0]));
  if (!(await fs.stat(root)).isDirectory()) throw new Error('Input must be a directory');
  const out = path.resolve(args[1] ?? path.join(root,'d2-slab-screening'));
  const rows = [], files = [];
  await discover(root, root, rows, files);
  for (const file of files) {
    const row = base(path.relative(root,file));
    try {
      const raw = await fs.readFile(file);
      row.sha256 = crypto.createHash('sha256').update(raw).digest('hex');
      screen(JSON.parse(raw.toString('utf8').replace(/^\uFEFF/u,'')),row);
    } catch (error) { row.errors.push(`invalid/unreadable JSON: ${error.message}`); }
    if (row.errors.length) { row.screeningStatus = 'unresolved'; row.disposition = 'unresolved'; row.requiresEngineerReview = true; }
    rows.push(row);
  }
  if (!files.length) rows.push(base('.', 'no .hkstruct.json files discovered; historical denominator remains unknown'));
  const counts = {};
  for (const row of rows) counts[row.screeningStatus] = (counts[row.screeningStatus] ?? 0) + 1;
  const result = {audit:'D2-SLAB-01', tool:'historical discovery only; no recalculation or case closure', generatedAt:new Date().toISOString(), inputDirectory:root, scriptSha256:crypto.createHash('sha256').update(await fs.readFile(fileURLToPath(import.meta.url))).digest('hex'), filesDiscovered:files.length, records:rows.length, counts, realHistoricalCasesReplayed:0, historicalCaseDenominator:null, rows};
  await fs.mkdir(out, {recursive:true});
  await fs.writeFile(path.join(out,'historical-slab-screening.json'),JSON.stringify(result,null,2)+'\n');
  const headers = Object.keys(base(''));
  const csv = [headers.map(csvCell).join(','),...rows.map(r => headers.map(k=>csvCell(r[k])).join(','))].join('\r\n')+'\r\n';
  await fs.writeFile(path.join(out,'historical-slab-screening.csv'),'\uFEFF'+csv);
  console.log(JSON.stringify({filesDiscovered:files.length, records:rows.length, counts, json:path.join(out,'historical-slab-screening.json'), csv:path.join(out,'historical-slab-screening.csv')}));
  // Exit 0 means the screening completed, including unresolved files. Never means engineering acceptance.
}
main().catch(error => { console.error(`Screening failed: ${error.message}`); process.exitCode = 2; });
