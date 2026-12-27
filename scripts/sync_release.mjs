#!/usr/bin/env node
/**
 * sync_release.mjs
 * Single-source-of-truth validator & README synchronizer.
 * Verifies:
 *   1. package.json version matches src/data/changelog.json[0].version
 *   2. public/HKStructViz-User-Manual-v<version>.pdf exists (> 10 KB) with no stale older PDFs
 *   3. src/data/workedExamples.snapshot.json solverVersion matches current version
 *   4. Bounded AUTO-VERSION, AUTO-MANUAL, and AUTO-CHANGELOG blocks in README.md are synchronized
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkgPath = path.join(root, 'package.json');
const changelogPath = path.join(root, 'src', 'data', 'changelog.json');
const readmePath = path.join(root, 'README.md');
const publicDir = path.join(root, 'public');
const snapshotPath = path.join(root, 'src', 'data', 'workedExamples.snapshot.json');

function fail(msg) {
  console.error(`[sync_release] ERROR: ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(pkgPath)) fail('package.json not found in current working directory.');
if (!fs.existsSync(changelogPath)) fail('src/data/changelog.json not found.');
if (!fs.existsSync(readmePath)) fail('README.md not found.');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const changelog = JSON.parse(fs.readFileSync(changelogPath, 'utf8'));

if (!Array.isArray(changelog) || changelog.length === 0) {
  fail('src/data/changelog.json must be a non-empty JSON array.');
}

const latest = changelog[0];
if (pkg.version !== latest.version) {
  fail(`Version mismatch: package.json (${pkg.version}) !== changelog.json[0] (${latest.version}).`);
}

for (const field of ['version', 'releaseDate', 'summary', 'added', 'changed', 'fixed', 'removed']) {
  if (!(field in latest)) {
    fail(`Latest changelog entry (${latest.version}) is missing required field "${field}".`);
  }
}

// Enforce per-release Bilingual User Manual PDF synchronization
const expectedManualFilename = `HKStructViz-User-Manual-v${latest.version}.pdf`;
const expectedManualPath = path.join(publicDir, expectedManualFilename);
if (fs.existsSync(publicDir)) {
  const manualPdfs = fs
    .readdirSync(publicDir)
    .filter((f) => /^HKStructViz-User-Manual-v.*\.pdf$/i.test(f));

  if (!fs.existsSync(expectedManualPath)) {
    fail(
      `Missing User Manual PDF for v${latest.version}: expected public/${expectedManualFilename}. Run "npm run build:manual" before committing.`
    );
  }
  const manualSize = fs.statSync(expectedManualPath).size;
  if (manualSize < 10_000) {
    fail(`User Manual PDF public/${expectedManualFilename} is unexpectedly small (${manualSize} bytes).`);
  }
  const stalePdfs = manualPdfs.filter((f) => f !== expectedManualFilename);
  if (stalePdfs.length > 0) {
    fail(
      `Stale older User Manual PDF(s) found in public/: ${stalePdfs.join(', ')}. Remove stale PDFs (npm run build:manual does this automatically).`
    );
  }
}

// Enforce workedExamples.snapshot.json solverVersion alignment when snapshot exists
if (fs.existsSync(snapshotPath)) {
  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  if (snapshot.solverVersion !== latest.version) {
    fail(
      `Worked examples snapshot mismatch: src/data/workedExamples.snapshot.json solverVersion (${snapshot.solverVersion}) !== v${latest.version}. Run "npm run build:manual".`
    );
  }
}

function replaceBlock(content, startMarker, endMarker, replacement) {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    fail(`Missing or malformed markers ${startMarker} ... ${endMarker} in README.md.`);
  }
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  return `${before}\n${replacement}\n${after}`;
}

function formatList(label, items) {
  if (!items || items.length === 0) return '';
  return `- **${label}**：${items.join('；')}\n`;
}

const recentEntries = changelog.slice(0, 5);
const changelogMd = recentEntries
  .map((entry) => {
    const impact = entry.calculationImpact ? ' `CoP 計算變動`' : '';
    let block = `### v${entry.version} (${entry.releaseDate})${impact}\n`;
    block += `> ${entry.summary}\n\n`;
    block += formatList('新增 (Added)', entry.added);
    block += formatList('優化與更新 (Changed)', entry.changed);
    block += formatList('錯誤修正 (Fixed)', entry.fixed);
    block += formatList('移除／剷除 (Removed)', entry.removed);
    return block.trimEnd();
  })
  .join('\n\n');

const versionBadge = `![Version](https://img.shields.io/badge/version-v${latest.version}-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-${latest.releaseDate.replace(/-/g, '--')}-0F766E?style=flat-square)`;
const manualLine = `- **《HKStructViz v${latest.version} 結構工程師使用說明書（繁中加英文）》PDF（每版自動同步）**：由單一數據源快照與最新變更摘要自動以 Typst 編譯生成（[\`public/${expectedManualFilename}\`](public/${expectedManualFilename})），點擊網頁右上角「說明書 Manual PDF」按鈕即可下載，完整涵蓋七大鋼筋混凝土構件（含樁承台 Pile Cap）全部 35 個算例、轉換梁／轉換板、D2-SLAB-01 三階段樓板抗剪與沖切指南、工程模型傳力基準、6 大工程合理性手算核對法則與屋宇署 CoP／CEDD Geoguides 1–7 對照表。`;

let readme = fs.readFileSync(readmePath, 'utf8');
readme = replaceBlock(readme, '<!-- AUTO-VERSION-START -->', '<!-- AUTO-VERSION-END -->', versionBadge);
if (readme.includes('<!-- AUTO-MANUAL-START -->') && readme.includes('<!-- AUTO-MANUAL-END -->')) {
  readme = replaceBlock(readme, '<!-- AUTO-MANUAL-START -->', '<!-- AUTO-MANUAL-END -->', manualLine);
}
readme = replaceBlock(readme, '<!-- AUTO-CHANGELOG-START -->', '<!-- AUTO-CHANGELOG-END -->', changelogMd);

fs.writeFileSync(readmePath, readme, 'utf8');
console.log(
  `[sync_release] OK: Verified v${latest.version}, public/${expectedManualFilename}, workedExamples.snapshot.json, and synchronized README.md (${recentEntries.length} recent releases).`
);
