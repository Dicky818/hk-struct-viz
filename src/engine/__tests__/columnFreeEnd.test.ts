import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeColumn, HK_COLUMN_PRESETS, lookupEffectiveLengthBeta, validateColumnEndConditions } from '../columnSolver';
import { ColumnParamSidebar } from '../../components/ColumnParamSidebar';
import { useColumnStore } from '../../store/useColumnStore';
import type { ColumnBracing, ColumnEndCondition, ColumnInputs } from '../../types/structural';

const base = (): ColumnInputs => ({
  ...HK_COLUMN_PRESETS.residential_rect.inputs,
  loadCases: HK_COLUMN_PRESETS.residential_rect.inputs.loadCases.map((c) => ({ ...c })),
});
const free = (plane: 'X' | 'Y' | 'both' = 'both'): ColumnInputs => ({
  ...base(), bracing: 'unbraced', clearHeightM: 3,
  endCondTopX: plane === 'Y' ? 1 : 4, endCondBotX: 1,
  endCondTopY: plane === 'X' ? 1 : 4, endCondBotY: 1,
});

describe('Official CoP printed p.77 Tables 6.11/6.12 — exhaustive factor and applicability matrix', () => {
  // Independently transcribed from /tmp/CoP_SUC2013e.pdf physical PDF page 91.
  const braced = [[0.75, 0.80, 0.90], [0.80, 0.85, 0.95], [0.90, 0.95, 1.00]];
  const unbraced = [[1.2, 1.3, 1.6], [1.3, 1.5, 1.8], [1.6, 1.8, null], [2.2, null, null]];
  for (const bracing of ['braced', 'unbraced'] as const) {
    for (let top = 1; top <= 4; top++) {
      for (let bottom = 1; bottom <= 4; bottom++) {
        const expected = bottom === 4 || (bracing === 'braced' && top === 4)
          ? null : (bracing === 'braced' ? braced : unbraced)[top - 1][bottom - 1];
        it(`${bracing} top ${top} / bottom ${bottom}: ${expected === null ? 'blocked (no table factor)' : expected}`, () => {
          const lookup = () => lookupEffectiveLengthBeta(bracing, top as ColumnEndCondition, bottom as ColumnEndCondition);
          if (expected === null) expect(lookup).toThrow(/Cl\. 6\.2\.1\.1\(e\)/);
          else expect(lookup()).toBe(expected);
        });
      }
    }
  }
  it.each([0, 5, -1, 1.5, NaN, Infinity, undefined, null, '4'])('rejects malformed runtime end value %s without clamp/coercion', (value) => {
    expect(() => lookupEffectiveLengthBeta('unbraced', value as ColumnEndCondition, 1)).toThrow();
    expect(() => lookupEffectiveLengthBeta('unbraced', 1, value as ColumnEndCondition)).toThrow();
  });
  it('rejects unknown runtime bracing rather than treating it as unbraced', () => {
    expect(() => lookupEffectiveLengthBeta('unknown' as ColumnBracing, 4, 1)).toThrow(/invalid bracing/);
  });
});

