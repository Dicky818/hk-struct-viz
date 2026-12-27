import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { analyzeBeam } from '../../engine/beamSolver';
import { adjacentBeamSection, selectBeamSection } from '../../engine/beamSectionSelection';
import { rebindBeamDisplaySection, useBeamStore } from '../../store/useBeamStore';
import { BeamSectionPrint } from '../BeamSectionPrint';
import { ForceDiagrams } from '../ForceDiagrams';
import type { BeamInputs } from '../../types/structural';
const inputs: BeamInputs = JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w4/station.hkstruct.json', import.meta.url), 'utf8')).inputs;
// This SSR harness reads current state; browser hook subscriptions are checked independently.
vi.mock('../../store/useBeamStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useBeamStore')>();
  const hook = <T,>(selector: (state: ReturnType<typeof actual.useBeamStore.getState>) => T) => selector(actual.useBeamStore.getState());
  return { ...actual, useBeamStore: Object.assign(hook, actual.useBeamStore) };
});
beforeEach(() => {
  vi.stubGlobal('window', Object.assign(new EventTarget(), {
    localStorage: { getItem: () => null, setItem: () => {} },
    location: { origin: 'https://example.test', pathname: '/', search: '', hash: '' },
  }));
  useBeamStore.getState().setInputs({ ...inputs, pointLoadGk: 60 });
  useBeamStore.getState().setHoverX(null);
});
afterEach(() => { useBeamStore.getState().flushInputsPersistence(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function view(result: ReturnType<typeof analyzeBeam>) {
  const state = useBeamStore.getState();
  return renderToStaticMarkup(<ForceDiagrams lang="zh-HK" inputs={state.inputs} result={result} hoverX={state.hoverX} selectedSection={state.selectedSection} onHoverX={state.setHoverX} onSelectSection={state.setSelectedSection} onSelectLoadCase={state.setActiveLoadCaseId} />);
}
describe('D5 shared physical station presentation and state lifecycle', () => {
  it.each(['left', 'right'] as const)('screen and native A4 preserve exact %s-side raw actions and identity', side => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    const right = selectBeamSection(result, 3)!;
    const selected = side === 'right' ? right : adjacentBeamSection(result, right, -1)!;
    useBeamStore.getState().setSelectedSection(selected);
    const screen = view(result), print = renderToStaticMarkup(<BeamSectionPrint result={result} />);
    for (const html of [screen, print]) {
      expect(html).toContain(`data-station-id="${selected.stationId}"`);
      expect(html).toContain(`data-side="${side}"`);
      expect(html).toContain(`V=${side === 'left' ? '30.00' : '-30.00'} kN`);
      expect(html).toContain('M=135.00 kN·m');
      expect(html).toContain(side === 'left' ? '左側 x⁻ · Left side' : '右側 x⁺ · Right side');
    }
    expect(screen).toContain(`data-testid="beam-action-V" data-value="${selected.sample.V}"`);
    expect((screen.match(/stroke="#38BDF8" stroke-width="1.5"/g) ?? [])).toHaveLength(3);
  });
  it('same-coordinate canvas/control selection restores nearest default instead of retaining stale left side', () => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    useBeamStore.getState().setSelectedSection(adjacentBeamSection(result, selectBeamSection(result, 3)!, -1)!);
    useBeamStore.getState().setHoverX(3);
    expect(useBeamStore.getState().selectedSection).toBeNull();
    expect(view(result)).toContain('V=-30.00 kN');
  });
  it('case change fails closed until fresh left-side identity and same-case actions are bound', () => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    const left = adjacentBeamSection(result, selectBeamSection(result, 3)!, -1)!;
    useBeamStore.getState().setSelectedSection(left);
    useBeamStore.getState().setActiveLoadCaseId('QA-HALF');
    const next = analyzeBeam(useBeamStore.getState().inputs);
    expect(view(next)).not.toContain('data-testid="beam-action-V"');
    expect(renderToStaticMarkup(<BeamSectionPrint result={next} />)).toBe('');
    rebindBeamDisplaySection(next);
    const identity = useBeamStore.getState().selectedSection!;
    expect(identity.side).toBe('left');
    expect(identity.caseId).toBe('QA-HALF');
    expect(identity.revision).not.toBe(left.revision);
    expect(next.stations[identity.index].side).toBe('left');
    expect(view(next)).toContain('V=15.00 kN');
    expect(view(next)).toContain('M=67.50 kN·m');
    expect(view(next)).toContain('N=-100.00 kN');
    expect(view(next)).not.toContain('V=30.00 kN');
  });
  it('reimport of identical inputs clears transient side identity', () => {
    const state = useBeamStore.getState(), result = analyzeBeam(state.inputs);
    state.setSelectedSection(adjacentBeamSection(result, selectBeamSection(result, 3)!, -1)!);
    state.setInputs(state.inputs);
    expect(useBeamStore.getState().selectedSection).toBeNull();
  });
  it('invalid geometry clears coordinate and side together', () => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    useBeamStore.getState().setSelectedSection(selectBeamSection(result, 3)!);
    useBeamStore.getState().updateInput('depthMm', 0);
    expect(useBeamStore.getState().selectedSection).toBeNull();
    expect(useBeamStore.getState().hoverX).toBeNull();
  });
  it('stale selection cannot display stale actions or native print section', () => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    useBeamStore.getState().setSelectedSection(selectBeamSection(result, 3)!);
    const next = analyzeBeam(useBeamStore.getState().inputs);
    expect(view(next)).not.toContain('data-testid="beam-action-V"');
    expect(renderToStaticMarkup(<BeamSectionPrint result={next} />)).toBe('');
  });
  it('envelope mode explicitly disclaims same-case simultaneous actions on screen and print', () => {
    useBeamStore.getState().setActiveLoadCaseId('envelope');
    const result = analyzeBeam(useBeamStore.getState().inputs);
    useBeamStore.getState().setSelectedSection(selectBeamSection(result, 3)!);
    expect(view(result)).toContain('not a same-case simultaneous action set');
    expect(renderToStaticMarkup(<BeamSectionPrint result={result} />)).toContain('Independent envelope section');
  });
  it.each(['sample', 'left', 'right'] as const)('canonical %s print header is immediately followed by complete M V N, then bilingual side details', side => {
    if (side === 'sample') useBeamStore.getState().setInputs(inputs);
    const result = analyzeBeam(useBeamStore.getState().inputs);
    const right = selectBeamSection(result, side === 'sample' ? 1.5 : 3)!;
    const selected = side === 'left' ? adjacentBeamSection(result, right, -1)! : right;
    useBeamStore.getState().setSelectedSection(selected);
    const html = renderToStaticMarkup(<BeamSectionPrint result={result} />);
    const prefix = `Same section · ${selected.caseId} · #${selected.index} / ${side} · x=${selected.sample.x.toFixed(2)} m`;
    const action = `M=${selected.sample.M.toFixed(2)} kN·m · V=${selected.sample.V.toFixed(2)} kN · N=${selected.sample.N.toFixed(2)} kN (+C/−T)`;
    expect(html).toContain(`${prefix}</div><div class="whitespace-nowrap">${action}</div>`);
    expect(html.match(/Same section/g)).toHaveLength(1);
    expect(html.indexOf(action)).toBeLessThan(html.indexOf('同一截面'));
    expect(html.indexOf(action)).toBeLessThan(html.indexOf('beam-print-station-side'));
    expect(html).toContain('break-inside-avoid');
  });
  it('missing side prints explicit unavailable notice without selected actions', () => {
    const result = analyzeBeam(useBeamStore.getState().inputs);
    useBeamStore.getState().setSelectedSection(adjacentBeamSection(result, selectBeamSection(result, 3)!, -1)!);
    useBeamStore.getState().setActiveLoadCaseId('QA-HALF');
    const next = analyzeBeam(useBeamStore.getState().inputs);
    const missing = { ...next, stations: next.stations.filter(s => !(s.x === 3 && s.side === 'left')) };
    rebindBeamDisplaySection(missing);
    const html = renderToStaticMarkup(<BeamSectionPrint result={missing} />);
    expect(html).toContain('Side not provided');
    expect(html).not.toContain('Same section');
    expect(html).not.toContain('M='); expect(html).not.toContain('V='); expect(html).not.toContain('N=');
  });
});
