import { Fragment, lazy, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usePrintSheet } from './usePrintSheet';
import { DeferredViewport } from './DeferredViewport';
import { Eye, Activity, Flame } from 'lucide-react';
import { analyzeBeam } from '../engine/beamSolver';
import {
  estimateBeamSlsMomentKNm,
  evaluateBeamDetailingAndServiceability,
} from '../engine/hkcpDetailing';
import { rebindBeamDisplaySection, useBeamStore } from '../store/useBeamStore';
import { ParamSidebar } from './ParamSidebar';
import { BeamSectionPrint } from './BeamSectionPrint';
import { ForceDiagrams } from './ForceDiagrams';
import { CopDrawer } from './CopDrawer';
import {
  BeamDepthSources,
  BeamWeightSources,
  ConcretePageLinks,
  derivedFormulaTitle,
  ProvenanceKey,
} from './ProvenanceKey';
import { MathBlock } from './MathBlock';
import { CalculationWorkings } from './CalculationWorkings';
import { BeamUlsValueDerivation } from './BeamUlsFactors';
import { BeamUlsOverview } from './BeamUlsOverview';
import { copPageLabel } from '../data/copPageLabel';
import { readRefinementExample, refinementStep } from '../data/refinementRoute';
import { UI_STRINGS } from '../i18n/translations';
import { scrollElementBelowHeader } from '../utils/scrollBelowHeader';
import type { Language, ViewMode3D } from '../types/structural';
import { invalidSectionGeometry, geometryInputRevision } from '../engine/geometryValidation';
import { BlockedSectionGeometry } from './BlockedSectionGeometry';

const BeamViewport3D = lazy(() =>
  import('./BeamViewport3D').then((m) => ({ default: m.BeamViewport3D }))
);

interface BeamWorkspaceProps {
  lang: Language;
  version: string;
  sha: string;
}

export function BeamWorkspace({ lang, version, sha }: BeamWorkspaceProps) {
  const inputs = useBeamStore(state => state.inputs);
  const blocked = invalidSectionGeometry('beam', inputs);
  if (blocked) return <BlockedSectionGeometry element="beam" inputs={inputs} message={blocked} version={version} sha={sha}
    onRepair={value => useBeamStore.getState().updateInput('depthMm', value)}
    onReset={() => useBeamStore.getState().applyPreset('residential')} />;
  return <SolvedBeamWorkspace lang={lang} version={version} sha={sha} />;
}

