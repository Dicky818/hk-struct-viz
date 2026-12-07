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
} from 'lucide-react';
import changelogData from './data/changelog.json';
import { analyzeBeam } from './engine/beamSolver';
import { useBeamStore } from './store/useBeamStore';
import { ParamSidebar } from './components/ParamSidebar';
import { BeamViewport3D } from './components/BeamViewport3D';
import { ForceDiagrams } from './components/ForceDiagrams';
import { CopDrawer } from './components/CopDrawer';
import { ChangelogModal } from './components/ChangelogModal';
import { MathBlock } from './components/MathBlock';
import type { ChangelogEntry, ViewMode3D } from './types/structural';

const LATEST_VERSION = (changelogData as ChangelogEntry[])[0]?.version ?? '0.1.0';
const GIT_SHA = typeof __GIT_SHA__ !== 'undefined' ? __GIT_SHA__ : 'local';

export function App() {
  const {
    inputs,
    activePreset,
    viewMode3D,
    showNeutralAxis,
    showLoadArrows,
    hoverX,
    selectedStepId,
    changelogOpen,
    updateInput,
    setInputs,
    applyPreset,
    setViewMode3D,
    toggleNeutralAxis,
    toggleLoadArrows,
    setHoverX,
    setSelectedStepId,
    setChangelogOpen,
    encodeShareUrl,
  } = useBeamStore();

  const [copiedUrl, setCopiedUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => analyzeBeam(inputs), [inputs]);

  const handleExportJson = () => {
    const payload = {
      app: 'HKStructViz',
      version: LATEST_VERSION,
      exportedAt: new Date().toISOString(),
      element: 'beam',
      inputs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hkstructviz-beam-v${LATEST_VERSION}.hkstruct.json`;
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
        if (nextInputs && typeof nextInputs.spanM === 'number') {
          setInputs(nextInputs, null);
        }
      } catch {
        alert('無法讀取專案檔案，請確認為有效的 .hkstruct.json 格式。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleShareUrl = async () => {
    const url = encodeShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      window.prompt('複製以下分享網址（含所有滑桿參數）：', url);
    }
  };

  const viewModes: { id: ViewMode3D; label: string; icon: typeof Eye }[] = [
    { id: 'rebar', label: '3D 鋼筋籠', icon: Eye },
    { id: 'deformed', label: '放大變形', icon: Activity },
    { id: 'heatmap', label: '應力雲圖', icon: Flame },
  ];

  const roadmapTabs = [
    { id: 'beam', label: 'Beam 梁', active: true },
    { id: 'column', label: 'Column 柱 (v0.2)', active: false },
    { id: 'slab', label: 'Slab 樓板 (v0.3)', active: false },
    { id: 'wall', label: 'Wall 牆 (v0.6)', active: false },
    { id: 'staircase', label: 'Staircase 樓梯 (v0.7)', active: false },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Top Header Bar (hidden on print) */}
      <header className="print:hidden sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow">
              <Box className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
                HKStructViz
              </h1>
              <p className="text-[10px] text-slate-400">
                香港屋宇署 CoP 互動式 3D 結構分析平台
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1 ml-2 pl-3 border-l border-slate-800">
            {roadmapTabs.map((tab) => (
              <span
                key={tab.id}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  tab.active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'text-slate-500 cursor-not-allowed'
                }`}
              >
                {tab.label}
              </span>
            ))}
          </nav>
        </div>

        {/* Right Actions & Version Badge */}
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
            title="匯入 .hkstruct.json"
          >
            <Upload className="h-3.5 w-3.5" /> 匯入
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            title="匯出 .hkstruct.json"
          >
            <Download className="h-3.5 w-3.5" /> 匯出
          </button>
          <button
            type="button"
            onClick={handleShareUrl}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            {copiedUrl ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" /> 已複製連結
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" /> 分享參數
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Printer className="h-3.5 w-3.5" /> 列印 BD 計算書
          </button>

          {/* Clickable Version Badge -> Opens Changelog Modal */}
          <button
            type="button"
            onClick={() => setChangelogOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/40 bg-violet-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-violet-300 hover:bg-violet-500/25 transition-colors"
            title="點擊查看每一版本的優化、更新與移除總結"
          >
            <GitBranch className="h-3.5 w-3.5" />
            v{LATEST_VERSION}
            <span className="hidden sm:inline text-[10px] text-violet-400">· 更新日誌</span>
          </button>
        </div>
      </header>

      {/* Main Tri-Pane Workspace (hidden on print) */}
      <main className="print:hidden flex-1 grid grid-cols-1 lg:grid-cols-[290px_1fr_360px] xl:grid-cols-[310px_1fr_400px] min-h-0">
        {/* Left: Parametric Slider Deck */}
        <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
          <ParamSidebar
            inputs={inputs}
            activePreset={activePreset}
            onChange={updateInput}
            onApplyPreset={applyPreset}
          />
        </div>

        {/* Center: 3D Model + Force Diagrams */}
        <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto">
          {/* Quick Engineering KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">主控彎矩 MEd / Mu</div>
              <div className="font-mono text-sm font-bold text-rose-300">
                {result.governingMoment_kNm.toFixed(1)} / {result.flexure.Mu_cap_kNm.toFixed(0)} kNm
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">建議縱向主筋 (As)</div>
              <div className="font-mono text-sm font-bold text-sky-300">
                {result.flexure.barCount}T{inputs.mainBarDia} ({result.flexure.As_prov_mm2.toFixed(0)} mm²)
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">抗剪箍筋配置 (Cl. 6.1.2.5)</div>
              <div className="font-mono text-sm font-bold text-emerald-300">
                {result.shear.status === 'FAIL_WEB_CRUSHING'
                  ? 'FAIL (v > vmax)'
                  : `T${inputs.linkDia}-${result.shear.sv_mm} (2L)`}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
              <div className="text-[10px] text-slate-400">跨高比 L/d (Cl. 7.3.4)</div>
              <div
                className={`font-mono text-sm font-bold ${
                  result.deflection.pass ? 'text-emerald-300' : 'text-red-400'
                }`}
              >
                {result.deflection.actualRatio.toFixed(1)} / {result.deflection.allowableRatio.toFixed(1)}
              </div>
            </div>
          </div>

          {/* 3D Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {viewModes.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode3D(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                      viewMode3D === m.id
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
                  checked={showNeutralAxis}
                  onChange={toggleNeutralAxis}
                  className="accent-amber-500"
                />
                中性軸平面 (x={result.flexure.x_mm.toFixed(0)}mm)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLoadArrows}
                  onChange={toggleLoadArrows}
                  className="accent-amber-500"
                />
                荷載箭頭
              </label>
            </div>
          </div>

          {/* 3D Viewport */}
          <div className="h-[320px] sm:h-[360px] lg:flex-1 lg:min-h-[300px]">
            <BeamViewport3D
              inputs={inputs}
              result={result}
              viewMode={viewMode3D}
              showNeutralAxis={showNeutralAxis}
              showLoadArrows={showLoadArrows}
              hoverX={hoverX}
            />
          </div>

          {/* Synchronized BMD / SFD / AFD */}
          <ForceDiagrams
            inputs={inputs}
            result={result}
            hoverX={hoverX}
            onHoverX={setHoverX}
          />
        </section>

        {/* Right: HK BD CoP Provenance Drawer */}
        <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden">
          <CopDrawer
            result={result}
            selectedStepId={selectedStepId}
            onSelectStep={setSelectedStepId}
          />
        </div>
      </main>

      {/* Print-Only A4 BD-Style Calculation Sheet */}
      <section className="hidden print:block p-6 bg-white text-slate-900 text-xs">
        <div className="border-2 border-slate-900 p-3 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-base font-bold">
              HKStructViz — Reinforced Concrete Beam Design Calculation Sheet
            </h1>
            <p className="text-[11px] text-slate-600">
              Design Standard: HK Buildings Department CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022–2024 Amend.) & CoP DIL 2011 (2021 Ed.)
            </p>
          </div>
          <div className="text-right font-mono text-[11px]">
            <div>Version: v{LATEST_VERSION} ({GIT_SHA})</div>
            <div>Date: {new Date().toISOString().slice(0, 10)}</div>
            <div>Status: {result.overallStatus}</div>
          </div>
        </div>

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
            {result.steps.map((step) => (
              <tr key={step.stepId}>
                <td className="border border-slate-700 p-2 align-top space-y-1">
                  <div className="font-bold">
                    {step.title} — [{step.status}]
                  </div>
                  <div>
                    <MathBlock latex={step.formulaLatex} />
                  </div>
                  <div>
                    <MathBlock latex={step.substitutionLatex} />
                  </div>
                  {step.note && <div className="text-slate-600">{step.note}</div>}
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
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
        gitSha={GIT_SHA}
      />
    </div>
  );
}

export default App;
