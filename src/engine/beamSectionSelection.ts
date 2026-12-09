import type { BeamAnalysisResult } from '../types/structural';

const revisions = new WeakMap<BeamAnalysisResult, number>();
let nextRevision = 0;
export function beamResultRevision(result: BeamAnalysisResult): number {
  let id = revisions.get(result);
  if (id === undefined) { id = ++nextRevision; revisions.set(result, id); }
  return id;
}

/** Snap to the actual solved row. Never reconstruct actions from display values.
 * Equal-distance ties and duplicate coordinates choose the rightmost row.
 */
export function selectBeamSection(result: BeamAnalysisResult, x: number | null) {
  if (x === null || !Number.isFinite(x) || !result.stations.length) return null;
  const clamped = Math.max(0, Math.min(result.totalLengthM, x));
  let index = 0, distance = Infinity;
  result.stations.forEach((row, i) => {
    const d = Math.abs(row.x - clamped);
    if (d <= distance) { index = i; distance = d; }
  });
  const sample = result.stations[index];
  const duplicate = result.stations.some((row, i) => i !== index && row.x === sample.x);
  const side = duplicate ? 'right' : 'sample';
  const revision = beamResultRevision(result);
  return { sample, index, side, revision, caseId: result.activeLoadCaseId,
    stationId: `${revision}:${result.activeLoadCaseId}:${index}:${side}`,
    worldX: sample.x - result.totalLengthM / 2 };
}

export function isStationClick(maxTravelPx: number) { return maxTravelPx <= 5; }

export function emitBeamSelection(source: 'svg' | 'canvas' | 'control', result: BeamAnalysisResult, beforeX: number | null, x: number, hit?: unknown) {
  const before = selectBeamSection(result, beforeX);
  const after = selectBeamSection(result, x);
  if (!after) return;
  window.dispatchEvent(new CustomEvent('beam-station-selection', { detail: {
    source, before, after, hit,
  } }));
}
