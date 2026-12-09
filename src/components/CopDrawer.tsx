import { copPageLabel } from '../data/copPageLabel';
import type { ReactNode } from 'react';
import {
  BookOpen,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { BeamAnalysisResult, Language, TraceableResultLike } from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';
import { MathBlock } from './MathBlock';
import { CalculationWorkings } from './CalculationWorkings';
import { BeamUlsOverview } from './BeamUlsOverview';
import { BeamUlsValueDerivation } from './BeamUlsFactors';
import { BeamDepthSources, BeamWeightSources, ConcretePageLinks, derivedFormulaTitle, ProvenanceKey, StatusMark } from './ProvenanceKey';
import { scrollElementBelowHeader } from '../utils/scrollBelowHeader';

function jumpToWorking(root: HTMLElement, groupId: string) {
  const card = root.closest('[data-step]');
  const target = Array.from(card?.querySelectorAll<HTMLElement>('[data-working]') ?? []).find(el => el.dataset.working === groupId);
  scrollElementBelowHeader(target ?? null, 12);
  target?.focus({ preventScroll: true });
}

interface CopDrawerProps {
  lang: Language;
  result: TraceableResultLike;
  beamResult?: BeamAnalysisResult;
  refinement?: { stepId: string; content: ReactNode; retainModelFormula?: boolean };
  selectedStepId: string | null;
  onSelectStep: (id: string | null) => void;
}

export function CopDrawer({ lang, result, selectedStepId, onSelectStep, beamResult, refinement }: CopDrawerProps) {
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
              : result.overallStatus === 'NOT_ASSESSED'
              ? 'bg-slate-700/70 text-slate-200 border border-slate-500/60'
              : 'bg-red-500/20 text-red-300 border border-red-500/40'
          }`}
        >
          {result.overallStatus === 'NOT_ASSESSED' ? 'NOT ASSESSED' : result.overallStatus}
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
        <ProvenanceKey />
        {result.steps.map((step) => {
          const isOpen = selectedStepId === step.stepId;
          const uls = step.stepId === 'beam.load.uls' ? beamResult : undefined;
          const custom = refinement?.stepId === step.stepId ? refinement : undefined;
          const badgeText = [
            step.copSource.clause,
            step.copSource.equationNo,
            step.copSource.tableOrFigure ? step.copSource.tableOrFigure.split(' (')[0] : null,
            copPageLabel(step),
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
              id={`trace-${step.stepId}`}
              data-step={step.stepId}
              className={`rounded-lg border overflow-hidden transition-colors scroll-mt-32 ${
                isOpen
                  ? 'border-amber-500/60 bg-slate-900'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onSelectStep(isOpen ? null : step.stepId)}
                className="w-full text-left p-2.5 flex flex-col gap-1.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-start gap-1.5 min-w-0 flex-1">
                    <div className="mt-0.5">
                      <StatusMark status={step.status} compact />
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
                  {custom?.retainModelFormula && <div className="font-mono text-[11px] text-sky-300 break-words">模型設計點 · Model design point: {step.value} {step.unit}</div>}
                  {!uls && !custom && <div className="font-mono text-xs font-bold text-sky-300 break-words">
                    {step.symbol} = {step.value} {step.unit !== '-' ? step.unit : ''}
                  </div>}
                  <div className="min-w-0">
                    <span className="inline-block max-w-full rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono text-amber-300 whitespace-normal break-words leading-snug">
                      {badgeText}
                    </span>
                  </div>
                </div>
              </button>
              {uls && <div className="px-2.5 pb-2.5"><BeamUlsOverview result={uls} step={step} /></div>}

              {isOpen && (
                <div className="px-2.5 pb-3 pt-1 border-t border-slate-800/80 space-y-2.5 text-xs min-w-0">
                  {custom && custom.content}
                  {uls ? <>
                    <BeamUlsValueDerivation result={uls} />
                    <details className="rounded border border-slate-800 bg-slate-950/70 p-2" data-testid="beam-uls-weight-detail">
                      <summary className="cursor-pointer text-[11px] font-semibold text-sky-200">截面及自重計算 · Section area &amp; self-weight</summary>
                      <div className="mt-2 overflow-x-auto"><MathBlock latex={step.substitutionLatex} /></div>
                    </details>
                    <details className="rounded border border-slate-800 p-2 space-y-2" data-testid="beam-uls-advanced">
                      <summary className="cursor-pointer text-[11px] font-semibold text-sky-200">彎矩、剪力及包絡驗算 · Moment, shear &amp; envelope workings</summary>
                      <div className="text-xs font-mono">{step.symbol} = {step.value}</div>
                      {!!step.workingGroups?.length && <nav aria-label="工況驗算索引 Load working index"
                        className="flex flex-wrap gap-1.5 text-[11px]">
                        {[
                          { name: '均布荷載 · UDL', group: step.workingGroups.find(g => g.id.endsWith('.loads')) },
                          { name: '彎矩 · M', group: step.workingGroups.find(g => g.id.endsWith('.sagging') && !g.id.startsWith('uls.envelope.')) },
                          { name: '剪力 · V', group: step.workingGroups.find(g => g.id.endsWith('.shear') && !g.id.startsWith('uls.envelope.')) },
                          { name: '包絡 · Envelope', group: step.workingGroups.find(g => g.id.startsWith('uls.envelope.')) },
                        ].map(({ name, group }) => group && <button key={name} type="button"
                          className="rounded border border-slate-700 px-1.5 py-1 text-sky-300 hover:border-sky-400"
                          onClick={e => jumpToWorking(e.currentTarget, group.id)}>{name}</button>)}
                        <select aria-label="跳至工況與算式 Jump to a case or calculation" defaultValue=""
                          className="w-full min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1.5 text-slate-200"
                          onChange={e => { if (e.currentTarget.value) jumpToWorking(e.currentTarget, e.currentTarget.value); e.currentTarget.value = ''; }}>
                          <option value="">選擇工況及步驟 · Jump to working…</option>
                          {step.workingGroups.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                        </select>
                      </nav>}
                      <CalculationWorkings groups={step.workingGroups} />
                    </details>
                  </> : (!custom || custom.retainModelFormula) && <>
                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      {derivedFormulaTitle(step.formulaKind) ?? t.copFormulaTitle}
                    </div>
                    <MathBlock latex={step.formulaLatex} className="text-slate-100 text-xs" />
                  </div>

                  <div className="rounded bg-slate-950/90 p-2 overflow-x-auto border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      {t.copSubstTitle}
                    </div>
                    <MathBlock latex={step.substitutionLatex} className="text-sky-200 text-xs" />
                  </div>

                  <CalculationWorkings groups={step.workingGroups} />

                  </>}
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
                      {copPageLabel(step)}
                    </div>
                    {step.stepId === 'beam.geometry.depth' ? <BeamDepthSources /> : <ConcretePageLinks pages={step.sourcePages} />}
                    {step.stepId === 'beam.load.uls' && <BeamWeightSources />}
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
