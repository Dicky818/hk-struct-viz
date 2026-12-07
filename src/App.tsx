import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Download,
  Upload,
  Share2,
  Printer,
  GitBranch,
  Eye,
  Activity,
  Flame,
  Check,
  Languages,
} from 'lucide-react';
import changelogData from './data/changelog.json';
import { analyzeBeam } from './engine/beamSolver';
import { analyzeColumn } from './engine/columnSolver';
import { useBeamStore } from './store/useBeamStore';
import { useColumnStore } from './store/useColumnStore';
import { ParamSidebar } from './components/ParamSidebar';
import { BeamViewport3D } from './components/BeamViewport3D';
import { ForceDiagrams } from './components/ForceDiagrams';
import { ColumnParamSidebar } from './components/ColumnParamSidebar';
import { ColumnViewport3D } from './components/ColumnViewport3D';
import { InteractionDiagramPanel } from './components/InteractionDiagramPanel';
import { CopDrawer } from './components/CopDrawer';
import { ChangelogModal } from './components/ChangelogModal';
import { MathBlock } from './components/MathBlock';
import { UI_STRINGS } from './i18n/translations';
import type { ActiveElement, ChangelogEntry, ViewMode3D } from './types/structural';

const LATEST_VERSION = (changelogData as ChangelogEntry[])[0]?.version ?? '0.3.0';
const GIT_SHA = typeof __GIT_SHA__ !== 'undefined' ? __GIT_SHA__ : 'local';

