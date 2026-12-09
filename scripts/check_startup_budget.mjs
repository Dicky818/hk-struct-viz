#!/usr/bin/env node
// Run after vite build: node scripts/check_startup_budget.mjs [build-directory]
// Traverse static imports only: ordinary mobile Beam does not request its 3D
// viewport until visible. KaTeX remains deliberately eager for print safety.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const directory = resolve(process.argv[2] || 'dist');
const manifest = JSON.parse(readFileSync(resolve(directory, '.vite/manifest.json'), 'utf8'));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry);
assert(entry, 'HTML entry must exist in build manifest');
// Rollup may emit the lazy workspace as a shared chunk (e.g. _BeamWorkspace-HASH.js).
// Start at the HTML entry, not an arbitrary manifest item matching a filename.
const workspaceRoots = [...new Set(manifest[entry].dynamicImports || [])].filter(key =>
  manifest[key]?.name === 'BeamWorkspace' || key === 'src/components/BeamWorkspace.tsx');
assert.equal(workspaceRoots.length, 1, 'Exactly one lazy Beam workspace is required from the entry');
const [beam] = workspaceRoots;
function closure(roots) {
  const seen = new Set();
  const visit = key => {
    if (seen.has(key)) return;
    assert(manifest[key], `Missing manifest dependency ${key}`);
    seen.add(key);
    for (const dependency of manifest[key].imports || []) visit(dependency);
  };
  roots.forEach(visit);
  return [...seen];
}
const initialHtml = readFileSync(resolve(directory, 'index.html'), 'utf8');
for (const tag of initialHtml.match(/<(?:link|script)\b[^>]*>/gi) || []) {
  assert(!/vendor-(?:three|r3f)|Viewport3D|ChangelogModal/i.test(tag), `Non-critical asset loaded by HTML: ${tag}`);
}
const startup = closure([entry, beam]);
for (const key of startup) {
  assert(!/vendor-(three|r3f|misc)|Viewport3D|ChangelogModal|bootRefinementExample|audit061\/|columnActionsExample|slabUlsExample/.test(key), `Lazy-only dependency leaked into mobile startup: ${key}`);
}
const files = [...new Set(startup.map(key => manifest[key].file))];
const rawBytes = files.reduce((sum, file) => sum + readFileSync(resolve(directory, file)).length, 0);
const gzipBytes = files.reduce((sum, file) => sum + gzipSync(readFileSync(resolve(directory, file))).length, 0);
// Includes eager KaTeX. Guard the actual full dependency closure, not entry size.
assert(rawBytes < 800_000, `Startup JS exceeds 800 kB budget: ${rawBytes}`);
assert(gzipBytes < 260_000, `Startup gzip exceeds 260 kB budget: ${gzipBytes}`);
const bootKey = 'src/data/bootRefinementExample.ts';
assert(manifest[bootKey], 'Missing isolated refinement boot chunk');
assert(!startup.includes(bootKey), 'Ordinary Beam must not fetch refinement boot');
const bootStatic = closure([bootKey]);
for (const key of bootStatic) {
  assert(key === bootKey || startup.includes(key), `Example boot imports a case eagerly: ${key}`);
}
assert((manifest[bootKey].dynamicImports || []).length >= 8, 'Refinement boot must retain per-case dynamic imports');
console.log(JSON.stringify({ directory, startupFiles: files, rawBytes, gzipBytes, refinementBoot: manifest[bootKey].file }, null, 2));
