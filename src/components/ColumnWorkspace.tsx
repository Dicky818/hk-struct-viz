import { Fragment, lazy, Suspense, useEffect, useMemo } from 'react';
import { Eye, Activity, Flame } from 'lucide-react';
import { analyzeColumn } from '../engine/columnSolver';
import { useColumnStore } from '../store/useColumnStore';
import { ColumnParamSidebar } from './ColumnParamSidebar';
import { ColumnActionWorkings } from './ColumnActionWorkings';
import { CopDrawer } from './CopDrawer';
import { ConcretePageLinks, derivedFormulaTitle, ProvenanceKey } from './ProvenanceKey';
import { MathBlock } from './MathBlock';
import { CalculationWorkings } from './CalculationWorkings';
import { copPageLabel } from '../data/copPageLabel';
import { readRefinementExample, refinementStep } from '../data/refinementRoute';
import { UI_STRINGS } from '../i18n/translations';
import { scrollElementBelowHeader } from '../utils/scrollBelowHeader';
import type { Language, ViewMode3D } from '../types/structural';

const ColumnViewport3D = lazy(() =>
  import('./ColumnViewport3D').then((m) => ({ default: m.ColumnViewport3D }))
);
const InteractionDiagramPanel = lazy(() =>
  import('./InteractionDiagramPanel').then((m) => ({ default: m.InteractionDiagramPanel }))
);

interface ColumnWorkspaceProps {
  lang: Language;
  version: string;
  sha: string;
}

