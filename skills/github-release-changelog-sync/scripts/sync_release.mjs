#!/usr/bin/env node
/**
 * sync_release.mjs
 * Single-source-of-truth validator & README synchronizer.
 * Verifies package.json version matches src/data/changelog.json[0].version
 * and updates bounded AUTO-VERSION and AUTO-CHANGELOG blocks in README.md.
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkgPath = path.join(root, 'package.json');
const changelogPath = path.join(root, 'src', 'data', 'changelog.json');
const readmePath = path.join(root, 'README.md');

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

let readme = fs.readFileSync(readmePath, 'utf8');
readme = replaceBlock(readme, '<!-- AUTO-VERSION-START -->', '<!-- AUTO-VERSION-END -->', versionBadge);
readme = replaceBlock(readme, '<!-- AUTO-CHANGELOG-START -->', '<!-- AUTO-CHANGELOG-END -->', changelogMd);

fs.writeFileSync(readmePath, readme, 'utf8');
console.log(`[sync_release] OK: Verified v${latest.version} and synchronized README.md (${recentEntries.length} recent releases).`);
