import type { BeamAnalysisResult, BeamStationSide } from '../types/structural';

const revisions = new WeakMap<BeamAnalysisResult, number>();
let nextRevision = 0;
export function beamResultRevision(result: BeamAnalysisResult): number {
  let id = revisions.get(result);
  if (id === undefined) { id = ++nextRevision; revisions.set(result, id); }
  return id;
}

export interface BeamSectionIdentity { revision: number; caseId: string; index: number; side: BeamStationSide }
export function beamSideLabel(side: BeamStationSide): string {
  return { left: '左側 x⁻ · Left side', right: '右側 x⁺ · Right side', sample: '普通截面（非跳點）· Regular sample (no jump)', unavailable: '側別未提供 · Side not provided' }[side];
}
/** Availability is based only on source metadata at this exact coordinate. */
export function beamSideAvailability(result: BeamAnalysisResult, x: number): string | null {
  const rows = result.stations.filter(row => row.x === x);
  if (rows.every(row => row.side === 'sample')) return null;
  return (['left', 'right'] as const).map(side => `${beamSideLabel(side)}: ${rows.some(row => row.side === side) ? '已提供 · Provided' : '未提供 · Not provided'}`).join(' / ');
}
function sectionAt(result: BeamAnalysisResult, index: number) {
  const sample = result.stations[index];
  if (!sample) return null;
  const side = sample.side ?? 'unavailable';
  const revision = beamResultRevision(result);
  return { sample, index, side, revision, caseId: result.activeLoadCaseId,
    stationId: `${revision}:${result.activeLoadCaseId}:${index}:${side}`,
    worldX: sample.x - result.totalLengthM / 2 };
}
/** Coordinate selection keeps the established nearest/rightmost default. No interpolation. */
export function selectBeamSection(result: BeamAnalysisResult, x: number | null) {
  if (x === null || !Number.isFinite(x) || !result.stations.length) return null;
  const clamped = Math.max(0, Math.min(result.totalLengthM, x));
  let index = 0, distance = Infinity;
  result.stations.forEach((row, i) => {
    const d = Math.abs(row.x - clamped);
    if (d <= distance) { index = i; distance = d; }
  });
  return sectionAt(result, index);
}
/** Rebind a display-case intent, never a persisted row index or old actions. */
export function selectBeamSectionSide(result: BeamAnalysisResult, x: number, side: BeamStationSide) {
  if (!Number.isFinite(x) || side === 'unavailable') return null;
  let index = -1;
  result.stations.forEach((row, i) => {
    if (row.x === x && row.side === side) index = i;
  });
  return index < 0 ? null : sectionAt(result, index);
}
/** Explicit identity is valid only in the same solver result/case, at its physical side. */
export function resolveBeamSection(result: BeamAnalysisResult, x: number | null, identity?: BeamSectionIdentity | null) {
  if (!identity) return selectBeamSection(result, x);
  if (x === null || !Number.isFinite(x) || identity.revision !== beamResultRevision(result) || identity.caseId !== result.activeLoadCaseId || !Number.isInteger(identity.index)) return null;
  const section = sectionAt(result, identity.index);
  return section && section.side === identity.side && section.sample.x === x ? section : null;
}
/** Preserve plotting rows/indices, but navigate each supplied physical side once.
 * At a jump the regular grid row evaluates x+ as does the explicit right row.
 * Canonical selection uses the rightmost representative, matching coordinate default.
 */
export function adjacentBeamSection(result: BeamAnalysisResult, identity: BeamSectionIdentity, direction: -1 | 1) {
  const row = result.stations[identity.index];
  const current = resolveBeamSection(result, row?.x ?? null, identity);
  if (!current) return null;
  const indices: number[] = [];
  result.stations.forEach((row, i) => {
    const previous = result.stations[indices[indices.length - 1]];
    if (previous && previous.x === row.x && previous.side === row.side) indices[indices.length - 1] = i;
    else indices.push(i);
  });
  const position = indices.findIndex(i => result.stations[i].x === current.sample.x && (result.stations[i].side ?? 'unavailable') === current.side);
  return sectionAt(result, indices[Math.max(0, Math.min(indices.length - 1, position + direction))]);
}

export function parseBeamStationCoordinate(value: string): number | null {
  if (!value.trim()) return null;
  const x = Number(value);
  return Number.isFinite(x) ? x : null;
}
export function isStationClick(maxTravelPx: number) { return maxTravelPx <= 5; }
export function emitBeamSelection(source: 'svg' | 'canvas' | 'control', result: BeamAnalysisResult, beforeX: number | null, x: number, hit?: unknown, beforeIdentity?: BeamSectionIdentity | null, afterIdentity?: BeamSectionIdentity | null) {
  const before = resolveBeamSection(result, beforeX, beforeIdentity);
  const after = resolveBeamSection(result, x, afterIdentity);
  if (!after) return;
  window.dispatchEvent(new CustomEvent('beam-station-selection', { detail: { source, before, after, hit } }));
}
