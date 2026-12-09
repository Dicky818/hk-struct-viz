import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { analyzeBeam } from '../../engine/beamSolver';
import { adjacentBeamSection, resolveBeamSection, selectBeamSection, selectBeamSectionSide } from '../../engine/beamSectionSelection';
import { rebindBeamDisplaySection, useBeamStore } from '../useBeamStore';
import type { BeamInputs } from '../../types/structural';
const inputs: BeamInputs = JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w4/station.hkstruct.json', import.meta.url), 'utf8')).inputs;
beforeEach(() => {
  vi.stubGlobal('window', Object.assign(new EventTarget(), {
    localStorage: { getItem: () => null, setItem: () => {} },
    location: { origin: 'https://example.test', pathname: '/', search: '', hash: '' },
  }));
  useBeamStore.getState().setInputs({ ...inputs, pointLoadGk: 60 });
  useBeamStore.getState().setHoverX(null);
});
afterEach(() => { useBeamStore.getState().flushInputsPersistence(); vi.unstubAllGlobals(); });
function chooseLeft(x: number) {
  const result = analyzeBeam(useBeamStore.getState().inputs);
  const left = adjacentBeamSection(result, selectBeamSection(result, x)!, -1)!;
  expect(left.side).toBe('left'); expect(left.sample.x).toBe(x);
  useBeamStore.getState().setSelectedSection(left);
  return { result, left };
}
const pathways = {
  setter: () => useBeamStore.getState().setActiveLoadCaseId('QA-HALF'),
  input: () => useBeamStore.getState().updateInput('activeLoadCaseId', 'QA-HALF'),
};
describe('display-only physical section rebinding against fresh solver output', () => {
  for (const continuous of [false, true]) for (const [path, change] of Object.entries(pathways)) {
    it(`${continuous ? 'continuous support' : 'point load'} left → HALF via ${path} retains x/side, not old actions`, () => {
      if (continuous) useBeamStore.getState().setInputs({ ...inputs, supportType: 'continuous', spanCount: 2, spanM: 6, spanLengthsM: [6, 6], pointLoadGk: 0, redistributionPct: 0 });
      const x = continuous ? 6 : 3;
      const { left } = chooseLeft(x);
      const originalInputs = useBeamStore.getState().inputs;
      change();
      expect(useBeamStore.getState().pendingSection).toEqual({ x, side: 'left', caseId: 'QA-HALF' });
      expect(useBeamStore.getState().inputs).toEqual({ ...originalInputs, activeLoadCaseId: 'QA-HALF' });
      const result = analyzeBeam(useBeamStore.getState().inputs);
      expect(resolveBeamSection(result, x, useBeamStore.getState().selectedSection)).toBeNull();
      rebindBeamDisplaySection(result);
      const state = useBeamStore.getState();
      const fresh = resolveBeamSection(result, state.hoverX, state.selectedSection)!;
      expect(fresh.side).toBe('left'); expect(fresh.sample.x).toBe(x);
      expect(fresh.revision).not.toBe(left.revision); expect(fresh.stationId).not.toBe(left.stationId);
      expect(fresh.caseId).toBe('QA-HALF'); expect(state.pendingSection).toBeNull();
      expect(fresh.sample).toBe(result.stations[fresh.index]);
      // Independent elastic statics: point 67.5/+15; equal spans -22.5/-18.75.
      expect(fresh.sample.M).toBeCloseTo(continuous ? -22.5 : 67.5, 8);
      expect(fresh.sample.V).toBeCloseTo(continuous ? -18.75 : 15, 8);
      expect(fresh.sample.N).toBe(-100);
      expect(fresh.sample.V).not.toBe(left.sample.V);
    });
  }
  it('envelope mode preserves physical side with fresh identity, then returns to same-case actions', () => {
    const { left } = chooseLeft(3);
    useBeamStore.getState().setActiveLoadCaseId('envelope');
    const envelope = analyzeBeam(useBeamStore.getState().inputs);
    rebindBeamDisplaySection(envelope);
    expect(useBeamStore.getState().selectedSection).toMatchObject({ caseId: 'envelope', side: 'left' });
    expect(useBeamStore.getState().selectedSection!.revision).not.toBe(left.revision);
    useBeamStore.getState().setActiveLoadCaseId('QA-HALF');
    const half = analyzeBeam(useBeamStore.getState().inputs);
    rebindBeamDisplaySection(half);
    expect(resolveBeamSection(half, 3, useBeamStore.getState().selectedSection)!.sample.V).toBe(15);
  });
  it('new runtime row index is selected by x/side, never by the old index', () => {
    const { left } = chooseLeft(3);
    useBeamStore.getState().setActiveLoadCaseId('QA-HALF');
    const solved = analyzeBeam(useBeamStore.getState().inputs);
    const result = { ...solved, stations: solved.stations.slice(1) };
    rebindBeamDisplaySection(result);
    const identity = useBeamStore.getState().selectedSection!;
    expect(identity.index).toBe(left.index - 1);
    expect(result.stations[identity.index]).toMatchObject({ x: 3, side: 'left', M: 67.5, V: 15, N: -100 });
  });
  it('missing physical side clears x/identity and reports unavailable, never falls back to right', () => {
    chooseLeft(3);
    useBeamStore.getState().setActiveLoadCaseId('QA-HALF');
    const solved = analyzeBeam(useBeamStore.getState().inputs);
    const missing = { ...solved, stations: solved.stations.filter(s => !(s.x === 3 && s.side === 'left')) };
    expect(selectBeamSectionSide(missing, 3, 'left')).toBeNull();
    rebindBeamDisplaySection(missing);
    const state = useBeamStore.getState();
    expect(state.selectedSection).toBeNull(); expect(state.hoverX).toBeNull();
    expect(state.sectionUnavailable).toContain('Side not provided: QA-HALF / left / x=3.00 m');
    expect(resolveBeamSection(missing, state.hoverX, state.selectedSection)).toBeNull();
  });
  it('a real zero-action case retains its supplied left metadata and binds zero, not old forces', () => {
    const raw = { ...inputs, pointLoadGk: 60, loadCases: [...inputs.loadCases!, { ...inputs.loadCases![0], id: 'ZERO', gammaG: 0, gammaGMin: 0, gammaQ: 0, axialScale: 0 }] };
    useBeamStore.getState().setInputs(raw);
    chooseLeft(3);
    useBeamStore.getState().setActiveLoadCaseId('ZERO');
    const result = analyzeBeam(useBeamStore.getState().inputs);
    expect(result.activeLoadCaseId).toBe('ZERO');
    rebindBeamDisplaySection(result);
    const section = resolveBeamSection(result, 3, useBeamStore.getState().selectedSection)!;
    expect(section.side).toBe('left'); expect(section.caseId).toBe('ZERO');
    expect(section.sample).toMatchObject({ x: 3, M: 0, V: 0, N: 0 });
    expect(useBeamStore.getState().sectionUnavailable).toBeNull();
  });
  it('missing requested case does not silently bind solver fallback envelope', () => {
    chooseLeft(3);
    useBeamStore.getState().setActiveLoadCaseId('MISSING');
    const result = analyzeBeam(useBeamStore.getState().inputs);
    expect(result.activeLoadCaseId).toBe('envelope');
    rebindBeamDisplaySection(result);
    expect(useBeamStore.getState().selectedSection).toBeNull();
    expect(useBeamStore.getState().hoverX).toBeNull();
    expect(useBeamStore.getState().sectionUnavailable).toContain('MISSING / left');
  });
  it('reimport, arbitrary load edit and invalid geometry cancel pending intent', () => {
    for (const reset of [
      () => useBeamStore.getState().setInputs(useBeamStore.getState().inputs),
      () => useBeamStore.getState().updateInput('gkExtra', 12),
      () => useBeamStore.getState().updateInput('depthMm', 0),
    ]) {
      useBeamStore.getState().setInputs({ ...inputs, pointLoadGk: 60 });
      chooseLeft(3); useBeamStore.getState().setActiveLoadCaseId('QA-HALF'); reset();
      expect(useBeamStore.getState().pendingSection).toBeNull();
      expect(useBeamStore.getState().selectedSection).toBeNull();
    }
    expect(useBeamStore.getState().hoverX).toBeNull();
  });
});
