import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BeamUlsFactors, BeamUlsValueDerivation } from '../BeamUlsFactors';
import { analyzeBeam, HK_BEAM_PRESETS } from '../../engine/beamSolver';
import type { BeamInputs, BeamLoadCase } from '../../types/structural';

const gravity: BeamLoadCase = {
  id: 'LC1', name: '重力 Gravity', enabled: true, gammaG: 1.4, gammaGMin: 1,
  gammaQ: 1.6, patternMode: 'all-spans', extraUdl_kNm: 0, extraPoint_kN: 0, axialScale: 1.4,
};
const inputs = (patch: Partial<BeamInputs> = {}): BeamInputs => ({
  ...HK_BEAM_PRESETS.residential.inputs, supportType: 'simply-supported', spanM: 9,
  leftSupport: 'pinned', rightSupport: 'roller', sectionType: 't-beam', flangeWidthMode: 'manual',
  widthMm: 300, depthMm: 750, flangeThicknessMm: 160, flangeWidthMm: 3300,
  selfWeightFlangeWidthMm: 3300, includeSelfWeight: true, gkExtra: 5, qk: 3,
  tdlGkPeak: 0, tdlQkPeak: 0, pointLoadGk: 0, pointLoadQk: 0, redistributionPct: 0,
  loadCases: [{ ...gravity }], activeLoadCaseId: 'envelope', ...patch,
});

