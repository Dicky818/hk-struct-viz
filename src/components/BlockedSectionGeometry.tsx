import { useState } from 'react';
import { geometryInputRevision, type GeometryElement } from '../engine/geometryValidation';

export function BlockedSectionGeometry({ element, inputs, message, version, sha, onRepair, onReset, scope = element }: {
  element: GeometryElement;
  scope?: GeometryElement | 'project';
  inputs: unknown;
  message: string;
  version: string;
  sha: string;
  onRepair: (value: number) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState('');
  const revision = geometryInputRevision(inputs);
  const label = element === 'beam' ? '梁高 · Beam height (mm)' : '板厚 · Slab thickness (mm)';
  const value = draft.trim() === '' ? NaN : Number(draft);
  const snapshot = JSON.stringify(inputs, (_key, item) => typeof item === 'number' && !Number.isFinite(item) ? String(item) : item, 2);
  return <main data-testid={`${scope}-workspace`} data-input-revision={revision} data-result-revision="none" data-analysis-state="BLOCKED"
    className="flex-1 p-4 min-w-0 print:block print:bg-white print:text-black">
    <section role="alert" data-testid={`${scope}-geometry-blocked`} className="border border-rose-500 rounded-lg p-4 bg-slate-900 print:bg-white space-y-3">
      <h1 data-testid={`${scope}-blocked-print-title`} className="font-bold text-lg">HKStructViz — 已封鎖 BLOCKED · 未進行分析 No analysis</h1>
      <p>{message}</p>
      <p>作用、容量、圖表及舊判定已清除。Actions, capacities, diagrams and previous verdicts have been cleared.</p>
      <p className="text-xs">v{version} ({sha}) · 輸入修正前不可採用任何設計結果 No design results may be used until the input is corrected.</p>
      <div className="print:hidden flex flex-wrap items-center gap-3">
        <label htmlFor={`${scope}-geometry-repair`}>{label}</label>
        <input id={`${scope}-geometry-repair`} data-testid={`${scope}-geometry-repair`} type="number" step="any" value={draft}
          onChange={event => setDraft(event.target.value)} className="w-32 p-2 bg-slate-950 border border-slate-600 rounded" />
        <button type="button" data-testid={`${scope}-geometry-resume`} disabled={!Number.isFinite(value) || value <= 0}
          onClick={() => onRepair(value)} className="p-2 border rounded disabled:opacity-40">修正並重新分析 · Correct and resume</button>
        <button type="button" data-testid={`${scope}-geometry-reset`} onClick={onReset} className="p-2 border rounded">載入有效示例 · Load valid example</button>
      </div>
      <h2 className="font-bold">保留原輸入 · Retained input snapshot</h2>
      <pre data-testid={`${scope}-blocked-inputs`} className="text-xs whitespace-pre-wrap break-all max-w-full">{snapshot}</pre>
    </section>
  </main>;
}