export function App() {
  const beamStore = useBeamStore();
  const colStore = useColumnStore();
  const { lang, activeElement, changelogOpen, setLang, setActiveElement, setChangelogOpen } =
    beamStore;

  const t = UI_STRINGS[lang];
  const isEn = lang === 'en';
  const [copiedUrl, setCopiedUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const beamResult = useMemo(() => analyzeBeam(beamStore.inputs), [beamStore.inputs]);
  const colResult = useMemo(() => analyzeColumn(colStore.inputs), [colStore.inputs]);

  const handleExportJson = () => {
    const isCol = activeElement === 'column';
    const payload = {
      app: 'HKStructViz',
      version: LATEST_VERSION,
      exportedAt: new Date().toISOString(),
      element: activeElement,
      inputs: isCol ? colStore.inputs : beamStore.inputs,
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
        if (parsed.element === 'column' || typeof nextInputs?.clearHeightM === 'number') {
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
      activeElement === 'column' ? colStore.encodeShareUrl() : beamStore.encodeShareUrl();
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

  const elementTabs: { id: ActiveElement | 'slab' | 'wall' | 'staircase'; label: string; enabled: boolean }[] = [
    { id: 'beam', label: t.navBeam, enabled: true },
    { id: 'column', label: t.navColumn, enabled: true },
    { id: 'slab', label: t.navSlab, enabled: false },
    { id: 'wall', label: t.navWall, enabled: false },
    { id: 'staircase', label: t.navStaircase, enabled: false },
  ];

  const activePrintResult = activeElement === 'column' ? colResult : beamResult;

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
          <nav className="flex items-center gap-1 pl-2 border-l border-slate-800">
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
          {/* Traditional Chinese / English Switcher */}
          <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900 p-0.5 text-[11px] font-semibold">
            <Languages className="h-3.5 w-3.5 text-sky-400 mx-1.5" />
            <button
              type="button"
              onClick={() => setLang('zh-HK')}
              className={`rounded px-2 py-0.5 transition-colors ${
                lang === 'zh-HK'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              繁體中文
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded px-2 py-0.5 transition-colors ${
                lang === 'en'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>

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
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" /> {t.btnExport}
          </button>
          <button
            type="button"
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

      {/* Main Tri-Pane Workspace (hidden on print) */}
      {activeElement === 'beam' ? (
        <main className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[315px_1fr_360px] xl:grid-cols-[335px_1fr_400px] min-h-0">
          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <ParamSidebar
              lang={lang}
              inputs={beamStore.inputs}
              result={beamResult}
              activePreset={beamStore.activePreset}
              onChange={beamStore.updateInput}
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
            />
          </section>

          <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            <CopDrawer
              lang={lang}
              result={beamResult}
              selectedStepId={beamStore.selectedStepId}
              onSelectStep={beamStore.setSelectedStepId}
            />
          </div>
        </main>
      ) : (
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

          {/* Center: Column KPI Strip + 3D Column Viewport + 4-Tab Interaction Diagram Hub */}
          <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
            {/* Column KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">
                  {isEn ? 'Exact / BD DCR (Gov)' : '主控雙向使用率 (嚴謹 / BD)'}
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
                  {isEn ? 'Axial Ratio N/(Ag·fcu)' : '最高軸壓比 N/(Ag·fcu)'}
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
                  {isEn ? 'Slenderness le/h · le/b' : '長細比 le/h · le/b'}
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
                  {isEn ? 'Rebar & Links (HKCP-2020)' : '配筋率 ρ 與箍筋配置'}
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
                  {isEn ? 'Live Section & NA' : '即時截面與中性軸'}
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
              selectedStepId={colStore.selectedStepId}
              onSelectStep={colStore.setSelectedStepId}
            />
          </div>
        </main>
      )}

      {/* Print-Only A4 BD-Style Calculation Sheet (Beam or Column) */}
      <section className="hidden print:block p-6 bg-white text-slate-900 text-xs">
        <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-base font-bold">
              {activeElement === 'column'
                ? 'HKStructViz — Reinforced Concrete Column Design Calculation Sheet (Biaxial & Multi-Load-Case)'
                : 'HKStructViz — Reinforced Concrete Beam Design Calculation Sheet'}
            </h1>
            <p className="text-[11px] text-slate-600">
              Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
            </p>
            {activeElement === 'column' ? (
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Section:{' '}
                {colStore.inputs.shape === 'circular'
                  ? `Circular Ø${colStore.inputs.diameterMm} mm`
                  : `Rectangular ${colStore.inputs.widthMm}×${colStore.inputs.depthMm} mm`}{' '}
                | L₀={colStore.inputs.clearHeightM.toFixed(2)}m ({colStore.inputs.bracing}) | C{colStore.inputs.fcu} | Rebar: {colResult.barSummaryLabel} (Asc={colResult.Asc_mm2.toFixed(0)} mm², ρ={colResult.rhoPct.toFixed(2)}%) | Links: {colResult.linkSummaryLabel}
              </p>
            ) : (
              <p className="text-[10px] text-slate-600 mt-1 font-mono">
                Section: {beamStore.inputs.widthMm}×{beamStore.inputs.depthMm} mm | C{beamStore.inputs.fcu} | Main: Grade {beamStore.inputs.mainSteelGrade} ({beamResult.flexure.mainBarLabel}, As,prov={beamResult.flexure.As_prov_mm2.toFixed(2)} mm²) | Links: Grade {beamStore.inputs.linkSteelGrade} ({beamResult.shear.linkLabel})
              </p>
            )}
          </div>
          <div className="text-right font-mono text-[11px]">
            <div>Version: v{LATEST_VERSION} ({GIT_SHA})</div>
            <div>Date: {new Date().toISOString().slice(0, 10)}</div>
            <div>Status: {activePrintResult.overallStatus}</div>
          </div>
        </div>

        {/* Column Multi-Load-Case Summary Table on Print */}
        {activeElement === 'column' && (
          <table className="w-full border-collapse border border-slate-700 mb-4 text-[10px] font-mono">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-700 p-1 text-left">Load Case</th>
                <th className="border border-slate-700 p-1 text-right">N (kN)</th>
                <th className="border border-slate-700 p-1 text-right">Mdx (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">Mdy (kNm)</th>
                <th className="border border-slate-700 p-1 text-right">N/(Ag·fcu)</th>
                <th className="border border-slate-700 p-1 text-right">Exact DCR</th>
                <th className="border border-slate-700 p-1 text-right">BD Simplified</th>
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
              <tr key={step.stepId}>
                <td className="border border-slate-700 p-2 align-top space-y-1">
                  <div className="font-bold">
                    {lang === 'en' ? step.titleEn : step.title} — [{step.status}]
                  </div>
                  <div>
                    <MathBlock latex={step.formulaLatex} />
                  </div>
                  <div>
                    <MathBlock latex={step.substitutionLatex} />
                  </div>
                  {(lang === 'en' ? step.noteEn ?? step.note : step.note) && (
                    <div className="text-slate-600">
                      {lang === 'en' ? step.noteEn ?? step.note : step.note}
                    </div>
                  )}
                </td>
                <td className="border border-slate-700 p-2 align-top font-mono text-[10px]">
                  <div className="font-bold">{step.copSource.clause}</div>
                  {step.copSource.equationNo && <div>{step.copSource.equationNo}</div>}
                  {step.copSource.tableOrFigure && <div>{step.copSource.tableOrFigure}</div>}
                  <div>PDF p. {step.copSource.pdfPage}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="text-[10px] text-slate-600 border-t border-slate-400 pt-2">
          Disclaimer: Design aid only. Statutory responsibility under the Buildings Ordinance (Cap. 123) remains with the Registered Structural Engineer (RSE).
        </p>
      </section>

      <ChangelogModal
        lang={lang}
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
        gitSha={GIT_SHA}
      />
    </div>
  );
}

export default App;
