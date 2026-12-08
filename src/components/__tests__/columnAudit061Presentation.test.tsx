import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColumnActionWorkings } from '../ColumnActionWorkings';
import { ColumnSameSectionShearEditor } from '../ColumnSameSectionShearEditor';
import { analyzeColumn } from '../../engine/columnSolver';
import type { ColumnInputs } from '../../types/structural';
import audit from '../../data/audit061/column.json';

const inputs = audit.inputs as ColumnInputs;
describe('fixed circular-column audit presentation', () => {
  it('renders the same verified signed station and additive shear outcome on screen and paper', () => {
    const result = analyzeColumn(inputs);
    const screen = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={result} />);
    const paper = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={result} print />);
    expect(paper.replaceAll(' open=""', '')).toBe(screen.replaceAll(' open=""', ''));
    expect(screen).toContain('data-section-id="S1" data-action-state="VERIFIED"');
    expect(screen).toContain('+800');
    expect(screen).toContain('−300');
    expect(screen).toContain('PASS: Shear only; envelope checks retained');
    expect(screen).toContain('Same-section flexural capacity: NOT CHECKED');
    expect(screen).not.toContain('NOT IMPLEMENTED for circular');
  });
  it('shows actual circular optional PASS and preserves shape-specific applicability warning', () => {
    const result = analyzeColumn(inputs);
    const html = renderToStaticMarkup(<ColumnSameSectionShearEditor lang="zh-HK" loadCase={inputs.loadCases[0]}
      result={result.activeCaseResult.sameSectionShear} onChange={() => {}} />);
    expect(html).toContain('Additional check: PASS');
    expect(html).toContain('circular nonparallel V/M receives no compression credit');
    expect(html).not.toContain('rectangular-only');
  });
});
