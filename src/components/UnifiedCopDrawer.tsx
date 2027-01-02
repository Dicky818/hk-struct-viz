import { useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { MathBlock } from './MathBlock';
import { ProvenanceKey, StatusMark } from './ProvenanceKey';
import type { TraceableStep } from '../types/structural';

export type UnifiedStatus = TraceableStep['status'];

export interface UnifiedCopStep {
  stepId: string;
  category: string;
  title: string;
  titleEn?: string;
  symbol?: string;
  valueText: string;
  status: UnifiedStatus;
  formulaLatex?: string;
  formulaLabel?: string;
  substitutionLatex?: string;
  /** Concise 1-line BD CoP reference shown directly on every card */
  codeChipLabel: string;
  /** Direct link to official BD PDF page (opens in new tab) */
  codeChipUrl?: string;
  /** Optional multi-page official PDF link helper */
  extraLinks?: ReactNode;
  /** Detailed notes, derivation, workingGroups, amendment status & guards (collapsed by default on screen, open on print) */
  detailContent?: ReactNode;
  /** Optional always-visible compact block directly under the card header (e.g. BeamUlsOverview) */
  inlineOverview?: ReactNode;
  /** Optional custom expanded body (e.g. BeamUlsValueDerivation, SlabUlsWorkings, ColumnActionWorkings) */
  customExpandedContent?: ReactNode;
  /** Hide standard Formula / Substitution blocks when customExpandedContent replaces them */
  hideStandardFormulas?: boolean;
  /** Optional data-testid override for compatibility with workspace regression tests */
  testId?: string;
}

export interface UnifiedCopDrawerProps {
  titleZh: string;
  titleEn?: string;
  subtitle: string;
  badgeLabel: string;
  badgeTone: UnifiedStatus;
  badgeTestId?: string;
  scopeBanner?: ReactNode;
  scopeBannerTestId?: string;
  warnings?: { zh: string; en?: string }[];
  steps: UnifiedCopStep[];
  selectedStepId: string | null;
  onSelectStep: (id: string | null) => void;
  /** Render compact collapsible status legend (required for Beam/Column/Slab provenance tests) */
  showStatusKey?: boolean;
  /** Optional extra sections rendered above the unified steps list (e.g. WallWorkings / Stair warnings) */
  beforeSteps?: ReactNode;
  /** Optional extra sections rendered below the unified steps list (e.g. WallDetailing / Sources) */
  afterSteps?: ReactNode;
  /** Code baseline note shown once at bottom instead of repeated on every card */
  codeBaselineFooter?: string;
  /** Optional class on outer container (e.g. wall-drawer / stair-drawer) */
  containerClassName?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  ALL: '全部 All',
  GEOMETRY: '幾何 Geom',
  LOAD: '荷載 Load',
  LOADS: '荷載 Load',
  SLS: '承壓 SLS',
  FLEXURE: '抗彎 Flex',
  SHEAR: '抗剪 Shear',
  PUNCHING: '沖切 Punch',
  DEFLECTION: '撓度 Defl',
  SERVICEABILITY: '裂縫/撓度 SLS',
  SLENDERNESS: '長細 Slend',
  AXIAL: '軸壓/N–M',
  DETAILING: '細部/錨固',
  STABILITY: '穩定 Stab',
};

function badgeClassForTone(tone: UnifiedStatus): string {
  switch (tone) {
    case 'PASS':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    case 'WARN':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'FAIL':
      return 'bg-red-500/20 text-red-300 border-red-500/40';
    case 'BLOCKED':
      return 'bg-red-950/60 text-red-200 border-red-500/60';
    case 'INFO':
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    default:
      return 'bg-slate-700/70 text-slate-200 border-slate-500/60';
  }
}

/**
 * Unified, Direct HK BD CoP Formula Provenance Drawer shared across all 7 RC elements.
 * Presents every engineering check in a crisp 3-tier order:
 *   1. Header + Primary Result + Status
 *   2. Direct Formula -> Live Substitution -> Clickable BD CoP PDF Chip
 *   3. Collapsible Detailed Notes, Workings & Applicability Guards (auto-expanded on A4 print)
 */
export function UnifiedCopDrawer({
  titleZh,
  titleEn,
  subtitle,
  badgeLabel,
  badgeTone,
  badgeTestId,
  scopeBanner,
  scopeBannerTestId,
  warnings = [],
  steps,
  selectedStepId,
  onSelectStep,
  showStatusKey = true,
  beforeSteps,
  afterSteps,
  codeBaselineFooter,
  containerClassName = '',
}: UnifiedCopDrawerProps) {
  const [expandAll, setExpandAll] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(steps.map((s) => s.category.toUpperCase())));
    return uniq.length > 1 && steps.length >= 4 ? ['ALL', ...uniq] : [];
  }, [steps]);

  const visibleSteps = useMemo(() => {
    if (activeCategory === 'ALL' || categories.length === 0) return steps;
    return steps.filter((s) => s.category.toUpperCase() === activeCategory);
  }, [steps, activeCategory, categories.length]);

  return (
    <div
      className={`flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0 ${containerClassName}`}
    >
      {/* 1. Drawer Header */}
      <div className="p-2.5 border-b border-slate-800 flex items-center justify-between gap-2 print:border-slate-300">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 text-amber-400 shrink-0 print:hidden" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-100 leading-tight truncate print:text-slate-900">
              {titleZh}
              {titleEn ? <span className="font-normal text-slate-400"> · {titleEn}</span> : null}
            </h2>
            <p className="text-[10.5px] text-slate-400 truncate print:text-slate-600">{subtitle}</p>
          </div>
        </div>
        <span
          data-testid={badgeTestId}
          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold shrink-0 border ${badgeClassForTone(badgeTone)} print:border-slate-500 print:bg-white print:text-black`}
        >
          {badgeLabel}
        </span>
      </div>

      {/* 2. Optional Scope Boundary Banner */}
      {scopeBanner && (
        <div
          data-testid={scopeBannerTestId}
          className="px-2.5 py-2 border-b border-slate-800 bg-amber-950/30 text-[11px] text-amber-200 leading-relaxed print:bg-amber-50 print:text-slate-800 print:border-slate-300"
        >
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5 print:hidden" />
            <div className="min-w-0 break-words">{scopeBanner}</div>
          </div>
        </div>
      )}

      {/* 3. Warnings Banner (compact scrollable) */}
      {warnings.length > 0 && (
        <div className="px-2.5 py-2 border-b border-slate-800 bg-amber-950/25 space-y-1.5 max-h-36 overflow-y-auto print:max-h-none print:bg-amber-50 print:border-slate-300">
          {warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-200 leading-snug print:text-slate-900">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5 print:hidden" />
              <div className="min-w-0 break-words">
                <div>{w.zh}</div>
                {w.en && w.en !== w.zh && (
                  <div className="text-[10px] text-amber-200/75 mt-0.5 print:text-slate-700">{w.en}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Compact Toolbar: Expand/Collapse All + Category Filter + Collapsible Status Key */}
      {steps.length > 0 && (
        <div className="px-2.5 py-1.5 border-b border-slate-800/80 bg-slate-950/50 space-y-1.5 print:hidden">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="text-slate-400 font-mono">
              共 {visibleSteps.length}/{steps.length} 步 · Steps
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="cop-toggle-expand-all"
                onClick={() => setExpandAll((v) => !v)}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:border-sky-500/60 hover:text-sky-200 transition-colors"
              >
                {expandAll ? (
                  <>
                    <Minimize2 className="h-3 w-3" /> 全部收合
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3 w-3" /> 全部展開
                  </>
                )}
              </button>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="篩選檢核類別 Filter steps">
              {categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium border transition-colors ${
                      active
                        ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {CATEGORY_LABELS[cat] ?? cat}
                  </button>
                );
              })}
            </div>
          )}

          {showStatusKey && (
            <details className="text-[10px] text-slate-400">
              <summary className="cursor-pointer inline-flex items-center gap-1 hover:text-slate-200 select-none">
                <HelpCircle className="h-3 w-3 text-slate-400" />
                <span>狀態圖例 Status key</span>
              </summary>
              <div className="mt-1.5">
                <ProvenanceKey />
              </div>
            </details>
          )}
        </div>
      )}

      {/* 5. Scrollable Provenance Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 print:overflow-visible print:p-0">
        {beforeSteps}

        {visibleSteps.map((step) => {
          const isOpen = expandAll || selectedStepId === step.stepId;
          const showEnSubtitle =
            Boolean(step.titleEn) &&
            !step.title.toLowerCase().includes(step.titleEn!.toLowerCase().slice(0, 12));

          return (
            <div
              key={step.stepId}
              id={`trace-${step.stepId}`}
              data-step={step.stepId}
              data-testid={step.testId}
              className={`rounded-lg border overflow-hidden transition-colors scroll-mt-32 break-inside-avoid print:border-slate-300 print:bg-white ${
                isOpen
                  ? 'border-amber-500/60 bg-slate-900/95 shadow-sm'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
              }`}
            >
              {/* Card Header Button */}
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  if (expandAll) {
                    setExpandAll(false);
                    onSelectStep(step.stepId);
                  } else {
                    onSelectStep(selectedStepId === step.stepId ? null : step.stepId);
                  }
                }}
                className="w-full text-left px-2.5 py-2 flex flex-col gap-1.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-start gap-1.5 min-w-0 flex-1">
                    <div className="mt-0.5 shrink-0">
                      <StatusMark status={step.status} compact />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-100 leading-snug break-words print:text-slate-900">
                        {step.title}
                      </div>
                      {showEnSubtitle && (
                        <div className="text-[10px] text-slate-400 leading-snug break-words print:text-slate-600">
                          {step.titleEn}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 mt-0.5 text-slate-400 print:hidden">
                    {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </div>
                </div>

                {/* Direct Result + Concise 1-Line BD CoP Chip */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                  {step.valueText && (
                    <span className="font-mono text-[11px] font-bold text-sky-300 bg-sky-950/50 border border-sky-500/25 rounded px-1.5 py-0.5 break-words print:bg-slate-100 print:text-slate-900 print:border-slate-300">
                      {step.valueText}
                    </span>
                  )}
                  <span className="inline-block max-w-full rounded bg-amber-500/12 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono text-amber-300 whitespace-normal break-words leading-snug print:bg-amber-50 print:text-amber-900 print:border-amber-300">
                    {step.codeChipLabel}
                  </span>
                </div>
              </button>

              {/* Optional Always-Visible Inline Overview (e.g. Beam ULS factor table) */}
              {step.inlineOverview && <div className="px-2.5 pb-2.5">{step.inlineOverview}</div>}

              {/* Expanded 3-Tier Direct Formula / Substitution / Source Block (always in print DOM via print:block) */}
              <div
                className={
                  isOpen
                    ? 'px-2.5 pb-2.5 pt-2 border-t border-slate-800/80 space-y-2 text-xs min-w-0 print:border-slate-300'
                    : 'hidden print:block px-2.5 pb-2.5 pt-2 border-t border-slate-300 space-y-2 text-xs min-w-0'
                }
              >
                {step.customExpandedContent}

                {!step.hideStandardFormulas && (step.formulaLatex || step.substitutionLatex) && (
                  <div className="rounded-md bg-slate-950/90 border border-slate-800/90 divide-y divide-slate-800/70 overflow-hidden print:bg-slate-50 print:border-slate-300 print:divide-slate-200">
                    {step.formulaLatex && (
                      <div className="px-2 py-1.5 overflow-x-auto">
                        <div className="flex items-center justify-between gap-2 text-[9.5px] uppercase tracking-wider text-slate-400 mb-0.5 print:text-slate-600">
                          <span>{step.formulaLabel ?? '公式 Formula'}</span>
                        </div>
                        <MathBlock latex={step.formulaLatex} className="text-slate-100 text-xs print:text-slate-900" />
                      </div>
                    )}
                    {step.substitutionLatex && (
                      <div className="px-2 py-1.5 overflow-x-auto bg-sky-950/15 print:bg-white">
                        <div className="text-[9.5px] uppercase tracking-wider text-sky-400/80 mb-0.5 print:text-slate-600">
                          代入 Substitution
                        </div>
                        <MathBlock latex={step.substitutionLatex} className="text-sky-200 text-xs print:text-slate-900" />
                      </div>
                    )}
                  </div>
                )}

                {/* Direct 1-Line Clickable Official BD CoP Link */}
                {(step.codeChipUrl || step.extraLinks) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-amber-950/20 border border-amber-500/25 px-2 py-1 text-[10.5px] print:bg-white print:border-slate-300">
                    {step.codeChipUrl ? (
                      <a
                        href={step.codeChipUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-amber-300 hover:text-amber-100 underline underline-offset-2 print:text-slate-900"
                      >
                        <span>{step.codeChipLabel}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 print:hidden" />
                      </a>
                    ) : (
                      <span className="font-medium text-amber-300 print:text-slate-900">{step.codeChipLabel}</span>
                    )}
                    {step.extraLinks}
                  </div>
                )}

                {/* Progressive Disclosure for Notes, Workings & Guards */}
                {step.detailContent && (
                  <details className="rounded border border-slate-800/90 bg-slate-950/50 px-2 py-1 text-[11px] print:border-slate-300 print:bg-white">
                    <summary className="cursor-pointer text-[10.5px] font-medium text-slate-300 hover:text-white select-none print:hidden">
                      詳細推導、適用條件與審計備註 · Notes, Workings &amp; Guards
                    </summary>
                    <div className="mt-1.5 space-y-2 text-[11px] leading-relaxed text-slate-300 break-words print:block print:mt-0 print:text-slate-800">
                      {step.detailContent}
                    </div>
                  </details>
                )}
              </div>
            </div>
          );
        })}

        {afterSteps}

        {codeBaselineFooter && (
          <footer className="pt-1 text-[10px] leading-relaxed text-slate-500 border-t border-slate-800/60 print:text-slate-600 print:border-slate-300">
            {codeBaselineFooter}
          </footer>
        )}
      </div>
    </div>
  );
}