export function ColumnWorkspace({ lang, version, sha }: ColumnWorkspaceProps) {
  const colStore = useColumnStore();
  const t = UI_STRINGS[lang];
  const colResult = useMemo(() => analyzeColumn(colStore.inputs), [colStore.inputs]);

  useEffect(() => {
    if (window.location.hash.startsWith('#state=')) return;
    const example = readRefinementExample(window.location.search, window.location.hash);
    if (!example) return;
    const frame = requestAnimationFrame(() => {
      const id = refinementStep(example, colStore.selectedStepId);
      if (id) scrollElementBelowHeader(document.getElementById(`trace-${id}`)?.querySelector('button') ?? null);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const viewModes: { id: ViewMode3D; label: string; icon: typeof Eye }[] = [
    { id: 'rebar', label: t.modeRebar, icon: Eye },
    { id: 'deformed', label: t.modeDeformed, icon: Activity },
    { id: 'heatmap', label: t.modeHeatmap, icon: Flame },
  ];

  const refinement = !colStore.supportError
    ? {
        stepId: 'col.exact.biaxial',
        content: <ColumnActionWorkings inputs={colStore.inputs} result={colResult} />,
        retainModelFormula: true,
      }
    : undefined;

  return (
    <>
      <main
        data-testid="column-workspace"
        className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0"
      >
        <div className="lg:h-full lg:min-h-0 lg:overflow-hidden">
          <ColumnParamSidebar
            lang={lang}
            inputs={colStore.inputs}
            result={colResult}
            activePreset={colStore.activePreset}
            onChange={colStore.updateInput}
            onApplyPreset={colStore.applyPreset}
            onSelectLoadCase={colStore.setActiveLoadCase}
            onUpdateLoadCase={colStore.updateLoadCase}
            onAddLoadCase={colStore.addLoadCase}
            onRemoveLoadCase={colStore.removeLoadCase}
          />
        </div>

        {colStore.supportError ? (
          <section role="alert" className="lg:col-span-2 p-6 text-red-200">
            <h2 className="font-bold">
              {lang === 'en'
                ? 'Column analysis blocked — unsupported end conditions'
                : '柱分析已封鎖 — 支承條件不適用'}
            </h2>
            <p className="mt-2">{colStore.supportError}</p>
            <p className="mt-2 text-sm">
              {lang === 'en'
                ? 'The attempted state was rejected. No capacity, PASS result or calculation sheet is available for it. Previous valid inputs remain in the sidebar; select a valid setting or preset to resume.'
                : '已拒絕所選／匯入狀態。此狀態不提供承載力、PASS 結果或計算表。側欄保留上次有效輸入；請選擇有效設定或預設以繼續。'}
            </p>
          </section>
        ) : (
          <>
            <section className="flex flex-col gap-2.5 p-3 lg:h-full lg:min-h-0 lg:overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a className="text-xs text-sky-300 underline underline-offset-2" href="?example=column-actions">
                  核對同截面作用力 · Worked N–Mx–My example
                </a>
                {colResult.governingShearCaseResult &&
                  colResult.governingFlexureCaseResult &&
                  colResult.governingShearCaseResult.caseId !== colResult.governingFlexureCaseResult.caseId && (
                    <span className="rounded border border-amber-500/40 bg-amber-950/30 px-2 py-0.5 text-[10px] text-amber-200 font-mono">
                      抗彎主控 Flexure: {colResult.governingFlexureCaseResult.caseId} · 抗剪主控 Shear:{' '}
                      {colResult.governingShearCaseResult.caseId} ({colResult.governingShearCaseResult.shear.status})
                    </span>
                  )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                  <div className="text-[10px] text-slate-400">
                    {colStore.inputs.shape === 'circular'
                      ? '數值模型 / 同方向檢核 DCR'
                      : '數值模型 / BD 簡化 DCR'}
                  </div>
                  <div
                    className={`font-mono text-sm font-bold ${
                      colResult.governingCaseResult.dcrExact > 1
                        ? 'text-red-400'
                        : colResult.governingCaseResult.dcrExact > 0.9
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {(colResult.governingCaseResult.dcrExact * 100).toFixed(1)}% /{' '}
                    {(colResult.governingCaseResult.dcrSimplified * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                  <div className="text-[10px] text-slate-400">
                    最高軸壓比 Axial Ratio N/(Ag·fcu)
                  </div>
                  <div
                    className={`font-mono text-sm font-bold ${
                      colResult.detailing.axialRatioLimitOk ? 'text-sky-300' : 'text-amber-400'
                    }`}
                  >
                    {colResult.detailing.maxAxialRatio.toFixed(3)} · lcr={colResult.detailing.lcrGoverningMm.toFixed(0)}mm
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                  <div className="text-[10px] text-slate-400">
                    長細比 Slenderness le/h · le/b
                  </div>
                  <div
                    className={`font-mono text-sm font-bold ${
                      colResult.activeCaseResult.slendernessOverMax
                        ? 'text-red-400'
                        : colResult.activeCaseResult.isSlender
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {colResult.activeCaseResult.slenderRatioX.toFixed(1)} /{' '}
                    {colResult.activeCaseResult.slenderRatioY.toFixed(1)} (
                    {colResult.activeCaseResult.isSlender ? 'SLENDER' : 'SHORT'})
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                  <div className="text-[10px] text-slate-400">
                    配筋率與箍筋 Rebar ρ & Links
                  </div>
                  <div
                    className={`font-mono text-xs sm:text-sm font-bold ${
                      colResult.detailing.rhoOk && colResult.detailing.linkDiaOk
                        ? 'text-sky-300'
                        : 'text-red-400'
                    }`}
                  >
                    {colResult.rhoPct.toFixed(2)}% · {colResult.barSummaryLabel}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {viewModes.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => colStore.setViewMode3D(m.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                          colStore.viewMode3D === m.id
                            ? 'bg-sky-600 border-sky-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {m.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={colStore.showSectionOverlay}
                      onChange={colStore.toggleSectionOverlay}
                      className="accent-amber-500"
                    />
                    即時截面與中性軸 Section & NA
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={colStore.showLoadArrows}
                      onChange={colStore.toggleLoadArrows}
                      className="accent-amber-500"
                    />
                    {t.toggleLoadArrows}
                  </label>
                </div>
              </div>

              <div className="h-[295px] sm:h-[325px] shrink-0">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
                      載入 3D 柱模型中 · Loading 3D Column Viewport...
                    </div>
                  }
                >
                  <ColumnViewport3D
                    lang={lang}
                    inputs={colStore.inputs}
                    result={colResult}
                    viewMode={colStore.viewMode3D}
                    showLoadArrows={colStore.showLoadArrows}
                    showSectionOverlay={colStore.showSectionOverlay}
                  />
                </Suspense>
              </div>

              <Suspense
                fallback={
                  <div className="flex h-48 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
                    載入雙向互制圖表中 · Loading Interaction Diagrams...
                  </div>
                }
              >
                <InteractionDiagramPanel
                  lang={lang}
                  inputs={colStore.inputs}
                  result={colResult}
                  activeTab={colStore.diagramTab}
                  onChangeTab={colStore.setDiagramTab}
                  onSelectLoadCase={colStore.setActiveLoadCase}
                />
              </Suspense>
            </section>

            <div className="lg:h-full lg:min-h-0 lg:overflow-hidden">
              <CopDrawer
                lang={lang}
                result={colResult}
                refinement={refinement}
                selectedStepId={colStore.selectedStepId}
                onSelectStep={colStore.setSelectedStepId}
              />
            </div>
          </>
        )}
      </main>

      {/* Print-Only A4 BD-Style Column Calculation Sheet */}
      {colStore.supportError ? (
        <section className="hidden print:block p-6 bg-white text-red-900">
          <h1>Column analysis BLOCKED — no capacity / PASS result</h1>
          <p>{colStore.supportError}</p>
          <p>
            Cl. 6.2.1.1(e), Tables 6.11/6.12, printed p. 77. Correct the end conditions before producing a calculation sheet.
          </p>
        </section>
      ) : (
        <section className="hidden print:block p-6 bg-white text-slate-900 text-xs">
          <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
            <div>
              <h1 className="text-base font-bold">
                HKStructViz — Reinforced Concrete Column Design Calculation Sheet (Biaxial & Multi-Load-Case)
              </h1>
              <p className="text-[11px] text-slate-600">
                Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
              </p>
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Section:{' '}
                {colStore.inputs.shape === 'circular'
                  ? `Circular Ø${colStore.inputs.diameterMm} mm`
                  : `Rectangular ${colStore.inputs.widthMm}×${colStore.inputs.depthMm} mm`}{' '}
                | L₀={colStore.inputs.clearHeightM.toFixed(2)}m ({colStore.inputs.bracing}) | C{colStore.inputs.fcu} | Rebar:{' '}
                {colResult.barSummaryLabel} (Asc={colResult.Asc_mm2.toFixed(0)} mm², ρ={colResult.rhoPct.toFixed(2)}%) | Links:{' '}
                {colResult.linkSummaryLabel}
              </p>
            </div>
            <div className="text-right font-mono text-[11px]">
              <div>Version: v{version} ({sha})</div>
              <div>Date: {new Date().toISOString().slice(0, 10)}</div>
              <div>Status: {colResult.overallStatus}</div>
            </div>
          </div>

          <ProvenanceKey />
          {colResult.warnings.map((w, i) => (
            <p key={i} className="text-[10px] mb-1">
              <strong>覆核 · Review:</strong> {w} {colResult.warningsEn[i]}
            </p>
          ))}

          <table className="w-full border-collapse border border-slate-700 mb-4 text-[10px] font-mono">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-700 p-1 text-left">
                  工況設計值 · Case design demands (not a station record)
                </th>
                <th className="border border-slate-700 p-1 text-right">N (kN)</th>
                <th className="border border-slate-700 p-1 text-right">Mdx (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">Mdy (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">N/(Ag·fcu)</th>
                <th className="border border-slate-700 p-1 text-right">Section-model DCR</th>
                <th className="border border-slate-700 p-1 text-right">
                  {colStore.inputs.shape === 'circular' ? 'Same directional model' : 'BD Simplified'}
                </th>
                <th className="border border-slate-700 p-1 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {colResult.caseResults
                .filter((c) => c.enabled)
                .map((c) => (
                  <tr key={c.caseId}>
                    <td className="border border-slate-700 p-1">{c.caseName}</td>
                    <td className="border border-slate-700 p-1 text-right">{c.N_kN.toFixed(1)}</td>
                    <td className="border border-slate-700 p-1 text-right">{c.Mdx_kNm.toFixed(1)}</td>
                    <td className="border border-slate-700 p-1 text-right">{c.Mdy_kNm.toFixed(1)}</td>
                    <td className="border border-slate-700 p-1 text-right">{c.axialRatio.toFixed(3)}</td>
                    <td className="border border-slate-700 p-1 text-right">{(c.dcrExact * 100).toFixed(1)}%</td>
                    <td className="border border-slate-700 p-1 text-right">{(c.dcrSimplified * 100).toFixed(1)}%</td>
                    <td className="border border-slate-700 p-1 text-center font-bold">{c.status}</td>
                  </tr>
                ))}
            </tbody>
          </table>

          <table className="w-full border-collapse border border-slate-700 mb-4 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-700 p-1.5 text-left w-[70%]">
                  Calculation Steps & Numerical Substitution
                </th>
                <th className="border border-slate-700 p-1.5 text-left w-[30%]">
                  HK BD CoP Reference
                </th>
              </tr>
            </thead>
            <tbody>
              {colResult.steps.map((step) => (
                <Fragment key={step.stepId}>
                  <tr data-print-step={step.stepId}>
                    <td
                      className="border border-slate-700 p-2 align-top space-y-1"
                      colSpan={refinement?.stepId === step.stepId ? 2 : 1}
                    >
                      <div className="font-bold">
                        {step.title} — [{step.status}]
                      </div>
                      {refinement?.stepId === step.stepId && (
                        <ColumnActionWorkings inputs={colStore.inputs} result={colResult} print />
                      )}
                      <div>
                        {step.formulaKind && (
                          <div className="text-[10px] font-semibold">{derivedFormulaTitle(step.formulaKind)}</div>
                        )}
                        <MathBlock latex={step.formulaLatex} />
                      </div>
                      <div>
                        <MathBlock latex={step.substitutionLatex} />
                      </div>
                      {refinement?.stepId !== step.stepId && step.note && <div className="text-slate-600">{step.note}</div>}
                      {refinement?.stepId !== step.stepId && step.noteEn && step.noteEn !== step.note && (
                        <div className="text-slate-600">{step.noteEn}</div>
                      )}
                    </td>
                    {refinement?.stepId !== step.stepId && (
                      <td className="border border-slate-700 p-2 align-top font-mono text-[10px]">
                        <div className="font-bold">{step.copSource.clause}</div>
                        {step.copSource.equationNo && <div>{step.copSource.equationNo}</div>}
                        {step.copSource.tableOrFigure && <div>{step.copSource.tableOrFigure}</div>}
                        <div>{copPageLabel(step)}</div>
                        <ConcretePageLinks pages={step.sourcePages} />
                      </td>
                    )}
                  </tr>
                  {refinement?.stepId === step.stepId && (
                    <tr>
                      <td colSpan={2} className="border border-slate-700 p-2 text-[10px]">
                        <strong>{step.copSource.codeTitle}</strong> · {step.copSource.clause} ·{' '}
                        {step.copSource.tableOrFigure} · p. {step.copSource.pdfPage}
                        <ConcretePageLinks pages={step.sourcePages} />
                        {step.note && <div>{step.note}</div>}
                        {step.noteEn && step.noteEn !== step.note && <div>{step.noteEn}</div>}
                      </td>
                    </tr>
                  )}
                  {step.workingGroups?.map((g, i) => (
                    <tr key={g.id} data-print-working={g.id}>
                      <td colSpan={2} className="border border-slate-700 p-2">
                        <CalculationWorkings groups={[g]} startIndex={i} />
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>

          <p className="text-[10px] text-slate-600 border-t border-slate-400 pt-2">
            Disclaimer: Design aid only. Statutory responsibility under the Buildings Ordinance (Cap. 123) remains with the Registered Structural Engineer (RSE).
          </p>
        </section>
      )}
    </>
  );
}
