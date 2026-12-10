import { isSlabShearRelianceHeld } from '../engine/slabShearReliance';
import { SlabShearHoldNotice, SlabShearHoldPrint } from './SlabShearHold';
import { Fragment, lazy, Suspense, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usePrintSheet } from './usePrintSheet';
import { DeferredViewport } from './DeferredViewport';
import { Eye, Activity, Flame } from 'lucide-react';
import { analyzeSlab } from '../engine/slabSolver';
import { useSlabStore } from '../store/useSlabStore';
import { SlabParamSidebar } from './SlabParamSidebar';
import { SlabAnalysisPanel } from './SlabAnalysisPanel';
import { SlabUlsWorkings } from './SlabUlsWorkings';
import { CopDrawer } from './CopDrawer';
import { ConcretePageLinks, derivedFormulaTitle, ProvenanceKey } from './ProvenanceKey';
import { MathBlock } from './MathBlock';
import { CalculationWorkings } from './CalculationWorkings';
import { copPageLabel } from '../data/copPageLabel';
import { readRefinementExample, refinementStep } from '../data/refinementRoute';
import { UI_STRINGS } from '../i18n/translations';
import { scrollElementBelowHeader } from '../utils/scrollBelowHeader';
import type { Language, ViewMode3D } from '../types/structural';
import { invalidSectionGeometry, geometryInputRevision } from '../engine/geometryValidation';
import { BlockedSectionGeometry } from './BlockedSectionGeometry';

const SlabViewport3D = lazy(() =>
  import('./SlabViewport3D').then((m) => ({ default: m.SlabViewport3D }))
);

interface SlabWorkspaceProps {
  lang: Language;
  version: string;
  sha: string;
}

export function SlabWorkspace({ lang, version, sha }: SlabWorkspaceProps) {
  const inputs = useSlabStore(state => state.inputs);
  const blocked = invalidSectionGeometry('slab', inputs);
  if (blocked) return <BlockedSectionGeometry element="slab" inputs={inputs} message={blocked} version={version} sha={sha}
    onRepair={value => useSlabStore.getState().setInput('thicknessMm', value)}
    onReset={() => useSlabStore.getState().applyPreset('commercial_flat_slab')} />;
  return <SolvedSlabWorkspace lang={lang} version={version} sha={sha} />;
}