// Read rendered numeric workings, not a title/data-value, a hidden TeX
// annotation, or an implementation-specific explanatory sentence snapshot.
function text(html: string): string {
  return html.replace(/<(script|style|annotation)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]*>/g, '').replace(/&(?:nbsp|#160);/g, ' ')
    .replace(/&(?:minus|#8722);/g, '-').replace(/&(?:times|#215);/g, '×')
    .replace(/&(?:gamma|#947);/g, 'γ').replace(/\u2212/g, '-');
}
function workings(input: BeamInputs) {
  const result = analyzeBeam(input);
  const html = renderToStaticMarkup(<BeamUlsValueDerivation result={result} />);
  expect(html).toContain('data-testid="beam-uls-derivation"');
  // Subscripts and typographic spacing are free to change. Mathematical
  // symbols, operands, signs, and evaluated results are the tested contract.
  const visible = text(html).replace(/[\s\u200b-\u200d]/g, '').replace(/_/g, '');
  const numbers = [...text(html).matchAll(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g)].map(m => Number(m[0]));
  return { result, html, visible, numbers };
}
function hasNumber(actual: number[], expected: number) {
  expect(actual.some(n => Math.abs(n - expected) <= 0.00005), `visible derivation must include ${expected}`).toBe(true);
}
function orderedNumericParts(actual: number[], expected: number[]) {
  let cursor = 0;
  for (const value of expected) {
    const offset = actual.slice(cursor).findIndex(n => Math.abs(n - value) <= 0.00005);
    expect(offset, `ordered numeric operand/result ${value}`).toBeGreaterThanOrEqual(0);
    cursor += offset + 1;
  }
}
function numericParts(expression: string): number[] {
  return [...expression.matchAll(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g)].map(m => Number(m[0]));
}
function expectEquation(expressions: string[], expected: number[], label: string) {
  expect(expressions.some(expression => {
    const actual = numericParts(expression);
    return actual.length === expected.length && actual.every((n, i) => Math.abs(n - expected[i]) <= 0.00005);
  }), `${label}: distinct operands and result ${expected.join(', ')}`).toBe(true);
}
function expectGravityWorkings(input: BeamInputs) {
  const w = workings(input);
  const gk = (input.includeSelfWeight ? w.result.selfWeight_kNm : 0) + input.gkExtra;
  const cases = w.result.activeLoadCaseId === 'envelope' ? w.result.loadCaseResults
    : w.result.loadCaseResults.filter(c => c.id === w.result.activeLoadCaseId);
  // Source characteristic values must be visible even when their factors
  // vanish: zero applied load is not evidence of a zero characteristic input.
  for (const value of [gk, input.qk]) hasNumber(w.numbers, value);
  expect(w.visible).toMatch(/[gG]k/);
  expect(w.visible).toMatch(/[qQ]k/);
  expect(w.visible).toMatch(/(?:γ|gamma)[gG]/);
  expect(w.visible).toMatch(/(?:γ|gamma)[qQ]/);
  expect(w.visible).toMatch(/wd/);
  expect(w.visible).toContain('=');
  expect(w.visible).toMatch(/[+]/);
  expect(w.visible).toMatch(/[×·*]|\\times|\\cdot/);
  // Match mathematical assignments only. Labels, paragraph structure, symbol
  // case, parentheses, and explanatory language are not prose snapshots.
  const equations = (symbol: string) => [...w.visible.matchAll(new RegExp(`${symbol}=([\\s\\S]*?)kN/m`, 'g'))].map(m => m[1]);
  const gravityEquations = equations('wd');
  expect(gravityEquations).toHaveLength(cases.reduce((n, c) => n + c.ulsTrace!.spans.length, 0));
  expectEquation(equations('[gG]k'), [(input.includeSelfWeight ? w.result.selfWeight_kNm : 0), input.gkExtra, gk], 'characteristic permanent source sum');
  expectEquation(equations('[qQ]k'), [input.qk], 'characteristic imposed source');
  const factors = (kind: string) => [...w.visible.matchAll(new RegExp(`(?:γ|gamma)${kind}(?:,min)?=([-+]?\\d+(?:\\.\\d+)?)`, 'g'))].map(m => Number(m[1]));
  for (const c of cases) for (const s of c.ulsTrace!.spans) {
    const wd = s.gammaG * gk + s.gammaQ * input.qk;
    for (const value of [s.gammaG, s.gammaQ, wd]) hasNumber(w.numbers, value);
    hasNumber(factors('[gG]'), s.gammaG);
    hasNumber(factors('[qQ]'), s.gammaQ);
    expectEquation(gravityEquations, [s.gammaG, gk, s.gammaQ, input.qk, wd], 'two-term gravity substitution');
    // Check distinct source/factor/result operands in the displayed substitution,
    // independently of the engine's formatted workingGroups or their prose.
    orderedNumericParts(w.numbers, [s.gammaG, gk, s.gammaQ, input.qk, wd]);
    expect(s.totalUdl_kNm).toBeCloseTo(wd + s.extraFactoredUdl_kNm, 8);
    if (s.extraFactoredUdl_kNm !== 0) {
      hasNumber(w.numbers, s.extraFactoredUdl_kNm);
      hasNumber(w.numbers, s.totalUdl_kNm);
      expectEquation(equations('wextra,d'), [s.extraFactoredUdl_kNm], 'already-factored signed extra source');
      expectEquation(equations('wapplied'), [wd, s.extraFactoredUdl_kNm, s.totalUdl_kNm], 'solver total is additive');
    }
  }
  return w;
}

describe('BeamUlsValueDerivation independent numeric workings', () => {
  it('separately derives characteristic gk, factors, and two-term wd for the exact 9 m example', () => {
    const input = inputs(), w = expectGravityWorkings(input);
    // Independently verified with Decimal: (0.3*0.75 + 3.0*0.16)*24.5.
    expect(w.result.selfWeight_kNm).toBeCloseTo(17.2725, 8);
    orderedNumericParts(w.numbers, [17.2725, 5, 22.2725]);
    orderedNumericParts(w.numbers, [1.4, 22.2725, 1.6, 3, 35.9815]);
    const summary = renderToStaticMarkup(<BeamUlsFactors result={w.result} />);
    expect(summary).not.toContain('data-testid="beam-uls-derivation"');
    expect(w.html).not.toContain('data-testid="beam-uls-factors"');
  });

  it.each([true, false])('retains nonzero characteristic source values under zero factors (self-weight %s)', includeSelfWeight => {
    const input = inputs({ includeSelfWeight, gkExtra: 7.125, qk: 4.375,
      loadCases: [{ ...gravity, gammaG: 0, gammaGMin: 0, gammaQ: 0, extraUdl_kNm: -2.75 }] });
    const w = expectGravityWorkings(input);
    const gk = (includeSelfWeight ? w.result.selfWeight_kNm : 0) + 7.125;
    orderedNumericParts(w.numbers, [0, gk, 0, 4.375, 0]);
    expect(w.result.loadCaseResults[0].ulsTrace!.spans[0].totalUdl_kNm).toBe(-2.75);
  });

  it.each([7.25, -40])('shows the signed extra %s and total separately from the gravity result', extraUdl_kNm => {
    const input = inputs({ loadCases: [{ ...gravity, gammaG: 1.2, gammaQ: 1.2, extraUdl_kNm }] });
    const w = expectGravityWorkings(input), gk = w.result.selfWeight_kNm + 5;
    const wd = 1.2 * gk + 1.2 * 3;
    hasNumber(w.numbers, wd);
    hasNumber(w.numbers, wd + extraUdl_kNm);
    expect(wd).not.toBe(w.result.loadCaseResults[0].ulsTrace!.spans[0].totalUdl_kNm);
    if (extraUdl_kNm < 0) expect(w.result.loadCaseResults[0].ulsTrace!.spans[0].totalUdl_kNm).toBeLessThan(0);
  });

  it('derives current values after self-weight exclusion and source/factor edits', () => {
    expectGravityWorkings(inputs({ includeSelfWeight: false, gkExtra: 7.125, qk: 4.375,
      loadCases: [{ ...gravity, gammaG: 1.25, gammaQ: 1.35 }] }));
    const edited = expectGravityWorkings(inputs({ depthMm: 820, selfWeightFlangeWidthMm: 2100 }));
    expect(edited.result.selfWeight_kNm).not.toBeCloseTo(17.2725, 4);
  });

  it('uses actual patterned factors and characteristic sources across unequal spans', () => {
    const input = inputs({ supportType: 'continuous', spanCount: 3, spanMode: 'unequal', spanLengthsM: [4, 5, 6],
      loadCases: [{ ...gravity, gammaG: 1.25, gammaGMin: 0.85, gammaQ: 1.35, patternMode: 'even-spans' }] });
    const w = expectGravityWorkings(input);
    expect(w.result.loadCaseResults[0].ulsTrace!.spans.map(s => [s.gammaG, s.gammaQ])).toEqual([[0.85, 0], [1.25, 1.35], [0.85, 0]]);
  });

  it('includes enabled cases in envelope mode and uses selected-case factors without confusing the design envelope', () => {
    const loadCases: BeamLoadCase[] = [{ ...gravity, id: 'HEAVY', extraUdl_kNm: 50 },
      { ...gravity, id: 'SELECTED', gammaG: 1.25, gammaQ: 1.35 },
      { ...gravity, id: 'DISABLED', enabled: false, extraUdl_kNm: 987.6543 }];
    const all = expectGravityWorkings(inputs({ loadCases }));
    expect(all.numbers).not.toContain(987.6543);
    const selected = expectGravityWorkings(inputs({ loadCases, activeLoadCaseId: 'SELECTED' }));
    expect(selected.result.maxSagging_kNm).toBe(selected.result.loadCaseResults[0].maxSagging_kNm);
    // The selected operands/results must occur together in order even though
    // the solver's section design still uses the heavier enabled case.
    orderedNumericParts(selected.numbers, [1.25, 22.2725, 1.35, 3, 1.25 * 22.2725 + 1.35 * 3]);
  });
});
