import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { Language, TraceableResultLike, TraceableStep } from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';
import { MathBlock } from './MathBlock';

interface CopDrawerProps {
  lang: Language;
  result: TraceableResultLike;
  selectedStepId: string | null;
  onSelectStep: (id: string | null) => void;
}

function StatusIcon({ status }: { status: TraceableStep['status'] }) {
  if (status === 'PASS') return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
  if (status === 'FAIL') return <XCircle className="h-4 w-4 text-red-400 shrink-0" />;
  if (status === 'WARN') return <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />;
  return <Info className="h-4 w-4 text-sky-400 shrink-0" />;
}

export function CopDrawer({ lang, result, selectedStepId, onSelectStep }: CopDrawerProps) {
  const t = UI_STRINGS[lang];
  const warningsZh = result.warnings ?? [];
  const warningsEn = result.warningsEn ?? [];

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-100 leading-tight truncate">
              {t.copHeaderTitle}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">{t.copHeaderSubtitle}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold shrink-0 ${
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

      {/* Bilingual Warnings Banner */}
      {warningsZh.length > 0 && (
        <div className="p-2.5 border-b border-slate-800 bg-amber-950/30 space-y-2 max-h-40 overflow-y-auto">
          {warningsZh.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0 break-words">
                <div>{w}</div>
                {warningsEn[i] && warningsEn[i] !== w && (
                  <div className="text-[10.5px] text-amber-200/75 mt-0.5">{warningsEn[i]}</div>
                )}
              </div>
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

          // Avoid duplicate English when step.title already contains English subtitle
          const showSeparateEnTitle =
            Boolean(step.titleEn) &&
            !step.title.toLowerCase().includes(step.titleEn.toLowerCase().slice(0, 12));

          return (
            <div
              key={step.stepId}
              className={`rounded-lg border overflow-hidden transition-colors ${
                isOpen
                  ? 'border-amber-500/60 bg-slate-900'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectStep(isOpen ? null : step.stepId)}
                className="w-full text-left p-2.5 flex flex-col gap-1.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-start gap-1.5 min-w-0 flex-1">
                    <div className="mt-0.5">
                      <StatusIcon status={step.status} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-100 leading-snug break-words">
                        {step.title}
                      </div>
                      {showSeparateEnTitle && (
                        <div className="text-[10.5px] text-slate-400 leading-snug break-words">
                          {step.titleEn}
                        </div>
                      )}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                </div>

                {/* Value Row + Wrapping Clause Pill (FIXES Clause box overflow / 出界) */}
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="font-mono text-xs font-bold text-sky-300 break-words">
                    {step.symbol} = {step.value} {step.unit !== '-' ? step.unit : ''}
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block max-w-full rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono text-amber-300 whitespace-normal break-words leading-snug">
                      {badgeText}
                    </span>
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="px-2.5 pb-3 pt-1 border-t border-slate-800/80 space-y-2.5 text-xs min-w-0">
                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      {t.copFormulaTitle}
                    </div>
                    <MathBlock latex={step.formulaLatex} className="text-slate-100 text-xs" />
                  </div>

                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      {t.copSubstTitle}
                    </div>
                    <MathBlock latex={step.substitutionLatex} className="text-sky-200 text-xs" />
                  </div>

                  {(step.note || step.noteEn) && (
                    <div className="space-y-1 text-[11px] leading-relaxed break-words">
                      {step.note && <p className="text-slate-200">{step.note}</p>}
                      {step.noteEn && step.noteEn !== step.note && (
                        <p className="text-slate-400 text-[10.5px]">{step.noteEn}</p>
                      )}
                    </div>
                  )}

                  <div className="rounded-md bg-amber-950/25 border border-amber-500/30 p-2 space-y-1 text-[11px] break-words">
                    <div className="font-semibold text-amber-300">
                      {t.copSourcePrefix}
                      {step.copSource.codeTitle}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-400">{t.copAmendmentPrefix}</span>
                      {step.copSource.amendmentStatus}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-400">{t.copLocationPrefix}</span>
                      {step.copSource.section} → <strong>{step.copSource.clause}</strong>
                      {step.copSource.equationNo ? ` → ${step.copSource.equationNo}` : ''}
                      {step.copSource.tableOrFigure ? ` → ${step.copSource.tableOrFigure}` : ''}
                      {t.copPageFormat(step.copSource.pdfPage)}
                    </div>
                    {step.copSource.applicabilityGuard && (
                      <div className="text-amber-200/90 pt-1 border-t border-amber-500/20">
                        <span className="font-semibold">{t.copGuardPrefix}</span>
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