function SolvedSlabWorkspace({ lang, version, sha }: SlabWorkspaceProps) {
  // Cursor changes belong only to the diagrams and cutting-plane bridge.
  const slabStore = useSlabStore(useShallow((state) => {
    const { hoverPosX: _hover, ...workspace } = state;
    return workspace;
  }));
  const t = UI_STRINGS[lang];
  const slabResult = useMemo(() => analyzeSlab(slabStore.inputs), [slabStore.inputs]);

  useEffect(() => {
    if (window.location.hash.startsWith('#state=')) return;
    const example = readRefinementExample(window.location.search, window.location.hash);
    if (!example) return;
    const frame = requestAnimationFrame(() => {
      const id = refinementStep(example, slabStore.selectedStepId);
      if (id) document.getElementById(`trace-${id}`)?.querySelector('button')?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const viewModes: { id: ViewMode3D; label: string; icon: typeof Eye }[] = [
    { id: 'rebar', label: t.modeRebar, icon: Eye },
    { id: 'deformed', label: t.modeDeformed, icon: Activity },
    { id: 'heatmap', label: t.modeHeatmap, icon: Flame },
  ];

  const refinement = useMemo(() => ({
    stepId: 'slab.load',
    content: <SlabUlsWorkings inputs={slabStore.inputs} result={slabResult} />,
  }), [slabStore.inputs, slabResult]);

  // Native beforeprint synchronously mounts the current result; screen edits skip paper layout.
  const printing = usePrintSheet();
  const printSheet = useMemo(() => !printing ? null : (
      <section className="hidden print:block p-6 bg-white text-slate-900 text-xs">
        <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-base font-bold">
              HKStructViz — Reinforced Concrete Slab Design Calculation Sheet ({slabStore.inputs.slabType.toUpperCase()})
            </h1>
            <p className="text-[11px] text-slate-600">
              Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
            </p>
            <p className="text-[10px] text-slate-600 mt-1 font-mono">
              Panel: {slabStore.inputs.lxM.toFixed(2)}m × {slabStore.inputs.lyM.toFixed(2)}m | h={slabStore.inputs.thicknessMm}mm | Cover=
              {slabStore.inputs.coverMm}mm | C{slabStore.inputs.fcu} | n_ULS={slabResult.nUlsKPa.toFixed(2)} kPa | Rebar X:{' '}
              {slabResult.mainRebarLabelX} | Rebar Y: {slabResult.mainRebarLabelY}
            </p>
          </div>
          <div className="text-right font-mono text-[11px] whitespace-nowrap shrink-0 pl-3">
            <div>Version: v{version} ({sha})</div>
            <div>Date: {new Date().toISOString().slice(0, 10)}</div>
            <div data-testid="slab-print-status">Status: {slabResult.overallStatus.replace('_', ' ')}</div>
          </div>
        </div>

        {slabResult.transferSlab && (
          <div data-testid="transfer-slab-print-scope" className="border border-slate-800 bg-slate-50 p-2.5 mb-3 text-[10px] space-y-1">
            <div className="font-bold">
              Transfer Plate Scope &amp; Dual Punching Summary · 轉換板判定聲明 — Global Verdict: [{slabResult.overallStatus.replace('_', ' ')}] (Local Checks: [{slabResult.transferSlab.localCheckStatus.replace('_', ' ')}])
            </div>
            <div className="font-mono">
              d_bot={slabResult.transferSlab.dBotAvgMm.toFixed(1)} mm · d_top={slabResult.transferSlab.dTopAvgMm.toFixed(1)} mm | Upper v0/v1={slabResult.transferSlab.upperPunching.v0FaceMPa.toFixed(2)}/{slabResult.transferSlab.upperPunching.v1MPa.toFixed(3)} MPa [{slabResult.transferSlab.upperPunching.status}] | Lower ({slabStore.inputs.columnLocation}) v0/v1={slabResult.transferSlab.lowerPunching.v0FaceMPa.toFixed(2)}/{slabResult.transferSlab.lowerPunching.v1MPa.toFixed(3)} MPa [{slabResult.transferSlab.lowerPunching.status}]
              {slabResult.transferSlab.lowerPunching.useExactMomentTransfer ? ` | Mt=${slabResult.transferSlab.lowerPunching.Mt_kNm.toFixed(1)} kNm` : ''}
              {slabResult.transferSlab.openingDeductMm > 0 ? ` | Opening -${slabResult.transferSlab.openingDeductMm.toFixed(1)} mm` : ''}
            </div>
            <div>
              <strong>未評估項目 Unassessed (RSE verification required):</strong> {slabResult.transferSlab.unassessedItems.join('；')}
            </div>
          </div>
        )}

        <ProvenanceKey />
        {slabResult.warnings.map((w, i) => (
          <p key={i} className="text-[10px] mb-1">
            <strong>覆核 · Review:</strong> {w} {slabResult.warningsEn[i]}
          </p>
        ))}

        <table className="w-full border-collapse border border-slate-700 mb-4 text-[10px] font-mono">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-700 p-1 text-left">Design Strip</th>
              <th className="border border-slate-700 p-1 text-right">M (kNm/m)</th>
              <th className="border border-slate-700 p-1 text-right">d (mm)</th>
              <th className="border border-slate-700 p-1 text-right">As,req (mm²/m)</th>
              <th className="border border-slate-700 p-1 text-right">As,prov (mm²/m)</th>
              <th className="border border-slate-700 p-1 text-left">Provided</th>
              <th className="border border-slate-700 p-1 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {slabResult.strips.map((s) => (
              <tr key={s.id}>
                <td className="border border-slate-700 p-1">{s.labelEn}</td>
                <td className="border border-slate-700 p-1 text-right">{s.momentKNmPerM.toFixed(2)}</td>
                <td className="border border-slate-700 p-1 text-right">{s.dEffMm.toFixed(1)}</td>
                <td className="border border-slate-700 p-1 text-right">
                  {Math.max(s.AsReqMm2PerM, s.AsMinMm2PerM).toFixed(0)}
                </td>
                <td className="border border-slate-700 p-1 text-right">{s.AsProvMm2PerM.toFixed(0)}</td>
                <td className="border border-slate-700 p-1">{s.barLabel}</td>
                <td className="border border-slate-700 p-1 text-center font-bold">{s.status}</td>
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
            {slabResult.steps.map((step) => (
              <Fragment key={step.stepId}>
                <tr data-print-step={step.stepId}>
                  <td
                    className="border border-slate-700 p-2 align-top space-y-1"
                    colSpan={refinement.stepId === step.stepId ? 2 : 1}
                  >
                    <div className="font-bold">
                      {step.title} — [{step.status}]
                    </div>
                    {refinement.stepId === step.stepId ? (
                      refinement.content
                    ) : (
                      <>
                        <div>
                          {step.formulaKind && (
                            <div className="text-[10px] font-semibold">{derivedFormulaTitle(step.formulaKind)}</div>
                          )}
                          <MathBlock latex={step.formulaLatex} />
                        </div>
                        <div>
                          <MathBlock latex={step.substitutionLatex} />
                        </div>
                        {step.note && <div className="text-slate-600">{step.note}</div>}
                        {step.noteEn && step.noteEn !== step.note && <div className="text-slate-600">{step.noteEn}</div>}
                      </>
                    )}
                  </td>
                  {refinement.stepId !== step.stepId && (
                    <td className="border border-slate-700 p-2 align-top font-mono text-[10px]">
                      <div className="font-bold">{step.copSource.clause}</div>
                      {step.copSource.equationNo && <div>{step.copSource.equationNo}</div>}
                      {step.copSource.tableOrFigure && <div>{step.copSource.tableOrFigure}</div>}
                      <div>{copPageLabel(step)}</div>
                      <ConcretePageLinks pages={step.sourcePages} />
                    </td>
                  )}
                </tr>
                {refinement.stepId === step.stepId && (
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
  ), [printing, slabStore.inputs, slabResult, version, sha, refinement]);

  // A mode-based gate, independent of utilisation and persisted result status.
  // Unmount all engineering outputs (including local badges and suggested links)
  // rather than leaving apparent safety behind an explanatory warning.
  if (isSlabShearRelianceHeld(slabStore.inputs)) {
    return <>
      <main data-testid="slab-workspace" className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0">
        <div id="slab-inputs-pane">
          <SlabParamSidebar lang={lang} inputs={slabStore.inputs} result={slabResult}
            activePresetId={slabStore.activePresetId} onChange={slabStore.setInput} onApplyPreset={slabStore.applyPreset} />
        </div>
        <section id="slab-results-pane" className="p-3 lg:col-span-2 min-w-0">
          <SlabShearHoldNotice />
          <p className="mt-3 text-sm text-slate-300">僅保留原輸入供修正；KPI、局部判定、配筋建議、3D 與計算書結果已停止顯示。Original inputs remain editable; engineering outputs are not displayed.</p>
        </section>
      </main>
      <SlabShearHoldPrint inputs={slabStore.inputs} version={version} sha={sha} />
    </>;
  }

  return (
    <>
      <main
        data-testid="slab-workspace"
        data-analysis-state="SOLVED" data-input-revision={geometryInputRevision(slabStore.inputs)} data-result-revision={geometryInputRevision(slabStore.inputs)}
        className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0"
      >
        {/* Mobile-only first-screen engineering summary & quick-jump bar (shows verdicts without scrolling or activating 3D) */}
        <section
          data-testid="slab-mobile-summary"
          aria-label="手機首屏結果摘要 Mobile Engineering Summary"
          className="lg:hidden border-b border-slate-800 bg-slate-900/90 px-3 py-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-100 leading-tight">
              {slabResult.transferSlab ? '轉換板 · Transfer Plate (Cl. 5.5 / 6.1.5 / 6.9)' : `樓板 · Slab (${slabStore.inputs.slabType})`}
            </div>
            <span
              data-testid="slab-mobile-verdict"
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-mono font-bold border ${
                slabResult.overallStatus === 'FAIL'
                  ? 'bg-red-500/20 text-red-300 border-red-500/50'
                  : slabResult.overallStatus === 'BLOCKED'
                  ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                  : slabResult.overallStatus === 'NOT_ASSESSED'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                  : slabResult.overallStatus === 'WARN'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
              }`}
            >
              {slabResult.overallStatus.replace('_', ' ')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
            {slabResult.transferSlab ? (
              <>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">下柱面剪 v₀ / v_max</div>
                  <div className={slabResult.transferSlab.lowerPunching.status === 'FAIL' ? 'font-bold text-red-400' : 'font-bold text-sky-300'}>
                    {slabResult.transferSlab.lowerPunching.v0FaceMPa.toFixed(2)} / {slabResult.transferSlab.lowerPunching.vMaxLimitMPa.toFixed(2)} MPa
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">上下 1.5d v₁ / v_c</div>
                  <div className={slabResult.punching.status === 'FAIL' ? 'font-bold text-red-400' : 'font-bold text-amber-200'}>
                    {slabResult.transferSlab.upperPunching.v1MPa.toFixed(2)} / {slabResult.transferSlab.lowerPunching.v1MPa.toFixed(2)} MPa
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">有效深度 d_bot / d_top</div>
                  <div className="font-bold text-slate-200">
                    {slabResult.transferSlab.dBotAvgMm.toFixed(0)} / {slabResult.transferSlab.dTopAvgMm.toFixed(0)} mm
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">3D STM σ_s / f_ce</div>
                  <div className={slabResult.transferSlab.strutUtilRatio > 1 ? 'font-bold text-red-400' : 'font-bold text-emerald-300'}>
                    {slabResult.transferSlab.sigmaStrutMPa.toFixed(2)} / {slabResult.transferSlab.fceStrutMPa.toFixed(1)} MPa
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">主控彎矩 M_max</div>
                  <div className="font-bold text-rose-300">{slabResult.maxMomentKNmPerM.toFixed(1)} kNm/m</div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">抗剪／沖切 v / vc</div>
                  <div className="font-bold text-emerald-300">
                    {slabResult.punching.applicable
                      ? `${(slabResult.punching.perimeters[1]?.vMPa ?? 0).toFixed(2)} / ${slabResult.punching.vcMPa.toFixed(2)} MPa`
                      : `${slabResult.slabShearStressMPa.toFixed(2)} / ${slabResult.slabVcMPa.toFixed(2)} MPa`}
                  </div>
                </div>
              </>
            )}
          </div>
          {slabResult.transferSlab && (
            <p className="text-[11px] text-amber-200/90 leading-snug">
              局部檢核 {slabResult.transferSlab.localCheckStatus.replace('_', ' ')}；整板支承反力、3D STM 節點及 Cl. 5.5 側移未評估，不發全局 PASS。
            </p>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => scrollElementBelowHeader(document.getElementById('slab-inputs-pane'))}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 min-h-[44px] text-xs font-semibold text-slate-200 active:bg-slate-800"
            >
              參數 Inputs
            </button>
            <button
              type="button"
              onClick={() => scrollElementBelowHeader(document.getElementById('slab-results-pane'))}
              className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 min-h-[44px] text-xs font-semibold text-sky-200 active:bg-sky-500/25"
            >
              結果 Results
            </button>
            <button
              type="button"
              onClick={() => {
                const targetId = slabResult.transferSlab ? 'slab.transfer.dual_punching' : 'slab.load';
                slabStore.setSelectedStepId(targetId);
                requestAnimationFrame(() => {
                  scrollElementBelowHeader(document.getElementById(`trace-${targetId}`) ?? document.getElementById('slab-workings-pane'));
                });
              }}
              className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 min-h-[44px] text-xs font-semibold text-amber-200 active:bg-amber-500/25"
            >
              詳算 Workings
            </button>
          </div>
        </section>

        <div id="slab-inputs-pane" data-mobile-section className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
          <SlabParamSidebar
            lang={lang}
            inputs={slabStore.inputs}
            result={slabResult}
            activePresetId={slabStore.activePresetId}
            onChange={slabStore.setInput}
            onApplyPreset={slabStore.applyPreset}
          />
        </div>

        <section id="slab-results-pane" data-mobile-section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
          <a className="self-start text-xs text-sky-300 underline underline-offset-2" href="?example=slab-uls">
            核對自重開／關 · Worked 4 m slab example
          </a>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">主控板帶彎矩 Gov. Flexure (M / Util)</div>
              <div
                className={`font-mono text-sm font-bold ${
                  slabResult.governingStrip.status === 'FAIL'
                    ? 'text-red-400'
                    : slabResult.governingStrip.status === 'WARN'
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                {slabResult.maxMomentKNmPerM.toFixed(1)} kNm/m · {(slabResult.governingStrip.utilRatio * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">
                {slabResult.punching.applicable
                  ? '沖切剪應力 Punching v₁ / vc (1.5d)'
                  : slabResult.waffle.applicable
                  ? '肋梁抗剪 Rib Shear v / vc (Eq. 6.36)'
                  : '樓板線抗剪 Linear Shear v / vc (Eq. 6.35)'}
              </div>
              <div
                className={`font-mono text-sm font-bold ${
                  (slabResult.punching.applicable ? slabResult.punching.status : slabResult.slabShearStatus) === 'FAIL'
                    ? 'text-red-400'
                    : (slabResult.punching.applicable ? slabResult.punching.status : slabResult.slabShearStatus) === 'WARN' ||
                      (slabResult.punching.applicable ? slabResult.punching.status : slabResult.slabShearStatus) === 'NOT_ASSESSED'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {slabResult.punching.applicable
                  ? `${(slabResult.punching.perimeters[1]?.vMPa ?? 0).toFixed(2)} / ${slabResult.punching.vcMPa.toFixed(2)} MPa`
                  : `${slabResult.slabShearStressMPa.toFixed(2)} / ${slabResult.slabVcMPa.toFixed(2)} MPa`}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">撓度跨高比 SLS Deflection l/d</div>
              <div
                className={`font-mono text-sm font-bold ${
                  slabResult.deflection.status === 'FAIL'
                    ? 'text-red-400'
                    : slabResult.deflection.status === 'WARN'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {slabResult.deflection.actualSpanOverD.toFixed(1)} / {slabResult.deflection.allowableSpanOverD.toFixed(1)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">設計裂縫寬度 Crack Width wk (Eq. 7.1)</div>
              <div
                className={`font-mono text-sm font-bold ${
                  slabResult.cracking.status === 'FAIL'
                    ? 'text-red-400'
                    : slabResult.cracking.status === 'WARN'
                    ? 'text-amber-300'
                    : 'text-sky-300'
                }`}
              >
                {slabResult.cracking.wkMm.toFixed(3)} / {slabResult.cracking.wkLimitMm.toFixed(2)} mm
              </div>
            </div>
          </div>

          <nav aria-label="樓板計算步驟 Slab calculation steps" className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="mr-1 text-slate-400">逐步驗算 · Workings</span>
            {(slabResult.transferSlab
              ? [
                  {
                    id: 'slab.transfer.loads_depth',
                    name: `雙深度 d_bot/top = ${slabResult.transferSlab.dBotAvgMm.toFixed(0)}/${slabResult.transferSlab.dTopAvgMm.toFixed(0)} mm`,
                  },
                  {
                    id: 'slab.transfer.dual_punching',
                    name: `雙重沖切 · v₀=${slabResult.transferSlab.lowerPunching.v0FaceMPa.toFixed(2)} · v₁=${slabResult.transferSlab.lowerPunching.v1MPa.toFixed(2)} MPa`,
                  },
                  {
                    id: 'slab.transfer.stm_3d',
                    name: `3D STM · θ=${slabResult.transferSlab.thetaDeg.toFixed(1)}°`,
                  },
                  {
                    id: 'slab.transfer.scope_gate',
                    name: `範圍判定 · ${slabResult.overallStatus.replace('_', ' ')}`,
                  },
                ]
              : [
                  { id: 'slab.load', name: `荷載 ULS = ${slabResult.nUlsKPa.toFixed(2)} kPa` },
                  { id: 'slab.flexure.governing', name: `主控抗彎 M = ${slabResult.maxMomentKNmPerM.toFixed(1)} kNm/m` },
                ]
            ).map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-controls={`trace-${id}`}
                className="rounded border border-slate-700 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 font-medium text-sky-200 hover:border-sky-500 focus-visible:outline-sky-400"
                onClick={() => {
                  slabStore.setSelectedStepId(id);
                  requestAnimationFrame(() => {
                    const card = document.getElementById(`trace-${id}`);
                    scrollElementBelowHeader(card);
                    card?.querySelector('button')?.focus({ preventScroll: true });
                  });
                }}
              >
                {name}
              </button>
            ))}
          </nav>

          {slabResult.transferSlab && (
            <div
              data-testid="transfer-slab-banner"
              className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 font-mono font-bold text-amber-200">
                  TRANSFER PLATE · {slabResult.transferSlab.barLayers}L · Cl. 5.5 &amp; 6.9
                </span>
                <span className="font-mono text-slate-200">
                  d_bot/top={slabResult.transferSlab.dBotAvgMm.toFixed(0)}/{slabResult.transferSlab.dTopAvgMm.toFixed(0)}mm · 下柱({slabStore.inputs.columnLocation}) v₀={slabResult.transferSlab.lowerPunching.v0FaceMPa.toFixed(2)} / v₁={slabResult.transferSlab.lowerPunching.v1MPa.toFixed(2)} MPa
                </span>
                <span className="font-mono text-slate-300">
                  3D STM θ={slabResult.transferSlab.thetaDeg.toFixed(1)}° · σs={slabResult.transferSlab.sigmaStrutMPa.toFixed(2)}/{slabResult.transferSlab.fceStrutMPa.toFixed(1)} MPa
                </span>
                {slabResult.transferSlab.openingDeductMm > 0 && (
                  <span className="font-mono text-rose-300">
                    Fig. 6.14 開孔 -{slabResult.transferSlab.openingDeductMm.toFixed(1)} mm
                  </span>
                )}
              </div>
              <span
                data-testid="transfer-slab-verdict-badge"
                className={`font-mono font-bold px-2 py-0.5 rounded border ${
                  slabResult.transferSlab.status === 'FAIL'
                    ? 'border-red-500/50 bg-red-950/60 text-red-300'
                    : slabResult.transferSlab.status === 'BLOCKED'
                    ? 'border-rose-500/50 bg-rose-950/60 text-rose-200'
                    : 'border-amber-500/50 bg-amber-950/60 text-amber-200'
                }`}
              >
                {slabResult.transferSlab.status === 'NOT_ASSESSED'
                  ? `LOCAL ${slabResult.transferSlab.localCheckStatus} · GLOBAL NOT ASSESSED`
                  : `TP ${slabResult.transferSlab.status}`}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {viewModes.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => slabStore.setViewMode(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                      slabStore.viewMode === m.id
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
              {slabResult.punching.applicable && (
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slabStore.showPunchingCones}
                    onChange={(e) => slabStore.setShowPunchingCones(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  3D 沖切錐體與箍筋 Punching Cones & Links
                </label>
              )}
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={slabStore.showLoadArrows}
                  onChange={(e) => slabStore.setShowLoadArrows(e.target.checked)}
                  className="accent-amber-500"
                />
                {t.toggleLoadArrows}
              </label>
            </div>
          </div>

          <DeferredViewport testId="slab-viewport-slot" className="h-[295px] sm:h-[325px] shrink-0">
            {(visible) => <Suspense
              fallback={
                <div className="flex h-full items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
                  載入 3D 樓板模型中 · Loading 3D Slab Viewport...
                </div>
              }
            >
              <SlabViewportBridge
                visible={visible}
                lang={lang}
                inputs={slabStore.inputs}
                result={slabResult}
                viewMode={slabStore.viewMode}
                showPunchingCones={slabStore.showPunchingCones}
                showLoadArrows={slabStore.showLoadArrows}
              />
            </Suspense>}
          </DeferredViewport>

          <SlabAnalysisPanel
            lang={lang}
            inputs={slabStore.inputs}
            result={slabResult}
          />
        </section>

        <div id="slab-workings-pane" data-mobile-section className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
          <CopDrawer
            lang={lang}
            result={slabResult}
            refinement={refinement}
            selectedStepId={slabStore.selectedStepId}
            onSelectStep={slabStore.setSelectedStepId}
          />
        </div>
      </main>

      {printSheet}
    </>
  );
}

function SlabViewportBridge(props: Omit<React.ComponentProps<typeof SlabViewport3D>, 'hoverPosX'>) {
  const hoverPosX = useSlabStore((state) => state.hoverPosX);
  return <SlabViewport3D {...props} hoverPosX={hoverPosX} />;
}
