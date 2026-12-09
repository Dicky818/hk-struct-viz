import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeBeam } from '../beamSolver';
import { analyzeSlab } from '../slabSolver';
import { evaluateProjectModel, DEFAULT_PROJECT_BENCHMARK } from '../projectTransferSolver';
const fixture = (name: string) => JSON.parse(readFileSync(`docs/audits/remediation-w3/fixtures/${name}.hkstruct.json`, 'utf8')).inputs;
const invalid = [['missing', undefined], ['null', null], ['text', 'bad'], ['numeric-text', '600'], ['zero', 0], ['negative', -1]] as const;
const persisted = new Map<string, string>();
function fakeWindow(hash = '') {
  vi.stubGlobal('window', { location: { hash, search: '', origin: 'https://example.test', pathname: '/hk-struct-viz/' }, localStorage: {
    getItem: (key: string) => persisted.get(key) ?? null, setItem: (key: string, value: string) => persisted.set(key, value),
  }});
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); persisted.clear(); vi.resetModules(); });
async function current(el: 'beam' | 'slab') {
  if (el === 'beam') return (await import('../../store/useBeamStore')).useBeamStore;
  return (await import('../../store/useSlabStore')).useSlabStore;
}
for (const el of ['beam', 'slab'] as const) {
  const key = el === 'beam' ? 'depthMm' : 'thicknessMm';
  const storage = el === 'beam' ? 'hkstructviz_beam_inputs_v050' : 'hkstructviz_slab_state_v040';
  const solve = el === 'beam' ? analyzeBeam : analyzeSlab;
  for (const transfer of [false, true]) {
    const valid = { ...fixture(el === 'beam' ? 'TB-ENV-AB' : 'TP-M800'), ...(el === 'beam' ? { isTransferBeam: transfer } : { slabType: transfer ? 'transfer-slab' : 'one-way' }) };
    for (const [label, value] of invalid) {
      for (const entry of ['raw-share', 'wrapped-share', 'saved-reopen']) {
        it(`${el}/${transfer ? 'transfer' : 'ordinary'}/${entry}/${label}: fresh module + restore`, async () => {
          const bad = { ...valid, [key]: value }; if (label === 'missing') delete bad[key];
          if (entry === 'saved-reopen') {
            persisted.set(storage, JSON.stringify(bad)); fakeWindow();
          } else fakeWindow('#state=' + btoa(encodeURIComponent(JSON.stringify(entry === 'raw-share' ? bad : { element: el, inputs: bad }))));
          vi.resetModules();
          const api = await current(el);
          expect(() => solve(api.getState().inputs as never)).toThrow(/BLOCKED/);
          if (el === 'slab' || entry === 'wrapped-share') {
            const ui = await import('../../store/useBeamStore');
            if (entry !== 'saved-reopen') expect(ui.useBeamStore.getState().activeElement).toBe(el);
          }
          const state = api.getState(); state.setInputs(valid);
          expect(() => solve(api.getState().inputs as never)).not.toThrow();
          // Exported invalid input and reopen do not revive a preset dimension.
          state.setInputs(bad); state.flushInputsPersistence();
          expect(JSON.parse(persisted.get(storage)!)[key]).toEqual(label === 'missing' ? null : value);
          vi.resetModules(); fakeWindow();
          const reopened = await current(el);
          expect(() => solve(reopened.getState().inputs as never)).toThrow(/BLOCKED/);
        });
      }
    }
    it(`${el}/${transfer ? 'transfer' : 'ordinary'} direct edit clears cursor and restores equal numeric result`, async () => {
      fakeWindow();
      const api = await current(el); const state = api.getState(); state.setInputs(valid);
      const before = solve(api.getState().inputs as never);
      if (el === 'beam') {
        const beam = (await import('../../store/useBeamStore')).useBeamStore;
        beam.getState().setHoverX(1.5); beam.getState().setSelectedStepId('beam.flexure');
        beam.getState().updateInput('depthMm', 0);
        expect(beam.getState().hoverX).toBeNull(); expect(beam.getState().selectedStepId).toBeNull();
        expect(() => solve(beam.getState().inputs as never)).toThrow(/BLOCKED/);
        beam.getState().updateInput('depthMm', valid.depthMm);
      } else {
        const slab = (await import('../../store/useSlabStore')).useSlabStore;
        slab.getState().setHoverPosX(1.5); slab.getState().setSelectedStepId('slab.load');
        slab.getState().setInput('thicknessMm', 0);
        expect(slab.getState().hoverPosX).toBeNull(); expect(slab.getState().selectedStepId).toBeNull();
        expect(() => solve(slab.getState().inputs as never)).toThrow(/BLOCKED/);
        slab.getState().setInput('thicknessMm', valid.thicknessMm);
      }
      expect(solve(api.getState().inputs as never)).toEqual(before);
    });
  }
  it(`${el} valid but grossly insufficient capacity remains true FAIL`, () => {
    const inputs = fixture(el === 'beam' ? 'TB-ENV-AB' : 'TP-M800');
    if (el === 'beam') { inputs.isTransferBeam = false; inputs.gkExtra = 10000; inputs.pointLoadGk = 10000; }
    else { inputs.slabType = 'one-way'; inputs.qkImposedKPa = 10000; }
    expect(solve(inputs).overallStatus).toBe('FAIL');
  });
}
it('Project valid → invalid → restored clears all transfer actions, restored equals original', () => {
  const model = structuredClone(DEFAULT_PROJECT_BENCHMARK); const before = evaluateProjectModel(model);
  const height = model.beams[0].depthMm; model.beams[0].depthMm = 0;
  expect(evaluateProjectModel(model).transferRecords).toEqual([]);
  model.beams[0].depthMm = height; expect(evaluateProjectModel(model)).toEqual(before);
});
it('Project invalid SSR unmounts combined report, SVG and action values', async () => {
  fakeWindow(); vi.resetModules();
  const actual = await import('../../store/useProjectStore');
  actual.useProjectStore.getState().updateBeam('B1', { depthMm: 0 });
  const model = actual.useProjectStore.getState().model;
  // SSR's initial module snapshot is fed through saved model, as on a fresh page.
  persisted.set('hkstructviz_project_model_v010', JSON.stringify(model));
  vi.resetModules();
  const module = await import('../../components/ProjectWorkspace');
  const html = renderToStaticMarkup(<module.ProjectWorkspace version="test" sha="test" />);
  expect(html).toContain('role="alert"');
  expect(html).toContain('data-testid="project-geometry-blocked"');
  expect(html).not.toMatch(/<svg|open-combined-report-btn|Status: PASS/);
});