describe('Condition 4 Free End — engine guards and Cl.6.2.1.1(g) Eq.6.47', () => {
  it.each([0, -3, NaN, Infinity, undefined, null, '3'])('blocks invalid runtime clear height %s before effective-length/capacity computation', (clearHeightM) => {
    const inputs = { ...free(), clearHeightM } as ColumnInputs;
    expect(() => analyzeColumn(inputs)).toThrow(/finite positive/);
    useColumnStore.getState().setInputs(inputs);
    expect(useColumnStore.getState().supportError).toContain('finite positive');
  });
  it.each(['X', 'Y', 'both'] as const)('uses beta 2.2 only in free %s plane(s), independently', (plane) => {
    const result = analyzeColumn(free(plane));
    const ac = result.activeCaseResult;
    expect(ac.betaEffX).toBe(plane === 'Y' ? 1.2 : 2.2);
    expect(ac.betaEffY).toBe(plane === 'X' ? 1.2 : 2.2);
    expect(ac.lexM).toBeCloseTo(plane === 'Y' ? 3.6 : 6.6, 10);
    expect(ac.leyM).toBeCloseTo(plane === 'X' ? 3.6 : 6.6, 10);
    expect(ac.slenderLimit).toBe(10);
    expect(ac.isSlender).toBe(true);
    expect(ac.slendernessOverMax).toBe(false);
    const step = result.steps.find((s) => s.stepId === 'col.slenderness')!;
    expect(step.sourcePages).toEqual([77, 78]);
    expect(step.copSource.applicabilityGuard).toContain('beta=2.2');
  });
  it('works for circular section: beta is still code 2.2, not theoretical 2.0', () => {
    const result = analyzeColumn({ ...free(), shape: 'circular', diameterMm: 600 });
    expect(result.activeCaseResult.lexM).toBeCloseTo(6.6, 10);
    expect(result.activeCaseResult.slenderRatioX).toBeCloseTo(11, 10);
    expect(result.activeCaseResult.slenderRatioY).toBeCloseTo(11, 10);
  });
  it.each(['X', 'Y', 'both'] as const)('applies cantilever clear-height limit if %s plane has a free end', (plane) => {
    // Python reference: min(100*300^2/900, 60*300) = 10000 mm.
    const inputs = { ...free(plane), widthMm: 300, depthMm: 900, clearHeightM: 10 };
    expect(analyzeColumn(inputs).activeCaseResult.slendernessOverMax).toBe(false);
    const over = analyzeColumn({ ...inputs, clearHeightM: 10.001 });
    expect(over.activeCaseResult.slendernessOverMax).toBe(true);
    expect(over.activeCaseResult.status).toBe('FAIL');
    expect(over.overallStatus).toBe('FAIL');
    expect(over.warningsEn.join(' ')).toContain('10000 mm');
    expect(over.steps.find((s) => s.stepId === 'col.slenderness')!.status).toBe('FAIL');
  });
  it('does not apply Eq.6.47 cantilever limit to an unbraced column with no free end', () => {
    const inputs = { ...free(), endCondTopX: 1 as const, endCondTopY: 1 as const, widthMm: 300, depthMm: 900, clearHeightM: 12 };
    // General limit 60*300 = 18000 mm, not cantilever 10000 mm.
    expect(analyzeColumn(inputs).activeCaseResult.slendernessOverMax).toBe(false);
  });
  it.each([
    { ...free(), bracing: 'braced' },
    { ...free(), endCondBotX: 2 },
    { ...free(), endCondBotY: 3 },
    { ...free(), endCondTopX: 3, endCondBotX: 3 },
    { ...free(), endCondBotX: 4 },
    { ...free(), endCondTopY: '4' },
  ])('blocks unsupported imported restraints before producing any capacity result', (raw) => {
    const inputs = raw as ColumnInputs;
    expect(() => validateColumnEndConditions(inputs)).toThrow(/plane/);
    expect(() => analyzeColumn(inputs)).toThrow(/plane/);
  });
});

