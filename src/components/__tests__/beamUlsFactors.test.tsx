import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BeamUlsFactors, BeamUlsValueDerivation } from '../BeamUlsFactors';
import { analyzeBeam, HK_BEAM_PRESETS } from '../../engine/beamSolver';
import type { BeamAnalysisResult, BeamInputs, BeamLoadCase } from '../../types/structural';

// HK BD Concrete CoP 2013 (2020 Ed.), Cl. 2.3.2.1 / Table 2.1;
// characteristic concrete density: Dead & Imposed Loads CoP 2011, Appendix A.
// Expected values come from characteristic inputs, never dividing by gammaG or
// confusing the two-term gravity wd with the solver's total applied UDL.
const gravity: BeamLoadCase = {
  id: 'LC1', name: 'LC1 重力 Gravity ULS', enabled: true,
  gammaG: 1.4, gammaGMin: 1, gammaQ: 1.6, patternMode: 'all-spans',
  extraUdl_kNm: 0, extraPoint_kN: 0, axialScale: 1.4,
};
function inputs(patch: Partial<BeamInputs> = {}): BeamInputs {
  return {
    ...HK_BEAM_PRESETS.residential.inputs,
    supportType: 'simply-supported', spanM: 9,
    leftSupport: 'pinned', rightSupport: 'roller',
    sectionType: 't-beam', flangeWidthMode: 'manual',
    widthMm: 300, depthMm: 750, flangeThicknessMm: 160,
    flangeWidthMm: 3300, selfWeightFlangeWidthMm: 3300,
    includeSelfWeight: true, gkExtra: 5, qk: 3,
    tdlGkPeak: 0, tdlQkPeak: 0, pointLoadGk: 0, pointLoadQk: 0,
    redistributionPct: 0, loadCases: [{ ...gravity }],
    activeLoadCaseId: 'envelope', ...patch,
  };
}
const render = (result: BeamAnalysisResult) => renderToStaticMarkup(<BeamUlsFactors result={result} />);
type Symbol = 'gk' | 'Qk' | 'gammaG' | 'gammaQ' | 'wd' | 'extra' | 'applied';
type SummaryRow = { caseId: string; span: number; html: string };
function attr(html: string, name: string): string | undefined {
  return html.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}
