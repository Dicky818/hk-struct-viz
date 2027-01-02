import type { ReactNode } from 'react';
import { copPageLabel } from '../data/copPageLabel';
import type { BeamAnalysisResult, Language, TraceableResultLike, TraceableStep } from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';
import { MathBlock } from './MathBlock';
import { CalculationWorkings } from './CalculationWorkings';
import { BeamUlsOverview } from './BeamUlsOverview';
import { BeamUlsValueDerivation } from './BeamUlsFactors';
import {
  BeamDepthSources,
  BeamWeightSources,
  ConcretePageLinks,
  derivedFormulaTitle,
} from './ProvenanceKey';
import { scrollElementBelowHeader } from '../utils/scrollBelowHeader';
import { UnifiedCopDrawer, type UnifiedCopStep } from './UnifiedCopDrawer';

const CONCRETE_COP_PDF =
  'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';

function jumpToWorking(root: HTMLElement, groupId: string) {
  const card = root.closest('[data-step]');
  const target = Array.from(card?.querySelectorAll<HTMLElement>('[data-working]') ?? []).find(
    (el) => el.dataset.working === groupId
  );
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

function resolvePrimaryPdfUrl(step: TraceableStep): string | undefined {
  if (step.sourcePages?.length) {
    return `${CONCRETE_COP_PDF}#page=${step.sourcePages[0] + 14}`;
  }
  if (step.copSource.pdfPage) {
    return `${CONCRETE_COP_PDF}#page=${step.copSource.pdfPage}`;
  }
  return undefined;
}

export function CopDrawer({
  lang,
  result,
  selectedStepId,
  onSelectStep,
  beamResult,
  refinement,
}: CopDrawerProps) {
  const t = UI_STRINGS[lang];
  const warningsZh = result.warnings ?? [];
  const warningsEn = result.warningsEn ?? [];
  const warnings = warningsZh.map((zh, i) => ({
    zh,
    en: warningsEn[i] && warningsEn[i] !== zh ? warningsEn[i] : undefined,
  }));

  const unifiedSteps: UnifiedCopStep[] = result.steps.map((step) => {
    const uls = step.stepId === 'beam.load.uls' ? beamResult : undefined;
    const custom = refinement?.stepId === step.stepId ? refinement : undefined;
    const chipParts = [
      step.copSource.clause,
      step.copSource.equationNo,
      step.copSource.tableOrFigure ? step.copSource.tableOrFigure.split(' (')[0] : null,
      copPageLabel(step).trim(),
    ].filter(Boolean);

    const valueText = custom?.retainModelFormula
      ? `模型設計點 · Model design point: ${step.value} ${step.unit}`
      : !uls && !custom
      ? `${step.symbol} = ${step.value}${step.unit !== '-' ? ` ${step.unit}` : ''}`
      : '';

    const ulsExpandedContent = uls ? (
      <div className="space-y-2">
        <BeamUlsValueDerivation result={uls} />
        <details
          className="rounded border border-slate-800 bg-slate-950/70 p-2"
          data-testid="beam-uls-weight-detail"
        >
          <summary className="cursor-pointer text-[11px] font-semibold text-sky-200">
            截面及自重計算 · Section area &amp; self-weight
          </summary>
          <div className="mt-2 overflow-x-auto">
            <MathBlock latex={step.substitutionLatex} />
          </div>
        </details>
        <details className="rounded border border-slate-800 p-2 space-y-2" data-testid="beam-uls-advanced">
          <summary className="cursor-pointer text-[11px] font-semibold text-sky-200">
            彎矩、剪力及包絡驗算 · Moment, shear &amp; envelope workings
          </summary>
          <div className="text-xs font-mono">
            {step.symbol} = {step.value}
          </div>
          {!!step.workingGroups?.length && (
            <nav aria-label="工況驗算索引 Load working index" className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                { name: '均布荷載 · UDL', group: step.workingGroups.find((g) => g.id.endsWith('.loads')) },
                {
                  name: '彎矩 · M',
                  group: step.workingGroups.find((g) => g.id.endsWith('.sagging') && !g.id.startsWith('uls.envelope.')),
                },
                {
                  name: '剪力 · V',
                  group: step.workingGroups.find((g) => g.id.endsWith('.shear') && !g.id.startsWith('uls.envelope.')),
                },
                { name: '包絡 · Envelope', group: step.workingGroups.find((g) => g.id.startsWith('uls.envelope.')) },
              ].map(
                ({ name, group }) =>
                  group && (
                    <button
                      key={name}
                      type="button"
                      className="rounded border border-slate-700 px-1.5 py-1 text-sky-300 hover:border-sky-400"
                      onClick={(e) => jumpToWorking(e.currentTarget, group.id)}
                    >
                      {name}
                    </button>
                  )
              )}
              <select
                aria-label="跳至工況與算式 Jump to a case or calculation"
                defaultValue=""
                className="w-full min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1.5 text-slate-200"
                onChange={(e) => {
                  if (e.currentTarget.value) jumpToWorking(e.currentTarget, e.currentTarget.value);
                  e.currentTarget.value = '';
                }}
              >
                <option value="">選擇工況及步驟 · Jump to working…</option>
                {step.workingGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </nav>
          )}
          <CalculationWorkings groups={step.workingGroups} />
        </details>
      </div>
    ) : undefined;

    const customExpandedContent =
      custom || ulsExpandedContent ? (
        <div className="space-y-2">
          {custom?.content}
          {ulsExpandedContent}
        </div>
      ) : undefined;

    const hasDetail =
      Boolean(step.note || step.noteEn || step.copSource.applicabilityGuard) ||
      Boolean(!uls && step.workingGroups?.length);

    const detailContent = hasDetail ? (
      <>
        {!uls && step.workingGroups?.length ? <CalculationWorkings groups={step.workingGroups} /> : null}
        {step.note && <p className="text-slate-200 print:text-slate-900">{step.note}</p>}
        {step.noteEn && step.noteEn !== step.note && (
          <p className="text-slate-400 text-[10.5px] print:text-slate-700">{step.noteEn}</p>
        )}
        <div className="rounded bg-amber-950/20 border border-amber-500/25 p-2 space-y-1 text-[10.5px] print:bg-slate-50 print:border-slate-300">
          <div className="font-semibold text-amber-300 print:text-slate-900">
            {t.copSourcePrefix}
            {step.copSource.codeTitle}
          </div>
          {step.copSource.amendmentStatus && (
            <div className="text-slate-300 print:text-slate-700">
              <span className="text-slate-400">{t.copAmendmentPrefix}</span>
              {step.copSource.amendmentStatus}
            </div>
          )}
          <div className="text-slate-300 print:text-slate-700">
            <span className="text-slate-400">{t.copLocationPrefix}</span>
            {step.copSource.section} → <strong>{step.copSource.clause}</strong>
            {step.copSource.equationNo ? ` → ${step.copSource.equationNo}` : ''}
            {step.copSource.tableOrFigure ? ` → ${step.copSource.tableOrFigure}` : ''}
            {copPageLabel(step)}
          </div>
          {step.copSource.applicabilityGuard && (
            <div className="text-amber-200/90 pt-1 border-t border-amber-500/20 print:text-slate-800 print:border-slate-300">
              <span className="font-semibold">{t.copGuardPrefix}</span>
              {step.copSource.applicabilityGuard}
            </div>
          )}
        </div>
      </>
    ) : undefined;

    const extraLinks =
      step.stepId === 'beam.geometry.depth' ? (
        <BeamDepthSources />
      ) : step.stepId === 'beam.load.uls' ? (
        <BeamWeightSources />
      ) : step.sourcePages?.length ? (
        <ConcretePageLinks pages={step.sourcePages} />
      ) : undefined;

    return {
      stepId: step.stepId,
      category: step.category,
      title: step.title,
      titleEn: step.titleEn,
      symbol: step.symbol,
      valueText,
      status: step.status,
      formulaLatex: step.formulaLatex,
      formulaLabel: derivedFormulaTitle(step.formulaKind) ?? t.copFormulaTitle,
      substitutionLatex: step.substitutionLatex,
      codeChipLabel: chipParts.join(' · '),
      codeChipUrl: resolvePrimaryPdfUrl(step),
      extraLinks,
      detailContent,
      inlineOverview: uls ? <BeamUlsOverview result={uls} step={step} /> : undefined,
      customExpandedContent,
      hideStandardFormulas: Boolean(uls || (custom && !custom.retainModelFormula)),
    };
  });

  return (
    <UnifiedCopDrawer
      titleZh="屋宇署 CoP 公式溯源"
      titleEn="BD CoP Provenance"
      subtitle={t.copHeaderSubtitle}
      badgeLabel={result.overallStatus === 'NOT_ASSESSED' ? 'NOT ASSESSED' : result.overallStatus}
      badgeTone={result.overallStatus}
      warnings={warnings}
      steps={unifiedSteps}
      selectedStepId={selectedStepId}
      onSelectStep={onSelectStep}
      showStatusKey
      codeBaselineFooter="規範基準：香港屋宇署《混凝土結構作業守則 2013（2020 版，含 2022/2023/2024 修訂）》及《恆荷載及外加荷載作業守則 2011（2021 版）》。點擊每步琥珀色條文即可直開屋宇署官方 PDF 頁碼。"
    />
  );
}
