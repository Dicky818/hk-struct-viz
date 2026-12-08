import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CopDrawer } from '../CopDrawer';
import type { TraceableResultLike, TraceableStep } from '../../types/structural';

const step: TraceableStep = {
  stepId: 'model', category: 'AXIAL', title: '截面分析', titleEn: 'Section analysis', symbol: 'R', value: 1, unit: '-',
  formulaLatex: 'R=1', substitutionLatex: 'R=1', formulaKind: 'numerical', status: 'INFO', sourcePages: [83, 46],
  copSource: {codeId: 'concrete', codeTitle: 'Concrete 2013 (2020)', amendmentStatus: '', section: '6', clause: '6.2.1.4(a)', pdfPage: 83},
};
const result: TraceableResultLike = { steps: [step], overallStatus: 'PASS', warnings: [], warningsEn: [] };
const render = (open: boolean) => renderToStaticMarkup(<CopDrawer lang="zh-HK" result={result} selectedStepId={open ? step.stepId : null} onSelectStep={() => {}} />);

describe('shared CoP provenance drawer', () => {
  it('explains the four different step statuses even when steps are closed', () => {
    const html = render(false);
    for (const status of ['PASS', 'INFO', 'WARN', 'FAIL']) expect(html).toContain(`>${status}<`);
    for (const label of ['本項符合判據', '資料，非合格判定', '需工程師覆核', '未通過本項檢核']) expect(html).toContain(label);
    expect(html).toContain('aria-expanded="false"');
  });
  it('distinguishes numerical models from code equations and links to the physical PDF pages', () => {
    const html = render(true);
    expect(html).toContain('Numerical model, not a code equation');
    expect(html).toContain('CoP_SUC2013e.pdf#page=97');
    expect(html).toContain('CoP_SUC2013e.pdf#page=60');
    expect(html).toContain('aria-expanded="true"');
  });
});
