import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BeamUlsFactors } from '../BeamUlsFactors';
import { analyzeBeam, HK_BEAM_PRESETS } from '../../engine/beamSolver';
import type { BeamAnalysisResult, BeamInputs, BeamLoadCase } from '../../types/structural';

// HK BD Concrete CoP 2013 (2020 Ed.), Cl. 2.3.2.1 / Table 2.1;
// dead-load density: Dead & Imposed Loads CoP 2011 (2021 Ed.), Appendix A.
// Use actual solver results, not mocked summary values or global wd_kNm.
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
type Symbol = 'wd' | 'gammaQ' | 'gammaG' | 'Qk';
type SummaryRow = { caseId: string; span: number; html: string };

function attr(html: string, name: string): string | undefined {
  return html.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}

function rows(html: string): SummaryRow[] {
  expect(html).toMatch(/<table\b/);
  return [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)]
    .filter(match => attr(match[1], 'data-case-id') !== undefined)
    .map(match => {
      const spanText = attr(match[1], 'data-span');
      expect(spanText, 'each case row must identify its 1-based span').toMatch(/^[1-5]$/);
      return { caseId: attr(match[1], 'data-case-id')!, span: Number(spanText), html: match[2] };
    });
}

function numericCell(row: SummaryRow, symbol: Symbol): number {
  const cells = [...row.html.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/g)]
    .filter(match => attr(match[1], 'data-symbol') === symbol);
  expect(cells, `${row.caseId}/span ${row.span}: exactly one ${symbol} cell`).toHaveLength(1);
  // Read text nodes only: a data-value, title, or CSS pseudo-element is not a visible number.
  const visible = cells[0][2]
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|#160);/g, ' ')
    .replace(/&(?:minus|#8722);/g, '-')
    .replace(/\u2212/g, '-')
    .trim();
  expect(visible, `${symbol} must have numeric visible text`).toMatch(/[-+]?\d+(?:\.\d+)?/);
  const token = visible.match(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/)![0];
  const value = Number(token);
  expect(Number.isFinite(value)).toBe(true);
  return value;
}

function rowFor(all: SummaryRow[], caseId: string, span: number): SummaryRow {
  const matches = all.filter(row => row.caseId === caseId && row.span === span);
  expect(matches, `one row for ${caseId}/span ${span}`).toHaveLength(1);
  return matches[0];
}

function expectValues(row: SummaryRow, wd: number, gammaQ: number, gammaG: number, qk: number) {
  // Four decimal places (or greater precision) preserve the benchmark's 35.9815.
  for (const [symbol, value] of Object.entries({ wd, gammaQ, gammaG, Qk: qk })) {
    expect(numericCell(row, symbol as Symbol), `${row.caseId}/span ${row.span}: ${symbol}`)
      .toBeCloseTo(value, 4);
  }
}

function expectActualRows(result: BeamAnalysisResult, qk: number): SummaryRow[] {
  const actual = rows(render(result));
  const cases = result.activeLoadCaseId === 'envelope'
    ? result.loadCaseResults
    : result.loadCaseResults.filter(c => c.id === result.activeLoadCaseId);
  const expectedKeys = cases.flatMap(c => c.ulsTrace!.spans.map(s => `${c.id}:${s.spanIndex + 1}`));
  expect(actual.map(row => `${row.caseId}:${row.span}`).sort()).toEqual(expectedKeys.sort());
  for (const c of cases) {
    for (const s of c.ulsTrace!.spans) {
      expectValues(rowFor(actual, c.id, s.spanIndex + 1), s.totalUdl_kNm, s.gammaQ, s.gammaG, qk);
    }
  }
  return actual;
}

const continuous: Partial<BeamInputs> = {
  supportType: 'continuous', spanCount: 3, spanMode: 'unequal', spanLengthsM: [4, 5, 6],
};

describe('BeamUlsFactors actual per-case/per-span four-value ULS summary', () => {
  it('renders bilingual labels and the exact 9 m benchmark, not a rounded/global approximation', () => {
    const result = analyzeBeam(inputs());
    expect(result.selfWeight_kNm).toBeCloseTo(17.2725, 8);
    expect(result.loadCaseResults[0].ulsTrace!.spans[0].totalUdl_kNm).toBeCloseTo(35.9815, 8);
    const html = render(result);
    expect(html).toMatch(/[\u3400-\u9fff]/);
    expect(html).toMatch(/ULS/i);
    expect(html).toMatch(/(?:factored|ultimate|load|factor)/i);
    const actual = expectActualRows(result, 3);
    expectValues(rowFor(actual, 'LC1', 1), 35.9815, 1.6, 1.4, 3);
  });

  it.each([
    ['all-spans', [true, true, true]],
    ['odd-spans', [true, false, true]],
    ['even-spans', [false, true, false]],
    ['adj-pair-12', [true, true, false]],
  ] as const)('shows applied factors for %s, retaining characteristic Qk on unloaded spans', (patternMode, loaded) => {
    const result = analyzeBeam(inputs({ ...continuous, loadCases: [{ ...gravity, patternMode }] }));
    const actual = expectActualRows(result, 3);
    expect(actual).toHaveLength(3);
    loaded.forEach((on, i) => {
      const s = result.loadCaseResults[0].ulsTrace!.spans[i];
      expect(s.patternLoaded).toBe(on);
      expectValues(rowFor(actual, 'LC1', i + 1),
        (on ? 1.4 : 1) * (result.selfWeight_kNm + 5) + (on ? 1.6 : 0) * 3,
        on ? 1.6 : 0, on ? 1.4 : 1, 3);
    });
  });

  it('includes all enabled case/span pairs in envelope mode and excludes disabled cases', () => {
    const result = analyzeBeam(inputs({ ...continuous, loadCases: [
      gravity,
      { ...gravity, id: 'LC2', name: '奇跨 Odd spans', patternMode: 'odd-spans' },
      { ...gravity, id: 'DISABLED', enabled: false, extraUdl_kNm: 1000 },
    ] }));
    const actual = expectActualRows(result, 3);
    expect(actual).toHaveLength(6);
    expect(actual.some(row => row.caseId === 'DISABLED')).toBe(false);
    expect(numericCell(rowFor(actual, 'LC2', 2), 'wd'))
      .not.toBe(numericCell(rowFor(actual, 'LC1', 2), 'wd'));
  });

  it.each([7.25, -40])('adds already-factored wind/extra UDL %s once, without multiplying it by a gravity factor', extraUdl_kNm => {
    const result = analyzeBeam(inputs({ ...continuous, loadCases: [{
      ...gravity, id: 'WIND', name: '風載 Wind combined ULS', gammaG: 1.2,
      gammaGMin: 0.9, gammaQ: 1.2, axialScale: 1.2,
      patternMode: 'odd-spans', extraUdl_kNm,
    }] }));
    const actual = expectActualRows(result, 3);
    for (let i = 0; i < 3; i++) {
      const g = i === 1 ? 0.9 : 1.2, q = i === 1 ? 0 : 1.2;
      const base = g * (result.selfWeight_kNm + 5) + q * 3;
      expectValues(rowFor(actual, 'WIND', i + 1), base + extraUdl_kNm, q, g, 3);
      expect(numericCell(rowFor(actual, 'WIND', i + 1), 'wd'))
        .not.toBeCloseTo(base + g * extraUdl_kNm, 4);
    }
  });

  it('keeps TDL and point loads separate instead of smearing their resultant into wd or Qk', () => {
    const base = analyzeBeam(inputs({ ...continuous, loadCases: [{ ...gravity, patternMode: 'odd-spans' }] }));
    const mixed = analyzeBeam(inputs({ ...continuous, tdlGkPeak: 2, tdlQkPeak: 3,
      pointLoadGk: 7, pointLoadQk: 9, pointLoadPosM: 6.17,
      loadCases: [{ ...gravity, patternMode: 'odd-spans', extraPoint_kN: 4 }],
    }));
    const actual = expectActualRows(mixed, 3);
    const baseRows = expectActualRows(base, 3);
    expect(mixed.loadCaseResults[0].ulsTrace!.spans[1].point_kN).toBe(11);
    expect(mixed.loadCaseResults[0].ulsTrace!.spans[0].tdlPeak_kNm).toBeCloseTo(7.6, 8);
    for (let span = 1; span <= 3; span++) {
      for (const symbol of ['wd', 'gammaQ', 'gammaG', 'Qk'] as const) {
        expect(numericCell(rowFor(actual, 'LC1', span), symbol))
          .toBe(numericCell(rowFor(baseRows, 'LC1', span), symbol));
      }
    }
  });

  it('updates from new solver results when self-weight is toggled or weight geometry is edited', () => {
    const original = analyzeBeam(inputs());
    const withoutWeight = analyzeBeam(inputs({ includeSelfWeight: false }));
    const editedWeight = analyzeBeam(inputs({ selfWeightFlangeWidthMm: 2100, depthMm: 820 }));
    const originalRows = expectActualRows(original, 3);
    const offRows = expectActualRows(withoutWeight, 3);
    const editedRows = expectActualRows(editedWeight, 3);
    expectValues(rowFor(offRows, 'LC1', 1), 11.8, 1.6, 1.4, 3);
    expect(numericCell(rowFor(originalRows, 'LC1', 1), 'wd') - numericCell(rowFor(offRows, 'LC1', 1), 'wd'))
      .toBeCloseTo(1.4 * original.selfWeight_kNm, 4);
    expect(numericCell(rowFor(editedRows, 'LC1', 1), 'wd'))
      .not.toBe(numericCell(rowFor(originalRows, 'LC1', 1), 'wd'));
  });

  it('updates characteristic load and applied factors after load/case edits', () => {
    const result = analyzeBeam(inputs({ ...continuous, gkExtra: 7.125, qk: 4.375,
      loadCases: [{ ...gravity, gammaG: 1.25, gammaGMin: 0.85,
        gammaQ: 1.35, patternMode: 'even-spans', extraUdl_kNm: 2.75 }],
    }));
    const actual = expectActualRows(result, 4.375);
    expectValues(rowFor(actual, 'LC1', 1), 0.85 * (result.selfWeight_kNm + 7.125) + 2.75, 0, 0.85, 4.375);
    expectValues(rowFor(actual, 'LC1', 2), 1.25 * (result.selfWeight_kNm + 7.125) + 1.35 * 4.375 + 2.75, 1.35, 1.25, 4.375);
  });

  it('shows only the selected case, not the primary case or governing design envelope', () => {
    const result = analyzeBeam(inputs({ ...continuous, activeLoadCaseId: 'LC2', loadCases: [
      { ...gravity, extraUdl_kNm: 50 },
      { ...gravity, id: 'LC2', name: '選擇 Selected odd spans', gammaG: 1.2,
        gammaQ: 1.2, patternMode: 'odd-spans', extraUdl_kNm: -2 },
    ] }));
    expect(result.activeLoadCaseId).toBe('LC2');
    expect(result.loadCaseResults).toHaveLength(2);
    const actual = expectActualRows(result, 3);
    expect(actual).toHaveLength(3);
    expect(actual.every(row => row.caseId === 'LC2')).toBe(true);
    expectValues(rowFor(actual, 'LC2', 2), result.selfWeight_kNm + 5 - 2, 0, 1, 3);
  });

  it('displays genuine zero loads and zero factors numerically, not blanks or fallback defaults', () => {
    const result = analyzeBeam(inputs({ ...continuous, includeSelfWeight: false, gkExtra: 0, qk: 0,
      loadCases: [{ ...gravity, gammaG: 0, gammaGMin: 0, gammaQ: 0, patternMode: 'odd-spans' }],
    }));
    const actual = expectActualRows(result, 0);
    for (const row of actual) expectValues(row, 0, 0, 0, 0);
  });
});