describe('Column state safety — no silent conversion of free to nominal restraint', () => {
  beforeEach(() => { useColumnStore.getState().applyPreset('residential_rect'); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each(['braced', 'unbraced'] as const)('renders bilingual free-end choices and accessible plane labels for %s', (bracing) => {
    const inputs = bracing === 'braced' ? base() : free();
    const html = renderToStaticMarkup(createElement(ColumnParamSidebar, {
      lang: 'zh-HK', inputs, result: analyzeColumn(inputs), activePreset: null,
      onChange: vi.fn(), onApplyPreset: vi.fn(), onSelectLoadCase: vi.fn(),
      onUpdateLoadCase: vi.fn(), onAddLoadCase: vi.fn(), onRemoveLoadCase: vi.fn(),
    }));
    expect(html.match(/4 · 自由端 \/ Free end/g)).toHaveLength(2);
    expect(html).toContain('aria-label="X-plane top end condition / X 平面柱頂支承條件"');
    expect(html).toContain('aria-label="Y-plane top end condition / Y 平面柱頂支承條件"');
    const xTop = html.match(/<select[^>]*aria-label="X-plane top[^>]*>(.*?)<\/select>/)![1];
    const option4 = xTop.match(/<option[^>]*value="4"[^>]*>/)![0];
    expect(option4.includes('disabled')).toBe(bracing === 'braced');
    if (bracing === 'unbraced') {
      const bottom = html.match(/<select[^>]*aria-label="X-plane bottom[^>]*>(.*?)<\/select>/)![1];
      expect(bottom.match(/<option[^>]*value="2"[^>]*>/)![0]).toContain('disabled');
      expect(bottom.match(/<option[^>]*value="3"[^>]*>/)![0]).toContain('disabled');
      expect(bottom).not.toContain('value="4"');
    }
  });
  it('preserves a valid free-top import in both planes', () => {
    useColumnStore.getState().setInputs(free());
    expect(useColumnStore.getState().inputs.endCondTopX).toBe(4);
    expect(useColumnStore.getState().inputs.endCondTopY).toBe(4);
    expect(useColumnStore.getState().supportError).toBeNull();
  });
  it('rejects braced switch atomically without clamping free top to 3', () => {
    useColumnStore.getState().setInputs(free());
    useColumnStore.getState().updateInput('bracing', 'braced');
    const state = useColumnStore.getState();
    expect(state.inputs.bracing).toBe('unbraced');
    expect(state.inputs.endCondTopX).toBe(4);
    expect(state.inputs.endCondTopY).toBe(4);
    expect(state.supportError).toContain('no braced');
  });
  it('rejects incompatible bottom updates and reports blocked results', () => {
    useColumnStore.getState().setInputs(free('X'));
    useColumnStore.getState().updateInput('endCondBotX', 2);
    expect(useColumnStore.getState().inputs.endCondBotX).toBe(1);
    expect(useColumnStore.getState().supportError).toContain('4/2');
  });
  it('rejects unsupported JSON import, retains prior inputs and clears block only after a valid update/preset', () => {
    const prior = useColumnStore.getState().inputs;
    useColumnStore.getState().setInputs({ ...free(), endCondBotY: 3 });
    expect(useColumnStore.getState().inputs).toBe(prior);
    expect(useColumnStore.getState().supportError).toContain('Y-plane');
    useColumnStore.getState().applyPreset('residential_rect');
    expect(useColumnStore.getState().supportError).toBeNull();
  });
  it.each(['hash', 'localStorage'] as const)('hydrates a valid free end from %s unchanged', async (source) => {
    vi.resetModules();
    const inputs = free();
    vi.stubGlobal('window', {
      location: { hash: source === 'hash' ? `#state=${btoa(encodeURIComponent(JSON.stringify({ element: 'column', inputs })))}` : '' },
      localStorage: { getItem: () => source === 'localStorage' ? JSON.stringify(inputs) : null, setItem: vi.fn() },
    });
    const { useColumnStore: hydrated } = await import('../../store/useColumnStore');
    expect(hydrated.getState().inputs.endCondTopX).toBe(4);
    expect(hydrated.getState().supportError).toBeNull();
  });
  it.each(['hash', 'localStorage'] as const)('blocks unsupported stored %s free-end combinations with visible diagnostic, not a fabricated PASS', async (source) => {
    vi.resetModules();
    const inputs = { ...free(), endCondBotX: 2 };
    vi.stubGlobal('window', {
      location: { hash: source === 'hash' ? `#state=${btoa(encodeURIComponent(JSON.stringify({ element: 'column', inputs })))}` : '' },
      localStorage: { getItem: () => source === 'localStorage' ? JSON.stringify(inputs) : null, setItem: vi.fn() },
    });
    const { useColumnStore: hydrated } = await import('../../store/useColumnStore');
    expect(hydrated.getState().supportError).toContain('4/2');
    expect(hydrated.getState().inputs).toEqual(HK_COLUMN_PRESETS.residential_rect.inputs);
  });
});
