import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColumnActionWorkings } from '../ColumnActionWorkings';
import { analyzeColumn, HK_COLUMN_PRESETS } from '../../engine/columnSolver';
import { makeColumnActionsExample } from '../../data/columnActionsExample';

describe('Column action workings shared presentation', () => {
  it('renders active signed S1 first and keeps design point and second case distinct', () => {
    const inputs = makeColumnActionsExample();
    const html = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={analyzeColumn(inputs)} />);
    expect(html).toContain('data-testid="column-action-workings"');
    expect(html).toContain('data-step-id="col.exact.biaxial"');
    expect(html).toContain('data-case-id="LC-A" data-section-id="S1" data-action-state="VERIFIED"');
    expect(html).toContain('data-case-id="LC-B" data-section-id="S2" data-action-state="VERIFIED"');
    expect(html.indexOf('data-section-id="S1"')).toBeLessThan(html.indexOf('data-section-id="TOP"'));
    for (const v of ['+1000', '−56', '+62', '−90', '+95', '−75']) expect(html).toContain(v);
    expect(html).toContain('NOT CHECKED');
    expect(html).toContain('NOT a verified real section tuple');
    expect(html).toContain('not independently validated');
    for (const page of [35, 59, 92, 93, 97]) expect(html).toContain(`CoP_SUC2013e.pdf#page=${page}`);
    expect(html).not.toContain('min-w-[620px]');
  });

  it('expands every case and the provenance for print without changing the action records', () => {
    const inputs = makeColumnActionsExample();
    const result = analyzeColumn(inputs);
    const screen = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={result} />);
    const print = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={result} print />);
    expect(screen).toMatch(/<details(?![^>]*\bopen\b)[^>]*>/);
    expect(print).not.toMatch(/<details(?![^>]*\bopen\b)[^>]*>/);
    expect(print.replaceAll(' open=""', '')).toBe(screen.replaceAll(' open=""', ''));
  });

  it('handles missing versus zero and disabled records without showing verified status', () => {
    const inputs = makeColumnActionsExample();
    inputs.loadCases[0].sameSectionShear!.Mx_kNm = null;
    let html = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={analyzeColumn(inputs)} />);
    expect(html).toContain('data-section-id="S1" data-action-state="INCOMPLETE"');
    expect(html).toContain('未提供 / Unknown');
    inputs.loadCases[0].sameSectionShear!.Mx_kNm = 0;
    inputs.loadCases[0].enabled = false;
    html = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={analyzeColumn(inputs)} />);
    expect(html).toContain('data-section-id="S1" data-action-state="DISABLED"');
    expect(html).toContain('+0');
  });

  it('shows ordinary rectangular and circular preset end tuples without optional shear input', () => {
    for (const preset of ['residential_rect', 'circular_pier']) {
      const inputs = HK_COLUMN_PRESETS[preset].inputs;
      const html = renderToStaticMarkup(<ColumnActionWorkings inputs={inputs} result={analyzeColumn(inputs)} />);
      expect(html).toContain('data-section-id="TOP" data-action-state="MODELLED"');
      expect(html).toContain('data-section-id="BOTTOM" data-action-state="MODELLED"');
      expect(html).toContain('not verified coincidence');
      expect(html).not.toContain('data-action-state="VERIFIED"');
    }
  });
});