function SolvedBeamWorkspace({ lang, version, sha }: BeamWorkspaceProps) {
  // Cursor changes belong only to the diagrams and cutting-plane bridge.
  const beamStore = useBeamStore(useShallow((state) => {
    const { hoverX: _hover, selectedSection: _section, ...workspace } = state;
    return workspace;
  }));
  const t = UI_STRINGS[lang];
  const beamResult = useMemo(() => analyzeBeam(beamStore.inputs), [beamStore.inputs]);
  const detailingBundle = useMemo(() => {
    const momentSlsKNm = estimateBeamSlsMomentKNm({
      governingMomentKNm: beamResult.governingMoment_kNm,
      includeSelfWeight: beamStore.inputs.includeSelfWeight,
      selfWeightKNm: beamResult.selfWeight_kNm,
      gkExtra: beamStore.inputs.gkExtra,
      qk: beamStore.inputs.qk,
      tdlGkPeak: beamStore.inputs.tdlGkPeak,
      tdlQkPeak: beamStore.inputs.tdlQkPeak,
      pointLoadGk: beamStore.inputs.pointLoadGk,
      pointLoadQk: beamStore.inputs.pointLoadQk,
      totalLengthM: beamResult.totalLengthM,
    });
    return evaluateBeamDetailingAndServiceability({
      bwMm: beamStore.inputs.widthMm,
      hMm: beamStore.inputs.depthMm,
      dMm: beamResult.d_mm,
      coverMm: beamStore.inputs.coverMm,
      linkDiaMm: beamStore.inputs.linkDia,
      mainBarDiaMm: beamStore.inputs.mainBarDia,
      barCount: beamResult.flexure.barCount,
      asProvMm2: beamResult.flexure.As_prov_mm2,
      fcu: beamStore.inputs.fcu,
      steelGrade: beamStore.inputs.mainSteelGrade,
      momentSlsKNm,
      exposure: beamStore.inputs.exposureCondition,
      lapCondition: beamStore.inputs.lapCondition,
    });
  }, [beamStore.inputs, beamResult]);
  const enrichedBeamResult = useMemo(
    () => ({
      ...beamResult,
      steps: [...beamResult.steps, ...detailingBundle.steps],
    }),
    [beamResult, detailingBundle]
  );
  useLayoutEffect(() => { rebindBeamDisplaySection(beamResult); }, [beamResult]);

  useEffect(() => {
    if (window.location.hash.startsWith('#state=')) return;
    const example = readRefinementExample(window.location.search, window.location.hash);
    if (!example && new URLSearchParams(window.location.search).get('example') !== 'beam-workings') return;
    const frame = requestAnimationFrame(() => {
      const id = refinementStep(example, useBeamStore.getState().selectedStepId);
      if (id) scrollElementBelowHeader(document.getElementById(`trace-${id}`)?.querySelector('button') ?? null);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const viewModes: { id: ViewMode3D; label: string; icon: typeof Eye }[] = [
    { id: 'rebar', label: t.modeRebar, icon: Eye },
    { id: 'deformed', label: t.modeDeformed, icon: Activity },
    { id: 'heatmap', label: t.modeHeatmap, icon: Flame },
  ];

  // Native beforeprint synchronously mounts the current result; screen edits skip paper layout.
  const printing = usePrintSheet();
  const printSheet = useMemo(() => !printing ? null : (
      <section className="hidden print:block p-6 bg-white text-slate-900 text-xs">
        <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-base font-bold">
              HKStructViz — Reinforced Concrete Beam Design Calculation Sheet
            </h1>
            <p className="text-[11px] text-slate-600">
              Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
            </p>
            <p className="text-[10px] text-slate-600 mt-1 font-mono">
              Section: {beamResult.sectionType.toUpperCase()} bw={beamStore.inputs.widthMm}×h={beamStore.inputs.depthMm} mm
              {beamResult.sectionType !== 'rectangular'
                ? ` (beff=${beamResult.effectiveFlangeWidthMm.toFixed(0)}×hf=${beamResult.flangeThicknessMm} mm)`
                : ''}{' '}
              | Supports: {beamResult.leftSupport.toUpperCase()}–{beamResult.rightSupport.toUpperCase()} | Spans: [
              {beamResult.spanLengthsM.map((s) => `${s.toFixed(2)}m`).join(' + ')}] | C{beamStore.inputs.fcu} | Main: Grade{' '}
              {beamStore.inputs.mainSteelGrade} ({beamResult.flexure.mainBarLabel}) | Links: Grade {beamStore.inputs.linkSteelGrade} (
              {beamResult.shear.linkLabel})
            </p>
            {beamResult.sectionType !== 'rectangular' && (
              <p data-testid="beam-self-weight-print-summary" className="text-[10px] text-slate-600 mt-1">
                設計有效翼緣 Design beff = {beamResult.effectiveFlangeWidthMm.toFixed(0)} mm (design / 3D only).{' '}
                自重採用總寬 Self-weight total width incl. web = {beamResult.selfWeightFlangeWidthMm.toFixed(0)} mm;{' '}
                A_sw = {beamResult.selfWeightAreaMm2.toFixed(0)} mm²; sw = {beamResult.selfWeight_kNm.toFixed(2)} kN/m (
                {beamStore.inputs.includeSelfWeight ? '已加入 Gk / included' : '未加入 / disabled'}).{' '}
                {beamResult.selfWeightWidthAssumed
                  ? '實際寬未提供／無效：暫用 beff，非實際幾何。Actual width missing / invalid: provisional legacy beff fallback, not actual geometry.'
                  : '自重寬獨立輸入；採用值見上。Self-weight width separately entered; engine-used value shown above.'}{' '}
                勿重複計入 Gk／TDL 已包含的板自重。Do not duplicate slab self-weight already included in Gk / TDL.
              </p>
            )}
          </div>
          <div className="text-right font-mono text-[11px] whitespace-nowrap shrink-0 pl-3">
            <div>Version: v{version} ({sha})</div>
            <div>Date: {new Date().toISOString().slice(0, 10)}</div>
            <div data-testid="beam-print-status">Status: {beamResult.overallStatus.replace('_', ' ')}</div>
          </div>
        </div>

        <BeamSectionPrint result={beamResult} />

        {beamResult.transferBeam && (
          <div data-testid="transfer-beam-print-scope" className="border border-slate-800 bg-slate-50 p-2.5 mb-3 text-[10px] space-y-1">
            <div className="font-bold">
              Transfer Beam Scope &amp; Governing Cases · 轉換梁判定聲明 — Global Verdict: [{beamResult.overallStatus.replace('_', ' ')}] (Local Checks: [{beamResult.transferBeam.localCheckStatus.replace('_', ' ')}])
            </div>
            <div className="font-mono">
              Governing STM Case(s): top={beamResult.transferBeam.governingCaseIds.topBearing}, strut={beamResult.transferBeam.governingCaseIds.strut}, sup={beamResult.transferBeam.governingCaseIds.supBearing}, tie={beamResult.transferBeam.governingCaseIds.tie} | Governing Strut Side: {beamResult.transferBeam.governingStrutSide.toUpperCase()} (σ_s={beamResult.transferBeam.sigmaStrutMPa.toFixed(2)}/{beamResult.transferBeam.fceStrutMPa.toFixed(2)} MPa) | Bearing Top={beamResult.transferBeam.sigmaNodeTopCCC_MPa.toFixed(2)}/{beamResult.transferBeam.fcbBedded_MPa.toFixed(2)} MPa
            </div>
            <div>
              <strong>未評估項目 Unassessed (RSE verification required):</strong> {beamResult.transferBeam.unassessedItems.join('；')}
            </div>
          </div>
        )}

        <ProvenanceKey />
        {beamResult.warnings.map((w, i) => (
          <p key={i} className="text-[10px] mb-1">
            <strong>覆核 · Review:</strong> {w} {beamResult.warningsEn[i]}
          </p>
        ))}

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
            {enrichedBeamResult.steps.map((step) => (
              <Fragment key={step.stepId}>
                <tr data-print-step={step.stepId}>
                  <td className="border border-slate-700 p-2 align-top space-y-1">
                    <div className="font-bold">
                      {step.title} — [{step.status}]
                    </div>
                    {step.stepId === 'beam.load.uls' ? (
                      <BeamUlsOverview result={beamResult} step={step} />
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
                  <td className="border border-slate-700 p-2 align-top font-mono text-[10px]">
                    <div className="font-bold">{step.copSource.clause}</div>
                    {step.copSource.equationNo && <div>{step.copSource.equationNo}</div>}
                    {step.copSource.tableOrFigure && <div>{step.copSource.tableOrFigure}</div>}
                    <div>{copPageLabel(step)}</div>
                    {step.stepId === 'beam.geometry.depth' ? (
                      <BeamDepthSources />
                    ) : (
                      <ConcretePageLinks pages={step.sourcePages} />
                    )}
                    {step.stepId === 'beam.load.uls' && <BeamWeightSources />}
                  </td>
                </tr>
                {step.stepId === 'beam.load.uls' && (
                  <>
                    <tr data-print-uls-derivation>
                      <td colSpan={2} className="border border-slate-700 p-2">
                        <BeamUlsValueDerivation result={beamResult} />
                      </td>
                    </tr>
                    <tr data-print-uls-weight>
                      <td colSpan={2} className="border border-slate-700 p-2">
                        <strong>截面及自重計算 · Section area &amp; self-weight</strong>
                        <div>
                          <MathBlock latex={step.substitutionLatex} />
                        </div>
                        <p>{step.note}</p>
                        <p>{step.noteEn}</p>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-slate-700 p-2">
                        <strong>彎矩、剪力及包絡驗算 · Moment, shear &amp; envelope workings</strong>
                        <div>
                          {step.symbol} = {step.value}
                        </div>
                      </td>
                    </tr>
                  </>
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
  ), [printing, beamStore.inputs, beamResult, enrichedBeamResult, version, sha]);

  return (
    <>
      <main
        data-testid="beam-workspace"
        data-analysis-state="SOLVED" data-input-revision={geometryInputRevision(beamStore.inputs)} data-result-revision={geometryInputRevision(beamStore.inputs)}
        className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[315px_1fr_360px] xl:grid-cols-[335px_1fr_400px] min-h-0"
      >
        {/* Mobile-only first-screen engineering summary & quick-jump bar (shows verdicts without scrolling or activating 3D) */}
        <section
          data-testid="beam-mobile-summary"
          aria-label="手機首屏結果摘要 Mobile Engineering Summary"
          className="lg:hidden border-b border-slate-800 bg-slate-900/90 px-3 py-2.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-100 leading-tight">
              {beamResult.transferBeam ? '轉換梁 · Transfer Beam (Cl. 5.5 / 6.9)' : '鋼筋混凝土梁 · RC Beam'}
            </div>
            <span
              data-testid="beam-mobile-verdict"
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-mono font-bold border ${
                beamResult.overallStatus === 'FAIL'
                  ? 'bg-red-500/20 text-red-300 border-red-500/50'
                  : beamResult.overallStatus === 'BLOCKED'
                  ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                  : beamResult.overallStatus === 'NOT_ASSESSED'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                  : beamResult.overallStatus === 'WARN'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
              }`}
            >
              {beamResult.overallStatus.replace('_', ' ')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
            <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
              <div className="text-[10px] text-slate-400">主控彎矩 M_gov</div>
              <div className="font-bold text-rose-300">{beamResult.governingMoment_kNm.toFixed(1)} kNm</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
              <div className="text-[10px] text-slate-400">
                {beamResult.transferBeam ? '上柱承壓 σ_bear / f_cb' : '配筋 As,req / prov'}
              </div>
              <div className="font-bold text-sky-300">
                {beamResult.transferBeam
                  ? `${beamResult.transferBeam.sigmaNodeTopCCC_MPa.toFixed(2)} / ${beamResult.transferBeam.fcbBedded_MPa.toFixed(1)} MPa`
                  : `${beamResult.flexure.As_req_mm2.toFixed(0)} / ${beamResult.flexure.As_prov_mm2.toFixed(0)} mm²`}
              </div>
            </div>
            {beamResult.transferBeam && (
              <>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">
                    斜壓桿 ({beamResult.transferBeam.governingStrutSide === 'left' ? '左 L' : '右 R'}) σ_s / f_ce
                  </div>
                  <div className={beamResult.transferBeam.strutUtilRatio > 1 ? 'font-bold text-red-400' : 'font-bold text-emerald-300'}>
                    {beamResult.transferBeam.sigmaStrutMPa.toFixed(2)} / {beamResult.transferBeam.fceStrutMPa.toFixed(1)} MPa
                  </div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-400">主控工況 Gov. Case</div>
                  <div className="font-bold text-amber-200 truncate">
                    {Array.from(new Set(Object.values(beamResult.transferBeam.governingCaseIds))).join(', ')}
                  </div>
                </div>
              </>
            )}
          </div>
          {beamResult.transferBeam && (
            <p className="text-[11px] text-amber-200/90 leading-snug">
              局部檢核 {beamResult.transferBeam.localCheckStatus.replace('_', ' ')}；節點詳圖／錨固／Cl. 5.5 側移未評估，不發全局 PASS。
            </p>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => scrollElementBelowHeader(document.getElementById('beam-inputs-pane'))}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 min-h-[44px] text-xs font-semibold text-slate-200 active:bg-slate-800"
            >
              參數 Inputs
            </button>
            <button
              type="button"
              onClick={() => scrollElementBelowHeader(document.getElementById('beam-results-pane'))}
              className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 min-h-[44px] text-xs font-semibold text-sky-200 active:bg-sky-500/25"
            >
              結果 Results
            </button>
            <button
              type="button"
              onClick={() => {
                const targetId = beamResult.transferBeam ? 'beam.transfer.stm_strut_nodes' : 'beam.load.uls';
                beamStore.setSelectedStepId(targetId);
                requestAnimationFrame(() => {
                  scrollElementBelowHeader(document.getElementById(`trace-${targetId}`) ?? document.getElementById('beam-workings-pane'));
                });
              }}
              className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 min-h-[44px] text-xs font-semibold text-amber-200 active:bg-amber-500/25"
            >
              詳算 Workings
            </button>
          </div>
        </section>

        <div id="beam-inputs-pane" data-mobile-section className="lg:h-full lg:min-h-0 lg:overflow-hidden">
          <ParamSidebar
            lang={lang}
            inputs={beamStore.inputs}
            result={beamResult}
            detailing={detailingBundle}
            activePreset={beamStore.activePreset}
            onChange={beamStore.updateInput}
            onUpdateSpanLength={beamStore.updateSpanLength}
            onSelectLoadCase={beamStore.setActiveLoadCaseId}
            onUpdateLoadCase={beamStore.updateLoadCase}
            onAddLoadCase={beamStore.addLoadCase}
            onRemoveLoadCase={beamStore.removeLoadCase}
            onApplyPreset={beamStore.applyPreset}
          />
        </div>

        <section id="beam-results-pane" data-mobile-section className="flex flex-col gap-2.5 p-3 lg:h-full lg:min-h-0 lg:overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">{t.kpiMoment}</div>
              <div className="font-mono text-sm font-bold text-rose-300">
                {beamResult.governingMoment_kNm.toFixed(2)} / {beamResult.flexure.Mu_cap_kNm.toFixed(1)} kNm
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">{t.kpiAsReqProv}</div>
              <div
                className={`font-mono text-xs sm:text-sm font-bold ${
                  beamResult.flexure.asProvOk ? 'text-sky-300' : 'text-red-400'
                }`}
              >
                {beamResult.flexure.As_req_mm2.toFixed(0)} / {beamResult.flexure.As_prov_mm2.toFixed(0)} mm² (
                {beamResult.flexure.mainBarLabel})
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">{t.kpiShearLinks}</div>
              <div
                className={`font-mono text-sm font-bold ${
                  beamResult.shear.status === 'FAIL_WEB_CRUSHING' ? 'text-red-400' : 'text-emerald-300'
                }`}
              >
                {beamResult.shear.linkLabel} · {beamStore.inputs.linkSteelGrade}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">{t.kpiDeflection}</div>
              <div
                className={`font-mono text-sm font-bold ${
                  beamResult.deflection.pass ? 'text-emerald-300' : 'text-red-400'
                }`}
              >
                {beamResult.deflection.actualRatio.toFixed(2)} / {beamResult.deflection.allowableRatio.toFixed(2)}
              </div>
            </div>
          </div>

          <nav aria-label="梁計算步驟 Beam calculation steps" className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="mr-1 text-slate-400">逐步驗算 · Workings</span>
            {[
              { id: 'beam.geometry.depth', name: `有效深度 · d = ${Number(beamResult.d_mm.toFixed(2))} mm` },
              { id: 'beam.load.uls', name: '荷載及內力 · UDL / M / V' },
              ...(beamResult.sectionType === 'rectangular'
                ? []
                : [{ id: 'beam.flange.beff', name: `翼緣 · b_eff = ${Number(beamResult.effectiveFlangeWidthMm.toFixed(2))} mm` }]),
              {
                id: 'beam.sls.crack',
                name: `裂縫 · w_k = ${detailingBundle.crack.valid ? detailingBundle.crack.crackWidthMm.toFixed(2) : 'N/A'} mm`,
              },
              ...(beamResult.transferBeam
                ? [
                    {
                      id: 'beam.transfer.stm_strut_nodes',
                      name: `壓拉桿 STM (${beamResult.transferBeam.governingStrutSide === 'left' ? 'L' : 'R'}) · σs=${beamResult.transferBeam.sigmaStrutMPa.toFixed(1)}/${beamResult.transferBeam.fceStrutMPa.toFixed(1)} MPa`,
                    },
                    {
                      id: 'beam.transfer.stm_tie_web',
                      name: `底拉桿 As,tie=${beamResult.transferBeam.As_tie_req_mm2.toFixed(0)} mm² · ρweb=${beamResult.transferBeam.webRhoProvidedPct.toFixed(2)}%`,
                    },
                    {
                      id: 'beam.transfer.scope_gate',
                      name: `範圍判定 · ${beamResult.overallStatus.replace('_', ' ')}`,
                    },
                  ]
                : []),
            ].map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-controls={`trace-${id}`}
                className="rounded border border-slate-700 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 font-medium text-sky-200 hover:border-sky-500 focus-visible:outline-sky-400"
                onClick={() => {
                  beamStore.setSelectedStepId(id);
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

          {beamResult.transferBeam && (
            <div
              data-testid="transfer-beam-banner"
              className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 font-mono font-bold text-amber-200">
                  {beamResult.transferBeam.isDeepBeamCl5211 ? 'TRANSFER BEAM · DEEP STM (Cl. 5.2.1.1 / 6.9)' : 'TRANSFER BEAM · D-REGION STM'}
                </span>
                <span className="font-mono text-slate-200">
                  L/h = {beamResult.transferBeam.spanOverH.toFixed(2)} · Gov: {Array.from(new Set(Object.values(beamResult.transferBeam.governingCaseIds))).join(', ')}
                </span>
                <span className="font-mono text-slate-300">
                  上柱承壓 {beamResult.transferBeam.sigmaNodeTopCCC_MPa.toFixed(2)}/{beamResult.transferBeam.fcbBedded_MPa.toFixed(1)} MPa · 斜壓桿({beamResult.transferBeam.governingStrutSide === 'left' ? 'L' : 'R'}) {beamResult.transferBeam.sigmaStrutMPa.toFixed(2)}/{beamResult.transferBeam.fceStrutMPa.toFixed(1)} MPa
                </span>
                <span className="font-mono text-slate-400">
                  Cl. 5.5(g) Δ≤{beamResult.transferBeam.lateralDriftLimitMm.toFixed(1)} mm (未評估)
                </span>
              </div>
              <span
                data-testid="transfer-beam-verdict-badge"
                className={`font-mono font-bold px-2 py-0.5 rounded border ${
                  beamResult.transferBeam.status === 'FAIL'
                    ? 'border-red-500/50 bg-red-950/60 text-red-300'
                    : beamResult.transferBeam.status === 'BLOCKED'
                    ? 'border-rose-500/50 bg-rose-950/60 text-rose-200'
                    : 'border-amber-500/50 bg-amber-950/60 text-amber-200'
                }`}
              >
                {beamResult.transferBeam.status === 'NOT_ASSESSED'
                  ? `LOCAL ${beamResult.transferBeam.localCheckStatus} · GLOBAL NOT ASSESSED`
                  : `TB ${beamResult.transferBeam.status}`}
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
                    onClick={() => beamStore.setViewMode3D(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                      beamStore.viewMode3D === m.id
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
                  checked={beamStore.showNeutralAxis}
                  onChange={beamStore.toggleNeutralAxis}
                  className="accent-amber-500"
                />
                {t.toggleNeutralAxis} (x={beamResult.flexure.x_mm.toFixed(1)}mm)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={beamStore.showLoadArrows}
                  onChange={beamStore.toggleLoadArrows}
                  className="accent-amber-500"
                />
                {t.toggleLoadArrows}
              </label>
            </div>
          </div>

          <DeferredViewport testId="beam-viewport-slot" className="h-[320px] sm:h-[360px] lg:flex-1 lg:min-h-[300px]">
            {(visible) => <Suspense
              fallback={
                <div className="flex h-full items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
                  載入 3D 結構視口中 · Loading 3D Viewport...
                </div>
              }
            >
              <BeamViewportBridge
                visible={visible}
                lang={lang}
                inputs={beamStore.inputs}
                result={beamResult}
                viewMode={beamStore.viewMode3D}
                showNeutralAxis={beamStore.showNeutralAxis}
                showLoadArrows={beamStore.showLoadArrows}
              />
            </Suspense>}
          </DeferredViewport>

          <BeamDiagramsBridge
            lang={lang}
            inputs={beamStore.inputs}
            result={beamResult}
            onHoverX={beamStore.setHoverX}
            onSelectLoadCase={beamStore.setActiveLoadCaseId}
          />
        </section>

        <div id="beam-workings-pane" data-mobile-section className="lg:h-full lg:min-h-0 lg:overflow-hidden">
          <CopDrawer
            lang={lang}
            result={enrichedBeamResult}
            beamResult={beamResult}
            selectedStepId={beamStore.selectedStepId}
            onSelectStep={beamStore.setSelectedStepId}
          />
        </div>
      </main>

      {printSheet}
    </>
  );
}

function BeamViewportBridge(props: Omit<React.ComponentProps<typeof BeamViewport3D>, 'hoverX' | 'selectedSection'>) {
  const hoverX = useBeamStore((state) => state.hoverX);
  const selectedSection = useBeamStore((state) => state.selectedSection);
  return <BeamViewport3D {...props} hoverX={hoverX} selectedSection={selectedSection} onSelectStation={useBeamStore.getState().setHoverX} />;
}

function BeamDiagramsBridge(props: Omit<React.ComponentProps<typeof ForceDiagrams>, 'hoverX' | 'selectedSection'>) {
  const hoverX = useBeamStore((state) => state.hoverX);
  const selectedSection = useBeamStore((state) => state.selectedSection);
  const unavailable = useBeamStore((state) => state.sectionUnavailable);
  useEffect(() => { useBeamStore.getState().setHoverX(null); }, [props.result.totalLengthM, props.inputs.widthMm, props.inputs.depthMm]);
  return <>{unavailable && <p role="status" data-testid="beam-station-unavailable" className="text-amber-300 text-xs p-2">{unavailable}</p>}<ForceDiagrams {...props} hoverX={hoverX} selectedSection={selectedSection} onSelectSection={useBeamStore.getState().setSelectedSection} /></>;
}
