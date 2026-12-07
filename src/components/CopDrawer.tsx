import { BookOpen, CheckCircle2, AlertTriangle, XCircle, Info, ChevronDown, ChevronUp } from 'lucide-react';
import type { BeamAnalysisResult, TraceableStep } from '../types/structural';
import { MathBlock } from './MathBlock';

interface CopDrawerProps {
  result: BeamAnalysisResult;
  selectedStepId: string | null;
  onSelectStep: (id: string | null) => void;
}

function StatusIcon({ status }: { status: TraceableStep['status'] }) {
  if (status === 'PASS') return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
  if (status === 'FAIL') return <XCircle className="h-4 w-4 text-red-400 shrink-0" />;
  if (status === 'WARN') return <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />;
  return <Info className="h-4 w-4 text-sky-400 shrink-0" />;
}

export function CopDrawer({ result, selectedStepId, onSelectStep }: CopDrawerProps) {
  return (
    <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">屋宇署 CoP 公式溯源檢核</h2>
            <p className="text-[11px] text-slate-400">CoP Concrete 2013 (2020 Ed. + 2022–2024 修訂)</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            result.overallStatus === 'PASS'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : result.overallStatus === 'WARN'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-red-500/20 text-red-300 border border-red-500/40'
          }`}
        >
          {result.overallStatus}
        </span>
      </div>

      {/* Warnings Banner */}
      {result.warnings.length > 0 && (
        <div className="p-2.5 border-b border-slate-800 bg-amber-950/30 space-y-1.5">
          {result.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Traceable Steps List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {result.steps.map((step) => {
          const isOpen = selectedStepId === step.stepId;
          const badgeText = [
            step.copSource.clause,
            step.copSource.equationNo,
            step.copSource.tableOrFigure ? step.copSource.tableOrFigure.split(' (')[0] : null,
            `p.${step.copSource.pdfPage}`,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <div
              key={step.stepId}
              className={`rounded-lg border transition-colors ${
                isOpen
                  ? 'border-amber-500/60 bg-slate-900'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectStep(isOpen ? null : step.stepId)}
                className="w-full text-left p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <StatusIcon status={step.status} />
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {step.title}
                    </span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-sky-300">
                    {step.symbol} = {step.value} {step.unit !== '-' ? step.unit : ''}
                  </span>
                  <span className="inline-flex items-center rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                    {badgeText}
                  </span>
                </div>
              </button>

              {isOpen && (
                <div className="px-2.5 pb-3 pt-1 border-t border-slate-800/80 space-y-2.5 text-xs">
                  {/* Standard Formula */}
                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      規範標準公式
                    </div>
                    <MathBlock latex={step.formulaLatex} className="text-slate-100 text-xs" />
                  </div>

                  {/* Live Substitution */}
                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      當前滑桿數值代入
                    </div>
                    <MathBlock latex={step.substitutionLatex} className="text-sky-200 text-xs" />
                  </div>

                  {step.note && (
                    <p className="text-[11px] text-slate-300 leading-relaxed">{step.note}</p>
                  )}

                  {/* Exact CoP Provenance Card */}
                  <div className="rounded-md bg-amber-950/25 border border-amber-500/30 p-2 space-y-1 text-[11px]">
                    <div className="font-semibold text-amber-300">
                      出處：{step.copSource.codeTitle}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-400">修訂基準：</span>
                      {step.copSource.amendmentStatus}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-400">位置：</span>
                      {step.copSource.section} → <strong>{step.copSource.clause}</strong>
                      {step.copSource.equationNo ? ` → ${step.copSource.equationNo}` : ''}
                      {step.copSource.tableOrFigure ? ` → ${step.copSource.tableOrFigure}` : ''}
                      {`（官方 PDF 第 ${step.copSource.pdfPage} 頁）`}
                    </div>
                    {step.copSource.applicabilityGuard && (
                      <div className="text-amber-200/90 pt-1 border-t border-amber-500/20">
                        <span className="font-semibold">適用條件／注意：</span>
                        {step.copSource.applicabilityGuard}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
