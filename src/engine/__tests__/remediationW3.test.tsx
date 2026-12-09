import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeBeam } from '../beamSolver';
import { analyzeSlab, calculateSlabLoadWorkings } from '../slabSolver';
import { evaluateTransferBeam } from '../transferBeamDesign';
import { evaluateTransferSlab } from '../transferSlabDesign';
import { DEFAULT_PROJECT_BENCHMARK, evaluateProjectModel } from '../projectTransferSolver';
import { useBeamStore } from '../../store/useBeamStore';
import { useSlabStore } from '../../store/useSlabStore';
import { importElementJsonPayload } from '../../utils/elementTransfer';
import { BeamWorkspace } from '../../components/BeamWorkspace';
import { SlabWorkspace } from '../../components/SlabWorkspace';
// SSR bound Zustand hooks close over their original API; expose the current test snapshot.
vi.mock('../../store/useBeamStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useBeamStore')>();
  return { ...actual, useBeamStore: Object.assign((selector: any) => selector(actual.useBeamStore.getState()), actual.useBeamStore) };
});
vi.mock('../../store/useSlabStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useSlabStore')>();
  return { ...actual, useSlabStore: Object.assign((selector: any) => selector(actual.useSlabStore.getState()), actual.useSlabStore) };
});
const fixture = (name: string) => JSON.parse(readFileSync(`docs/audits/remediation-w3/fixtures/${name}.hkstruct.json`, 'utf8'));
// Frozen before implementation. Only finite numbers > 0 are valid, no coercion/defaults.
const invalid = [['missing', undefined], ['null', null], ['text', 'bad'], ['numeric-text', '600'], ['zero', 0], ['negative', -1], ['NaN', NaN], ['infinity', Infinity]] as const;
for (const el of ['beam', 'slab'] as const) {
  const key = el === 'beam' ? 'depthMm' : 'thicknessMm';
  const base = fixture(el === 'beam' ? 'TB-ENV-AB' : 'TP-M800').inputs;
  const solve = el === 'beam' ? analyzeBeam : analyzeSlab;
  const store = () => el === 'beam' ? useBeamStore.getState() : useSlabStore.getState();
  for (const transfer of [false, true]) {
    const valid = { ...base, ...(el === 'beam' ? { isTransferBeam: transfer } : { slabType: transfer ? 'transfer-slab' : 'one-way' }) };
    for (const [label, value] of invalid) {
      it(`${el}/${transfer ? 'transfer' : 'ordinary'}/direct/${label}: valid → invalid → restored`, () => {
        const before = solve(valid);
        const bad = { ...valid, [key]: value }; if (label === 'missing') delete bad[key];
        expect(() => solve(bad)).toThrow(/BLOCKED/);
        if (el === 'beam' && transfer) expect(() => evaluateTransferBeam({ inputs: bad } as never)).toThrow(/BLOCKED/);
        if (el === 'slab') {
          expect(() => calculateSlabLoadWorkings(bad)).toThrow(/BLOCKED/);
          if (transfer) expect(() => evaluateTransferSlab(bad)).toThrow(/BLOCKED/);
        }
        expect(solve(valid)).toEqual(before);
      });
      if (label === 'NaN' || label === 'infinity') continue; // JSON cannot encode these numbers.
      for (const wrapped of [false, true]) {
        it(`${el}/${transfer ? 'transfer' : 'ordinary'}/${wrapped ? 'wrapped' : 'raw'} import/${label}`, async () => {
          const bad = { ...valid, [key]: value }; if (label === 'missing') delete bad[key];
          const payload = JSON.parse(JSON.stringify(wrapped ? { element: el, inputs: bad } : bad));
          expect(await importElementJsonPayload(wrapped ? { element: el, inputs: valid } : valid, () => {})).toBe(true);
          const before = solve(store().inputs as never);
          expect(await importElementJsonPayload(payload, () => {})).toBe(true);
          expect(() => solve(store().inputs as never)).toThrow(/BLOCKED/);
          expect(await importElementJsonPayload(wrapped ? { element: el, inputs: valid } : valid, () => {})).toBe(true);
          expect(solve(store().inputs as never)).toEqual(before);
        });
      }
    }
  }
  it(`D5-INVALID-${el}-screen and print: blocked subtree excludes old outputs and design title`, () => {
    store().setInputs(fixture(`invalid-${el}`).inputs);
    const html = renderToStaticMarkup(el === 'beam' ? <BeamWorkspace lang="zh-HK" version="test" sha="test" /> : <SlabWorkspace lang="zh-HK" version="test" sha="test" />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('BLOCKED');
    expect(html).toContain(`data-testid="${el}-blocked-inputs"`);
    expect(html).toContain(`data-testid="${el}-blocked-print-title"`);
    expect(html).not.toMatch(/<canvas|cursor-crosshair|Design Calculation Sheet|Status: (PASS|FAIL|WARN|NOT ASSESSED)|transfer-(beam|slab)-verdict-badge/);
    expect(html).toContain(`data-testid="${el}-geometry-repair"`);
  });
}
for (const [label, value] of invalid) it(`Project invalid beam height/${label} blocks actions before transfer`, () => {
  const model = structuredClone(DEFAULT_PROJECT_BENCHMARK);
  model.beams[0].depthMm = value as number;
  if (label === 'missing') delete (model.beams[0] as any).depthMm;
  const result = evaluateProjectModel(model);
  expect(result.valid).toBe(false);
  expect(result.printBlocked).toBe(true);
  expect(result.errors.map(e => e.messageEn).join(' ')).toContain('BLOCKED');
  expect(result.transferRecords).toEqual([]);
  expect(result.beamSummaries).toEqual({});
  expect(result.columnSummaries).toEqual({});
  expect(result.equilibriumByCase).toEqual([]);
});
