import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColumnSameSectionShearEditor } from '../ColumnSameSectionShearEditor';
import { HK_COLUMN_PRESETS } from '../../engine/columnSolver';

const loadCase = HK_COLUMN_PRESETS.residential_rect.inputs.loadCases[0];
describe('Same-section shear editor', () => {
  it('shows bilingual opt-in label while legacy cases remain unchecked with no data inputs', () => {
    const html = renderToStaticMarkup(<ColumnSameSectionShearEditor lang="zh-HK" loadCase={loadCase} onChange={() => {}} />);
    expect(html).toContain('附加同截面抗剪');
    expect(html).toContain('Additional same-section shear');
    expect(html).not.toContain('checked=""');
    expect(html).not.toContain('type="number"');
  });
  it('shows five genuinely blank fields with simultaneous bilingual units, signs and verification instructions', () => {
    const html = renderToStaticMarkup(<ColumnSameSectionShearEditor lang="zh-HK"
      loadCase={{ ...loadCase, sameSectionShear: { enabled: true } }} onChange={() => {}} />);
    expect(html.match(/type="number"/g)).toHaveLength(5);
    expect(html.match(/value=""/g)).toHaveLength(7);
    expect(html).toContain('Section ID / 截面 ID');
    expect(html).toContain('Section label / 截面標籤');
    expect(html).toContain('同截面 / Section N (kN)');
    expect(html).toContain('同截面 / Section Mx (kNm)');
    expect(html).toContain('+ compression, − tension');
    expect(html).toContain('正受壓、負受拉');
    expect(html).toContain('I verify N, Mx, My, Vx, Vy');
    expect(html).toContain('我確認全部作用力');
    expect(html).toContain('Explicitly reuse case N');
    expect(html).toContain('明確選用工況 N');
    expect(html).toContain('No missing value is zero');
  });
  it('shows rejection as an alert, not a computed resistance result', () => {
    const html = renderToStaticMarkup(<ColumnSameSectionShearEditor lang="en"
      loadCase={{ ...loadCase, sameSectionShear: { enabled: true } }}
      result={{ status: 'FAIL', validationError: 'Incomplete / 輸入不完整', steps: [] }} onChange={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('Additional check: FAIL');
    expect(html).toContain('Incomplete / 輸入不完整');
  });
});