function visibleText(html: string): string {
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]*>/g, '').replace(/&(?:nbsp|#160);/g, ' ')
    .replace(/&(?:minus|#8722);/g, '-').replace(/\u2212/g, '-').trim();
}
function rows(html: string): SummaryRow[] {
  expect(html).toContain('data-testid="beam-uls-factors"');
  expect(html).toMatch(/<table\b/);
  return [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)]
    .filter(match => attr(match[1], 'data-case-id') !== undefined)
    .map(match => {
      const spanText = attr(match[1], 'data-span');
      expect(spanText, 'each case row must identify its 1-based span').toMatch(/^[1-5]$/);
      return { caseId: attr(match[1], 'data-case-id')!, span: Number(spanText), html: match[2] };
    });
}
function cells(row: SummaryRow, symbol: Symbol) {
  return [...row.html.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/g)]
    .filter(match => attr(match[1], 'data-symbol') === symbol);
}
function numericCell(row: SummaryRow, symbol: Symbol): number {
  const found = cells(row, symbol);
  expect(found, `${row.caseId}/span ${row.span}: exactly one ${symbol} cell`).toHaveLength(1);
  // Require an actual visible number, not a title/data-value or a calculation
  // whose first token happens to be the expected value.
  const visible = visibleText(found[0][2]);
  expect(visible, `${symbol} must contain only a numeric value`).toMatch(/^[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?$/);
  const value = Number(visible);
  expect(Number.isFinite(value)).toBe(true);
  return value;
}
function rowFor(all: SummaryRow[], caseId: string, span: number): SummaryRow {
  const matches = all.filter(row => row.caseId === caseId && row.span === span);
  expect(matches, `one row for ${caseId}/span ${span}`).toHaveLength(1);
  return matches[0];
}
function expectValues(row: SummaryRow, wd: number, gammaQ: number, gammaG: number, qk: number, gk: number) {
  // Four decimal places (or greater precision) preserve 22.2725 and 35.9815.
  for (const [symbol, value] of Object.entries({ gk, Qk: qk, gammaG, gammaQ, wd })) {
    expect(numericCell(row, symbol as Symbol), `${row.caseId}/span ${row.span}: ${symbol}`).toBeCloseTo(value, 4);
  }
}
function expectActualRows(result: BeamAnalysisResult, input: BeamInputs): SummaryRow[] {
  const actual = rows(render(result));
  const cases = result.activeLoadCaseId === 'envelope'
    ? result.loadCaseResults : result.loadCaseResults.filter(c => c.id === result.activeLoadCaseId);
  const expectedKeys = cases.flatMap(c => c.ulsTrace!.spans.map(s => `${c.id}:${s.spanIndex + 1}`));
  expect(actual.map(row => `${row.caseId}:${row.span}`).sort()).toEqual(expectedKeys.sort());
  const gk = (input.includeSelfWeight ? result.selfWeight_kNm : 0) + input.gkExtra;
  for (const c of cases) for (const s of c.ulsTrace!.spans) {
    const row = rowFor(actual, c.id, s.spanIndex + 1);
    const wd = s.gammaG * gk + s.gammaQ * input.qk;
    expectValues(row, wd, s.gammaQ, s.gammaG, input.qk, gk);
    expect(s.totalUdl_kNm).toBeCloseTo(wd + s.extraFactoredUdl_kNm, 8);
    if (s.extraFactoredUdl_kNm !== 0) {
      expect(numericCell(row, 'extra')).toBeCloseTo(s.extraFactoredUdl_kNm, 4);
      expect(numericCell(row, 'applied')).toBeCloseTo(s.totalUdl_kNm, 4);
    } else {
      // These columns are optional for a pure gravity case; if supplied they
      // must still be valid, including zero cells in mixed-case tables.
      if (cells(row, 'extra').length) expect(numericCell(row, 'extra')).toBe(0);
      if (cells(row, 'applied').length) expect(numericCell(row, 'applied')).toBeCloseTo(wd, 4);
    }
  }
  return actual;
}
const continuous: Partial<BeamInputs> = {
  supportType: 'continuous', spanCount: 3, spanMode: 'unequal', spanLengthsM: [4, 5, 6],
};

describe('BeamUlsFactors characteristic inputs and two-term gravity design summary', () => {
  it('renders the exact bilingual selector title and unrounded 9 m benchmark', () => {
    const input = inputs(), result = analyzeBeam(input);
    expect(result.selfWeight_kNm).toBeCloseTo(17.2725, 8);
    expect(result.loadCaseResults[0].ulsTrace!.spans[0].totalUdl_kNm).toBeCloseTo(35.9815, 8);
    expect(visibleText(render(result))).toContain('顯示選擇與設計包絡 · Display selector vs design envelope');
    expectValues(rowFor(expectActualRows(result, input), 'LC1', 1), 35.9815, 1.6, 1.4, 3, 22.2725);
  });

  it('keeps explanatory prose and calculations out of the summary and in the separate component below it', () => {
    const result = analyzeBeam(inputs({ ...continuous, loadCases: [{ ...gravity, patternMode: 'odd-spans', extraUdl_kNm: -2 }] }));
    const summary = render(result);
    expect(summary).not.toMatch(/<p\b|<math\b|class="[^"]*katex|data-testid="beam-uls-derivation"/);
    expect(visibleText(summary)).not.toMatch(/(?:=|×|\u00d7|retai(?:n|ns)|unfactored|means|contribution|保留|貢獻)/i);
    const combined = renderToStaticMarkup(<><BeamUlsFactors result={result} /><BeamUlsValueDerivation result={result} /></>);
    expect(combined.indexOf('data-testid="beam-uls-factors"')).toBeGreaterThanOrEqual(0);
    expect(combined.indexOf('data-testid="beam-uls-derivation"')).toBeGreaterThan(combined.indexOf('data-testid="beam-uls-factors"'));
    expect(renderToStaticMarkup(<BeamUlsValueDerivation result={result} />)).not.toContain('data-testid="beam-uls-factors"');
  });

  it.each([
    ['all-spans', [true, true, true]], ['odd-spans', [true, false, true]],
    ['even-spans', [false, true, false]], ['adj-pair-12', [true, true, false]],
  ] as const)('shows applied factors for %s, retaining characteristic gk and Qk on unloaded spans', (patternMode, loaded) => {
    const input = inputs({ ...continuous, loadCases: [{ ...gravity, patternMode }] }), result = analyzeBeam(input);
    const actual = expectActualRows(result, input), gk = result.selfWeight_kNm + 5;
    expect(actual).toHaveLength(3);
    loaded.forEach((on, i) => {
      expect(result.loadCaseResults[0].ulsTrace!.spans[i].patternLoaded).toBe(on);
      expectValues(rowFor(actual, 'LC1', i + 1), (on ? 1.4 : 1) * gk + (on ? 1.6 : 0) * 3, on ? 1.6 : 0, on ? 1.4 : 1, 3, gk);
    });
  });

  it('includes all enabled case/span pairs in envelope mode and excludes disabled cases', () => {
    const input = inputs({ ...continuous, loadCases: [gravity,
      { ...gravity, id: 'LC2', name: '奇跨 Odd spans', patternMode: 'odd-spans' },
      { ...gravity, id: 'DISABLED', enabled: false, extraUdl_kNm: 1000 },
    ] }), result = analyzeBeam(input), actual = expectActualRows(result, input);
    expect(actual).toHaveLength(6);
    expect(actual.some(row => row.caseId === 'DISABLED')).toBe(false);
    expect(numericCell(rowFor(actual, 'LC2', 2), 'wd')).not.toBe(numericCell(rowFor(actual, 'LC1', 2), 'wd'));
  });

  it.each([7.25, -40])('keeps extra UDL %s out of wd and adds it exactly once to applied solver total', extraUdl_kNm => {
    const input = inputs({ ...continuous, loadCases: [{ ...gravity, id: 'WIND', name: '風載 Wind combined ULS', gammaG: 1.2,
      gammaGMin: 0.9, gammaQ: 1.2, axialScale: 1.2, patternMode: 'odd-spans', extraUdl_kNm,
    }] }), result = analyzeBeam(input), actual = expectActualRows(result, input);
    for (let i = 0; i < 3; i++) {
      const g = i === 1 ? 0.9 : 1.2, q = i === 1 ? 0 : 1.2, gk = result.selfWeight_kNm + 5;
      const row = rowFor(actual, 'WIND', i + 1), base = g * gk + q * 3;
      expectValues(row, base, q, g, 3, gk);
      expect(numericCell(row, 'applied')).toBeCloseTo(base + extraUdl_kNm, 4);
      expect(numericCell(row, 'applied')).not.toBeCloseTo(base + g * extraUdl_kNm, 4);
      if (extraUdl_kNm < 0) expect(numericCell(row, 'applied')).toBeLessThan(0);
    }
  });

  it('keeps TDL and point loads separate instead of smearing their resultant into wd, gk or Qk', () => {
    const baseInput = inputs({ ...continuous, loadCases: [{ ...gravity, patternMode: 'odd-spans' }] });
    const mixedInput = { ...baseInput, tdlGkPeak: 2, tdlQkPeak: 3, pointLoadGk: 7, pointLoadQk: 9, pointLoadPosM: 6.17,
      loadCases: [{ ...gravity, patternMode: 'odd-spans' as const, extraPoint_kN: 4 }] };
    const mixed = analyzeBeam(mixedInput), actual = expectActualRows(mixed, mixedInput);
    const baseRows = expectActualRows(analyzeBeam(baseInput), baseInput);
    expect(mixed.loadCaseResults[0].ulsTrace!.spans[1].point_kN).toBe(11);
    expect(mixed.loadCaseResults[0].ulsTrace!.spans[0].tdlPeak_kNm).toBeCloseTo(7.6, 8);
    for (let span = 1; span <= 3; span++) for (const symbol of ['wd', 'gk', 'gammaQ', 'gammaG', 'Qk'] as const) {
      expect(numericCell(rowFor(actual, 'LC1', span), symbol)).toBe(numericCell(rowFor(baseRows, 'LC1', span), symbol));
    }
  });

  it('updates characteristic and design values when self-weight is toggled or weight geometry edited', () => {
    const originalInput = inputs(), offInput = inputs({ includeSelfWeight: false });
    const editedInput = inputs({ selfWeightFlangeWidthMm: 2100, depthMm: 820 });
    const original = analyzeBeam(originalInput), off = analyzeBeam(offInput), edited = analyzeBeam(editedInput);
    const originalRow = rowFor(expectActualRows(original, originalInput), 'LC1', 1);
    const offRow = rowFor(expectActualRows(off, offInput), 'LC1', 1), editedRow = rowFor(expectActualRows(edited, editedInput), 'LC1', 1);
    expectValues(offRow, 11.8, 1.6, 1.4, 3, 5);
    expect(numericCell(originalRow, 'wd') - numericCell(offRow, 'wd')).toBeCloseTo(1.4 * original.selfWeight_kNm, 4);
    expect(numericCell(editedRow, 'wd')).not.toBe(numericCell(originalRow, 'wd'));
    expect(numericCell(editedRow, 'gk')).not.toBe(numericCell(originalRow, 'gk'));
  });

  it('updates characteristic loads and applied factors after load/case edits', () => {
    const input = inputs({ ...continuous, gkExtra: 7.125, qk: 4.375, loadCases: [{ ...gravity, gammaG: 1.25,
      gammaGMin: 0.85, gammaQ: 1.35, patternMode: 'even-spans', extraUdl_kNm: 2.75 }] });
    const result = analyzeBeam(input), actual = expectActualRows(result, input), gk = result.selfWeight_kNm + 7.125;
    expectValues(rowFor(actual, 'LC1', 1), 0.85 * gk, 0, 0.85, 4.375, gk);
    expectValues(rowFor(actual, 'LC1', 2), 1.25 * gk + 1.35 * 4.375, 1.35, 1.25, 4.375, gk);
  });

  it('shows only the selected case, not the primary case or governing design envelope', () => {
    const input = inputs({ ...continuous, activeLoadCaseId: 'LC2', loadCases: [{ ...gravity, extraUdl_kNm: 50 },
      { ...gravity, id: 'LC2', name: '選擇 Selected odd spans', gammaG: 1.2, gammaQ: 1.2, patternMode: 'odd-spans', extraUdl_kNm: -2 },
    ] }), result = analyzeBeam(input), actual = expectActualRows(result, input);
    expect(result.activeLoadCaseId).toBe('LC2');
    expect(result.loadCaseResults).toHaveLength(2);
    expect(result.maxSagging_kNm).toBe(result.loadCaseResults[0].maxSagging_kNm);
    expect(actual).toHaveLength(3);
    expect(actual.every(row => row.caseId === 'LC2')).toBe(true);
    expectValues(rowFor(actual, 'LC2', 2), result.selfWeight_kNm + 5, 0, 1, 3, result.selfWeight_kNm + 5);
  });

  it('displays genuine zero loads and factors numerically rather than blank/fallback defaults', () => {
    const input = inputs({ ...continuous, includeSelfWeight: false, gkExtra: 0, qk: 0,
      loadCases: [{ ...gravity, gammaG: 0, gammaGMin: 0, gammaQ: 0, patternMode: 'odd-spans' }] });
    for (const row of expectActualRows(analyzeBeam(input), input)) expectValues(row, 0, 0, 0, 0, 0);
  });

  it.each([true, false])('retains nonzero characteristic gk/Qk with zero factors (self-weight %s)', includeSelfWeight => {
    const input = inputs({ ...continuous, includeSelfWeight, gkExtra: 7.125, qk: 4.375,
      loadCases: [{ ...gravity, gammaG: 0, gammaGMin: 0, gammaQ: 0, patternMode: 'odd-spans', extraUdl_kNm: -2.75 }] });
    const result = analyzeBeam(input), gk = (includeSelfWeight ? result.selfWeight_kNm : 0) + 7.125;
    for (const row of expectActualRows(result, input)) {
      expectValues(row, 0, 0, 0, 4.375, gk);
      expect(numericCell(row, 'applied')).toBe(-2.75);
    }
  });
});
