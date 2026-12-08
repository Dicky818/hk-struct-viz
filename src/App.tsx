import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Download,
  Upload,
  Share2,
  Printer,
  GitBranch,
  BookOpen,
  BookMarked,
  Eye,
  Activity,
  Flame,
  Check,
} from 'lucide-react';
import changelogData from './data/changelog.json';
import { analyzeBeam } from './engine/beamSolver';
import { analyzeColumn } from './engine/columnSolver';
import { analyzeSlab } from './engine/slabSolver';
import { useBeamStore } from './store/useBeamStore';
import { useColumnStore } from './store/useColumnStore';
import { useSlabStore } from './store/useSlabStore';
import { ParamSidebar } from './components/ParamSidebar';
import { BeamViewport3D } from './components/BeamViewport3D';
import { ForceDiagrams } from './components/ForceDiagrams';
import { ColumnParamSidebar } from './components/ColumnParamSidebar';
import { ColumnViewport3D } from './components/ColumnViewport3D';
import { InteractionDiagramPanel } from './components/InteractionDiagramPanel';
import { SlabParamSidebar } from './components/SlabParamSidebar';
import { SlabViewport3D } from './components/SlabViewport3D';
import { SlabAnalysisPanel } from './components/SlabAnalysisPanel';
import { CopDrawer } from './components/CopDrawer';
import { BeamDepthSources, BeamWeightSources, ConcretePageLinks, derivedFormulaTitle, ProvenanceKey } from './components/ProvenanceKey';
import { ChangelogModal } from './components/ChangelogModal';
import { WorkedExamplesModal } from './components/WorkedExamplesModal';
import { ActiveExampleBanner } from './components/ActiveExampleBanner';
import { useWorkedExampleStore } from './store/useWorkedExampleStore';
import { findWorkedExampleById } from './data/workedExamples';
import { MathBlock } from './components/MathBlock';
import { CalculationWorkings } from './components/CalculationWorkings';
import { BeamUlsValueDerivation } from './components/BeamUlsFactors';
import { BeamUlsOverview } from './components/BeamUlsOverview';
import { StairWorkspace } from './components/StairWorkspace';
import { useStairStore, stairPayload, stairShareUrl, parseStairProject } from './store/useStairStore';
import { WallWorkspace } from './components/WallWorkspace';
import { useWallStore, parseWallProject, wallPayload, wallShareUrl } from './store/useWallStore';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { useProjectStore } from './store/useProjectStore';
import { PadFootingWorkspace } from './components/PadFootingWorkspace';
import { usePadFootingStore, parsePadFootingProject } from './store/usePadFootingStore';
import { SlabUlsWorkings } from './components/SlabUlsWorkings';
import { ColumnActionWorkings } from './components/ColumnActionWorkings';
import { copPageLabel } from './data/copPageLabel';
import { auditReportUrl, readRefinementExample, refinementStep } from './data/refinementRoute';
import { UI_STRINGS } from './i18n/translations';
import type { ActiveElement, ChangelogEntry, ViewMode3D } from './types/structural';

const LATEST_VERSION = (changelogData as ChangelogEntry[])[0]?.version ?? '0.4.0';
  const GIT_SHA = typeof __GIT_SHA__ !== 'undefined' ? __GIT_SHA__ : 'local';
  const MANUAL_PDF_FILENAME = 'HKStructViz-User-Manual-v0.11.0.pdf';
  const MANUAL_PDF_URL = `${import.meta.env.BASE_URL}${MANUAL_PDF_FILENAME}`;

export function App() {
  const beamStore = useBeamStore();
  const colStore = useColumnStore();
  const slabStore = useSlabStore();
  const wallStore = useWallStore();
  const stairInputs = useStairStore(s => s.inputs);
  const stairError = useStairStore(s => s.error);
  const workedExampleStore = useWorkedExampleStore();
  const { lang, activeElement, changelogOpen, setActiveElement, setChangelogOpen } = beamStore;

  // Support direct deep-link ?example=BM1..ST5 into the single-source Worked Examples Library.
  useEffect(() => {
    if (window.location.hash.startsWith('#state=')) return;
    const param = new URLSearchParams(window.location.search).get('example');
    const matched = findWorkedExampleById(param);
    if (matched) {
      useWorkedExampleStore.getState().loadExampleById(matched.id);
      return;
    }
    useWorkedExampleStore.getState().markBaselineClean(useBeamStore.getState().activeElement);
  }, []);

  // A worked-example link should open at the specified calculation even on stacked layouts.
  useEffect(() => {
    if (window.location.hash.startsWith('#state=')) return;
    const example = readRefinementExample(window.location.search, window.location.hash);
    if (!example && new URLSearchParams(window.location.search).get('example') !== 'beam-workings') return;
    const frame = requestAnimationFrame(() => {
      const id = refinementStep(example, useBeamStore.getState().selectedStepId);
      if (id) document.getElementById(`trace-${id}`)?.querySelector('button')?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const t = UI_STRINGS[lang];
  const [copiedUrl, setCopiedUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const beamResult = useMemo(() => analyzeBeam(beamStore.inputs), [beamStore.inputs]);
  const colResult = useMemo(() => analyzeColumn(colStore.inputs), [colStore.inputs]);
  const slabResult = useMemo(() => analyzeSlab(slabStore.inputs), [slabStore.inputs]);

  const stairTransferOk = useMemo(() => activeElement !== 'staircase' || (!stairError && !!parseStairProject({element:'staircase', inputs:stairInputs})), [activeElement, stairError, stairInputs]);
  const transferBlocked = !stairTransferOk || activeElement === 'wall' && (!!wallStore.error || !parseWallProject(wallPayload(wallStore)));
  const handleExportJson = () => {
    const exportInputs =
      activeElement === 'column'
        ? colStore.inputs
        : activeElement === 'slab'
        ? slabStore.inputs
        : beamStore.inputs;
    const activeEx = workedExampleStore.getActiveExample(activeElement);
    const payload = {
      app: 'HKStructViz',
      version: LATEST_VERSION,
      exportedAt: new Date().toISOString(),
      ...(activeEx ? { exampleMeta: { id: activeEx.id, revision: activeEx.revision, stationHint: activeEx.stationHint } } : {}),
      ...(activeElement === 'project'
        ? { element: 'project', project: useProjectStore.getState().model }
        : activeElement === 'pad-footing'
        ? { element: 'pad-footing', inputs: usePadFootingStore.getState().inputs }
        : activeElement === 'staircase'
        ? stairPayload(useStairStore.getState())
        : activeElement === 'wall'
        ? wallPayload(wallStore)
        : { element: activeElement, inputs: exportInputs }),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hkstructviz-${activeElement}-v${LATEST_VERSION}.hkstruct.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const nextInputs = parsed.inputs ?? parsed;
        if (parsed.element === 'project' || parsed.project) {
          if (useProjectStore.getState().importProjectJson(parsed)) {
            setActiveElement('project');
          } else {
            alert(t.importError);
          }
        } else if (parsed.element === 'pad-footing') {
          const pf = parsePadFootingProject(parsed);
          if (pf) {
            usePadFootingStore.getState().setInputs(pf);
            setActiveElement('pad-footing');
          } else {
            alert(t.importError);
          }
        } else if (parsed.element === 'staircase') {
          useStairStore.getState().importProject(parsed);
          setActiveElement('staircase');
        } else if (parsed.element === 'wall') {
          wallStore.importProject(parsed);
          setActiveElement('wall');
        } else if (parsed.element === 'slab' || typeof nextInputs?.lxM === 'number') {
          slabStore.setInputs(nextInputs, null);
          setActiveElement('slab');
        } else if (parsed.element === 'column' || typeof nextInputs?.clearHeightM === 'number') {
          colStore.setInputs(nextInputs, null);
          setActiveElement('column');
        } else if (nextInputs && typeof nextInputs.spanM === 'number') {
          beamStore.setInputs(nextInputs, null);
          setActiveElement('beam');
        } else {
          alert(t.importError);
        }
      } catch {
        alert(t.importError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleShareUrl = async () => {
    const url =
      activeElement === 'staircase' ? stairShareUrl(useStairStore.getState(), window.location.href) : activeElement === 'wall' ? wallShareUrl(wallStore, window.location.href) : activeElement === 'slab'
        ? slabStore.encodeShareUrl()
        : activeElement === 'column'
        ? colStore.encodeShareUrl()
        : beamStore.encodeShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      window.prompt(t.sharePrompt, url);
    }
  };

  const viewModes: { id: ViewMode3D; label: string; icon: typeof Eye }[] = [
    { id: 'rebar', label: t.modeRebar, icon: Eye },
    { id: 'deformed', label: t.modeDeformed, icon: Activity },
    { id: 'heatmap', label: t.modeHeatmap, icon: Flame },
  ];

  const elementTabs: { id: ActiveElement; label: string; enabled: boolean }[] = [
    { id: 'beam', label: t.navBeam, enabled: true },
    { id: 'column', label: t.navColumn, enabled: true },
    { id: 'slab', label: t.navSlab, enabled: true },
    { id: 'wall', label: t.navWall, enabled: true },
    { id: 'staircase', label: t.navStaircase, enabled: true },
    { id: 'pad-footing', label: t.navPadFooting, enabled: true },
    { id: 'project', label: t.navProject, enabled: true },
  ];

  const activePrintResult =
    activeElement === 'slab' ? slabResult : activeElement === 'column' ? colResult : beamResult;

  // Both screen and print consume exactly the same inputs/results; no second calculation in the sheet.
  const refinement = activeElement === 'column' && !colStore.supportError
    ? { stepId: 'col.exact.biaxial', content: <ColumnActionWorkings inputs={colStore.inputs} result={colResult} />, retainModelFormula: true }
    : activeElement === 'slab'
    ? { stepId: 'slab.load', content: <SlabUlsWorkings inputs={slabStore.inputs} result={slabResult} /> }
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Top Header Bar (hidden on print) */}
      <header className="print:hidden sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow">
              <Box className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
                HKStructViz
              </h1>
              <p className="text-[10px] text-slate-400">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Element Switcher Navigation */}
          <nav aria-label="構件 / Elements" className="flex max-w-full flex-wrap items-center gap-1 pl-2 border-l border-slate-800">
            {elementTabs.map((tab) => {
              const isSelected = tab.id === activeElement;
              if (!tab.enabled) {
                return (
                  <span
                    key={tab.id}
                    className="hidden 2xl:inline-block rounded-md px-2 py-1 text-xs font-medium text-slate-600 cursor-not-allowed"
                  >
                    {tab.label}
                  </span>
                );
              }
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={() => setActiveElement(tab.id as ActiveElement)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 shadow-sm'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Actions, Language Toggle & Version Badge */}
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.hkstruct.json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" /> {t.btnImport}
          </button>
          <button
            type="button"
            disabled={transferBlocked}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" /> {t.btnExport}
          </button>
          <button
            type="button"
            disabled={transferBlocked}
            onClick={handleShareUrl}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            {copiedUrl ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> {t.btnCopied}
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" /> {t.btnShare}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Printer className="h-3.5 w-3.5" /> {t.btnPrint}
          </button>

          <button
            type="button"
            data-testid="open-worked-examples"
            onClick={() => workedExampleStore.setModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 hover:text-sky-100 transition-colors"
          >
            <BookMarked className="h-3.5 w-3.5" /> 算例庫 Examples
          </button>

          <a
            href={MANUAL_PDF_URL}
            download={MANUAL_PDF_FILENAME}
            target="_blank"
            rel="noreferrer"
            data-testid="download-user-manual"
            title="下載香港結構工程師完整使用說明書 PDF / Download HKStructViz User Manual (PDF)"
            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200 transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" /> {t.btnManual}
          </a>

          {/* Clickable Version Badge -> Opens Changelog Modal */}
          <button
            type="button"
            onClick={() => setChangelogOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/40 bg-violet-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-violet-300 hover:bg-violet-500/25 transition-colors"
          >
            <GitBranch className="h-3.5 w-3.5" />
            v{LATEST_VERSION}
            <span className="hidden sm:inline text-[10px] text-violet-400">· {t.btnChangelog}</span>
          </button>
        </div>
      </header>

      <aside aria-label="驗算資源 / Verification resources" className="print:hidden flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-800 bg-slate-900/50 px-3 py-1.5 text-xs">
        <span className="text-slate-400">{elementTabs.find(tab => tab.id === activeElement)?.label} · {activeElement === 'staircase' ? 'v0.7.0' : 'v0.6.1'} 驗算 / Audit</span>
        <a data-testid="audit-open" className="text-sky-300 underline underline-offset-2 hover:text-sky-100" href={activeElement === 'staircase' ? '?example=stair-flight' : `?example=audit-${activeElement}`}>載入固定算例 / Open example</a>
        <a data-testid="audit-report" className="text-sky-300 underline underline-offset-2 hover:text-sky-100" href={auditReportUrl(activeElement)} target="_blank" rel="noreferrer">{activeElement === 'staircase' ? '獨立手算 / Worked example ↗' : '手算及修正前後 / Worked comparison ↗'}</a>
      </aside>

      <ActiveExampleBanner
        activeElement={activeElement}
        appVersion={LATEST_VERSION}
        gitSha={GIT_SHA}
        stateFingerprint={JSON.stringify(
          activeElement === 'beam'
            ? [beamStore.inputs, beamStore.hoverX]
            : activeElement === 'column'
            ? colStore.inputs
            : activeElement === 'slab'
            ? slabStore.inputs
            : activeElement === 'wall'
            ? [wallStore.inputs, wallStore.bars, wallStore.stationM]
            : activeElement === 'pad-footing'
            ? usePadFootingStore.getState().inputs
            : [stairInputs, useStairStore.getState().stationRatio]
        )}
        onOpenLibrary={() => workedExampleStore.setModalOpen(true)}
      />

      {/* Main Tri-Pane Workspace (hidden on print) */}
      {activeElement === 'project' ? (
        <ProjectWorkspace
          version={LATEST_VERSION}
          sha={GIT_SHA}
          onSendColumnToPadFooting={(colId, evalResult) => {
            const colSum = evalResult.columnSummaries[colId];
            const slsN = colSum?.caseTotals.find((c) => c.caseId === 'SLS1')?.totalDownKN;
            const ulsN = colSum?.caseTotals.find((c) => c.caseId === 'ULS1')?.totalDownKN;
            if (slsN && ulsN) {
              const cur = usePadFootingStore.getState().inputs;
              usePadFootingStore.getState().setInputs({
                ...cur,
                nSlsKN: Number(slsN.toFixed(2)),
                nUlsKN: Number(ulsN.toFixed(2)),
                mxSlsKNm: 0,
                mySlsKNm: 0,
                mxUlsKNm: 0,
                myUlsKNm: 0,
                importedFromNode: `${colId} (${colSum.tracePaths.join('; ')})`,
              });
              setActiveElement('pad-footing');
            }
          }}
        />
      ) : activeElement === 'pad-footing' ? (
        <PadFootingWorkspace version={LATEST_VERSION} sha={GIT_SHA} />
      ) : activeElement === 'staircase' ? <StairWorkspace version={LATEST_VERSION} sha={GIT_SHA} /> : activeElement === 'wall' ? <WallWorkspace store={wallStore} version={LATEST_VERSION} sha={GIT_SHA} /> : activeElement === 'beam' ? (
        <main className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[315px_1fr_360px] xl:grid-cols-[335px_1fr_400px] min-h-0">
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <ParamSidebar
              lang={lang}
              inputs={beamStore.inputs}
              result={beamResult}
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

          <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
            {/* Beam KPI Strip */}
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
                  {beamResult.flexure.As_req_mm2.toFixed(0)} / {beamResult.flexure.As_prov_mm2.toFixed(0)} mm² ({beamResult.flexure.mainBarLabel})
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
                ...(beamResult.sectionType === 'rectangular' ? [] : [{ id: 'beam.flange.beff', name: `翼緣 · b_eff = ${Number(beamResult.effectiveFlangeWidthMm.toFixed(2))} mm` }]),
              ].map(({ id, name }) => <button key={id} type="button" aria-controls={`trace-${id}`}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-medium text-sky-200 hover:border-sky-500 focus-visible:outline-sky-400"
                onClick={() => {
                  beamStore.setSelectedStepId(id);
                  requestAnimationFrame(() => {
                    const card = document.getElementById(`trace-${id}`);
                    card?.scrollIntoView({ block: 'nearest' });
                    card?.querySelector('button')?.focus({ preventScroll: true });
                  });
                }}>{name}</button>)}
            </nav>

            {/* Beam 3D Toolbar */}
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

            <div className="h-[320px] sm:h-[360px] lg:flex-1 lg:min-h-[300px]">
              <BeamViewport3D
                lang={lang}
                inputs={beamStore.inputs}
                result={beamResult}
                viewMode={beamStore.viewMode3D}
                showNeutralAxis={beamStore.showNeutralAxis}
                showLoadArrows={beamStore.showLoadArrows}
                hoverX={beamStore.hoverX}
              />
            </div>

            <ForceDiagrams
              lang={lang}
              inputs={beamStore.inputs}
              result={beamResult}
              hoverX={beamStore.hoverX}
              onHoverX={beamStore.setHoverX}
              onSelectLoadCase={beamStore.setActiveLoadCaseId}
            />
          </section>

          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <CopDrawer
              lang={lang}
              result={beamResult}
              beamResult={beamResult}
              selectedStepId={beamStore.selectedStepId}
              onSelectStep={beamStore.setSelectedStepId}
            />
          </div>
        </main>
      ) : activeElement === 'column' ? (
        <main className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0">
          {/* Left: Column Parametric Sidebar */}
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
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
              <h2 className="font-bold">{lang === 'en' ? 'Column analysis blocked — unsupported end conditions' : '柱分析已封鎖 — 支承條件不適用'}</h2>
              <p className="mt-2">{colStore.supportError}</p>
              <p className="mt-2 text-sm">{lang === 'en' ? 'The attempted state was rejected. No capacity, PASS result or calculation sheet is available for it. Previous valid inputs remain in the sidebar; select a valid setting or preset to resume.' : '已拒絕所選／匯入狀態。此狀態不提供承載力、PASS 結果或計算表。側欄保留上次有效輸入；請選擇有效設定或預設以繼續。'}</p>
            </section>
          ) : (
          <>
          {/* Center: Column KPI Strip + 3D Column Viewport + 4-Tab Interaction Diagram Hub */}
          <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
            <a className="self-start text-xs text-sky-300 underline underline-offset-2" href="?example=column-actions">核對同截面作用力 · Worked N–Mx–My example</a>
            {/* Column KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">
                  {colStore.inputs.shape === 'circular' ? '數值模型 / 同方向檢核 DCR' : '數值模型 / BD 簡化 DCR'}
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

            {/* Column 3D Toolbar */}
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

            {/* 3D Column Viewport */}
            <div className="h-[295px] sm:h-[325px] shrink-0">
              <ColumnViewport3D
                lang={lang}
                inputs={colStore.inputs}
                result={colResult}
                viewMode={colStore.viewMode3D}
                showLoadArrows={colStore.showLoadArrows}
                showSectionOverlay={colStore.showSectionOverlay}
              />
            </div>

            {/* 4-Tab Interactive Diagram Center */}
            <InteractionDiagramPanel
              lang={lang}
              inputs={colStore.inputs}
              result={colResult}
              activeTab={colStore.diagramTab}
              onChangeTab={colStore.setDiagramTab}
              onSelectLoadCase={colStore.setActiveLoadCase}
            />
          </section>

          {/* Right: HK BD CoP Provenance Drawer */}
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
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
      ) : (
        <main className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0">
          {/* Left: Slab Parametric Sidebar */}
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <SlabParamSidebar
              lang={lang}
              inputs={slabStore.inputs}
              result={slabResult}
              activePresetId={slabStore.activePresetId}
              onChange={slabStore.setInput}
              onApplyPreset={slabStore.applyPreset}
            />
          </div>

          {/* Center: Slab KPI Strip + 3D Slab Viewport + 4-Tab Analysis Panel */}
          <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
            <a className="self-start text-xs text-sky-300 underline underline-offset-2" href="?example=slab-uls">核對自重開／關 · Worked 4 m slab example</a>
            {/* Slab KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">
                  主控板帶彎矩 Gov. Flexure (M / Util)
                </div>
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
                    : '樓板線抗剪 Linear Shear v / vc (Eq. 6.35)'}
                </div>
                <div
                  className={`font-mono text-sm font-bold ${
                    (slabResult.punching.applicable
                      ? slabResult.punching.status
                      : slabResult.slabShearStatus) === 'FAIL'
                      ? 'text-red-400'
                      : (slabResult.punching.applicable
                          ? slabResult.punching.status
                          : slabResult.slabShearStatus) === 'WARN'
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
                <div className="text-[10px] text-slate-400">
                  撓度跨高比 SLS Deflection l/d
                </div>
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
                <div className="text-[10px] text-slate-400">
                  設計裂縫寬度 Crack Width wk (Eq. 7.1)
                </div>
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

            {/* Slab 3D Toolbar */}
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

            {/* 3D Slab Viewport */}
            <div className="h-[295px] sm:h-[325px] shrink-0">
              <SlabViewport3D
                lang={lang}
                inputs={slabStore.inputs}
                result={slabResult}
                viewMode={slabStore.viewMode}
                showPunchingCones={slabStore.showPunchingCones}
                showLoadArrows={slabStore.showLoadArrows}
                hoverPosX={slabStore.hoverPosX}
              />
            </div>

            {/* 4-Tab Slab Engineering Analysis Panel */}
            <SlabAnalysisPanel
              lang={lang}
              inputs={slabStore.inputs}
              result={slabResult}
              hoverPosX={slabStore.hoverPosX}
              onHoverPosX={slabStore.setHoverPosX}
            />
          </section>

          {/* Right: HK BD CoP Provenance Drawer */}
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <CopDrawer
              lang={lang}
              result={slabResult}
              refinement={refinement}
              selectedStepId={slabStore.selectedStepId}
              onSelectStep={slabStore.setSelectedStepId}
            />
          </div>
        </main>
      )}

      {/* Print-Only A4 BD-Style Calculation Sheet (Beam or Column) */}
      {activeElement === 'column' && colStore.supportError && (
        <section className="hidden print:block p-6 bg-white text-red-900">
          <h1>Column analysis BLOCKED — no capacity / PASS result</h1>
          <p>{colStore.supportError}</p>
          <p>Cl. 6.2.1.1(e), Tables 6.11/6.12, printed p. 77. Correct the end conditions before producing a calculation sheet.</p>
        </section>
      )}
      {activeElement !== 'wall' && activeElement !== 'staircase' && activeElement !== 'project' && activeElement !== 'pad-footing' && <section className={`hidden ${activeElement === 'column' && colStore.supportError ? 'print:hidden' : 'print:block'} p-6 bg-white text-slate-900 text-xs`}>
        <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-base font-bold">
              {activeElement === 'slab'
                ? `HKStructViz — Reinforced Concrete Slab Design Calculation Sheet (${slabStore.inputs.slabType.toUpperCase()})`
                : activeElement === 'column'
                ? 'HKStructViz — Reinforced Concrete Column Design Calculation Sheet (Biaxial & Multi-Load-Case)'
                : 'HKStructViz — Reinforced Concrete Beam Design Calculation Sheet'}
            </h1>
            <p className="text-[11px] text-slate-600">
              Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
            </p>
            {activeElement === 'slab' ? (
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Panel: {slabStore.inputs.lxM.toFixed(2)}m × {slabStore.inputs.lyM.toFixed(2)}m | h={slabStore.inputs.thicknessMm}mm | Cover={slabStore.inputs.coverMm}mm | C{slabStore.inputs.fcu} | n_ULS={slabResult.nUlsKPa.toFixed(2)} kPa | Rebar X: {slabResult.mainRebarLabelX} | Rebar Y: {slabResult.mainRebarLabelY}
              </p>
            ) : activeElement === 'column' ? (
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Section:{' '}
                {colStore.inputs.shape === 'circular'
                  ? `Circular Ø${colStore.inputs.diameterMm} mm`
                  : `Rectangular ${colStore.inputs.widthMm}×${colStore.inputs.depthMm} mm`}{' '}
                | L₀={colStore.inputs.clearHeightM.toFixed(2)}m ({colStore.inputs.bracing}) | C{colStore.inputs.fcu} | Rebar: {colResult.barSummaryLabel} (Asc={colResult.Asc_mm2.toFixed(0)} mm², ρ={colResult.rhoPct.toFixed(2)}%) | Links: {colResult.linkSummaryLabel}
              </p>
            ) : (
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Section: {beamResult.sectionType.toUpperCase()} bw={beamStore.inputs.widthMm}×h={beamStore.inputs.depthMm} mm{beamResult.sectionType !== 'rectangular' ? ` (beff=${beamResult.effectiveFlangeWidthMm.toFixed(0)}×hf=${beamResult.flangeThicknessMm} mm)` : ''} | Supports: {beamResult.leftSupport.toUpperCase()}–{beamResult.rightSupport.toUpperCase()} | Spans: [{beamResult.spanLengthsM.map((s) => `${s.toFixed(2)}m`).join(' + ')}] | C{beamStore.inputs.fcu} | Main: Grade {beamStore.inputs.mainSteelGrade} ({beamResult.flexure.mainBarLabel}) | Links: Grade {beamStore.inputs.linkSteelGrade} ({beamResult.shear.linkLabel})
              </p>
            )}
            {activeElement === 'beam' && beamResult.sectionType !== 'rectangular' && <p data-testid="beam-self-weight-print-summary" className="text-[10px] text-slate-600 mt-1">
              設計有效翼緣 Design beff = {beamResult.effectiveFlangeWidthMm.toFixed(0)} mm (design / 3D only).
              {' '}自重採用總寬 Self-weight total width incl. web = {beamResult.selfWeightFlangeWidthMm.toFixed(0)} mm;
              {' '}A_sw = {beamResult.selfWeightAreaMm2.toFixed(0)} mm²; sw = {beamResult.selfWeight_kNm.toFixed(2)} kN/m
              {' '}({beamStore.inputs.includeSelfWeight ? '已加入 Gk / included' : '未加入 / disabled'}).
              {' '}{beamResult.selfWeightWidthAssumed
                ? '實際寬未提供／無效：暫用 beff，非實際幾何。Actual width missing / invalid: provisional legacy beff fallback, not actual geometry.'
                : '自重寬獨立輸入；採用值見上。Self-weight width separately entered; engine-used value shown above.'}
              {' '}勿重複計入 Gk／TDL 已包含的板自重。Do not duplicate slab self-weight already included in Gk / TDL.
            </p>}
          </div>
          <div className="text-right font-mono text-[11px]">
            <div>Version: v{LATEST_VERSION} ({GIT_SHA})</div>
            <div>Date: {new Date().toISOString().slice(0, 10)}</div>
            <div>Status: {activePrintResult.overallStatus}</div>
          </div>
        </div>

        <ProvenanceKey />
        {activePrintResult.warnings.map((w, i) => <p key={i} className="text-[10px] mb-1"><strong>覆核 · Review:</strong> {w} {activePrintResult.warningsEn[i]}</p>)}

        {/* Column Multi-Load-Case Summary Table on Print */}
        {/* Slab Flexural Strips Summary Table on Print */}
        {activeElement === 'slab' && (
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
                  <td className="border border-slate-700 p-1 text-right">{Math.max(s.AsReqMm2PerM, s.AsMinMm2PerM).toFixed(0)}</td>
                  <td className="border border-slate-700 p-1 text-right">{s.AsProvMm2PerM.toFixed(0)}</td>
                  <td className="border border-slate-700 p-1">{s.barLabel}</td>
                  <td className="border border-slate-700 p-1 text-center font-bold">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeElement === 'column' && (
          <table className="w-full border-collapse border border-slate-700 mb-4 text-[10px] font-mono">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-700 p-1 text-left">工況設計值 · Case design demands (not a station record)</th>
                <th className="border border-slate-700 p-1 text-right">N (kN)</th>
                <th className="border border-slate-700 p-1 text-right">Mdx (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">Mdy (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">N/(Ag·fcu)</th>
                <th className="border border-slate-700 p-1 text-right">Section-model DCR</th>
                <th className="border border-slate-700 p-1 text-right">{colStore.inputs.shape === 'circular' ? 'Same directional model' : 'BD Simplified'}</th>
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
        )}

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
            {activePrintResult.steps.map((step) => (
              <Fragment key={step.stepId}>
              <tr data-print-step={step.stepId}>
                <td className="border border-slate-700 p-2 align-top space-y-1" colSpan={refinement?.stepId === step.stepId ? 2 : 1}>
                  <div className="font-bold">
                    {step.title} — [{step.status}]
                  </div>
                  {refinement?.stepId === step.stepId && (activeElement === 'column' ? <ColumnActionWorkings inputs={colStore.inputs} result={colResult} print /> : refinement.content)}
                  {activeElement === 'beam' && step.stepId === 'beam.load.uls' ? <BeamUlsOverview result={beamResult} step={step} /> : (refinement?.stepId !== step.stepId || refinement.retainModelFormula) && <>
                  <div>
                    {step.formulaKind && <div className="text-[10px] font-semibold">{derivedFormulaTitle(step.formulaKind)}</div>}
                    <MathBlock latex={step.formulaLatex} />
                  </div>
                  <div>
                    <MathBlock latex={step.substitutionLatex} />
                  </div>
                  {refinement?.stepId !== step.stepId && step.note && <div className="text-slate-600">{step.note}</div>}
                  {refinement?.stepId !== step.stepId && step.noteEn && step.noteEn !== step.note && <div className="text-slate-600">{step.noteEn}</div>}
                  </>}
                </td>
                {refinement?.stepId !== step.stepId && <td className="border border-slate-700 p-2 align-top font-mono text-[10px]">
                  <div className="font-bold">{step.copSource.clause}</div>
                  {step.copSource.equationNo && <div>{step.copSource.equationNo}</div>}
                  {step.copSource.tableOrFigure && <div>{step.copSource.tableOrFigure}</div>}
                  <div>{copPageLabel(step)}</div>
                  {step.stepId === 'beam.geometry.depth' ? <BeamDepthSources /> : <ConcretePageLinks pages={step.sourcePages} />}
                    {step.stepId === 'beam.load.uls' && <BeamWeightSources />}
                </td>}
              </tr>
              {refinement?.stepId === step.stepId && <tr><td colSpan={2} className="border border-slate-700 p-2 text-[10px]">
                <strong>{step.copSource.codeTitle}</strong> · {step.copSource.clause} · {step.copSource.tableOrFigure} · p. {step.copSource.pdfPage}
                <ConcretePageLinks pages={step.sourcePages} />
                {step.note && <div>{step.note}</div>}{step.noteEn && step.noteEn !== step.note && <div>{step.noteEn}</div>}
              </td></tr>}
              {activeElement === 'beam' && step.stepId === 'beam.load.uls' && <>
                <tr data-print-uls-derivation><td colSpan={2} className="border border-slate-700 p-2"><BeamUlsValueDerivation result={beamResult} /></td></tr>
                <tr data-print-uls-weight><td colSpan={2} className="border border-slate-700 p-2">
                  <strong>截面及自重計算 · Section area &amp; self-weight</strong><div><MathBlock latex={step.substitutionLatex} /></div>
                  <p>{step.note}</p><p>{step.noteEn}</p>
                </td></tr>
                <tr><td colSpan={2} className="border border-slate-700 p-2"><strong>彎矩、剪力及包絡驗算 · Moment, shear &amp; envelope workings</strong><div>{step.symbol} = {step.value}</div></td></tr>
              </>}
              {step.workingGroups?.map((g, i) => <tr key={g.id} data-print-working={g.id}>
                <td colSpan={2} className="border border-slate-700 p-2">
                  <CalculationWorkings groups={[g]} startIndex={i} />
                </td>
              </tr>)}
              </Fragment>
            ))}
          </tbody>
        </table>

        <p className="text-[10px] text-slate-600 border-t border-slate-400 pt-2">
          Disclaimer: Design aid only. Statutory responsibility under the Buildings Ordinance (Cap. 123) remains with the Registered Structural Engineer (RSE).
        </p>
      </section>}

      <ChangelogModal
        lang={lang}
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
        gitSha={GIT_SHA}
      />

      <WorkedExamplesModal
        open={workedExampleStore.modalOpen}
        activeElement={activeElement}
        onClose={() => workedExampleStore.setModalOpen(false)}
        onExportCurrentCopy={handleExportJson}
      />
    </div>
  );
}

export default App;
