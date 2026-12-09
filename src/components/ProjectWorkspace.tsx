import { useMemo } from 'react';
import { lazy, Suspense, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  GitMerge,
  Layers,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  evaluateProjectModel,
  type BeamResolvedSummary,
  type FlangeWeightOwnership,
  type ProjectBeamNode,
  type ProjectEvaluationResult,
  type ProjectSlabNode,
} from '../engine/projectTransferSolver';
import {
  DEFAULT_MULTI_STOREY_WIND,
  evaluateMultiStoreyWind,
  type MultiStoreyColumnDemand,
  type MultiStoreyWindOptions,
} from '../engine/projectWindMultiStorey';
import { useProjectStore } from '../store/useProjectStore';
import { invalidSectionGeometry } from '../engine/geometryValidation';
import { BlockedSectionGeometry } from './BlockedSectionGeometry';

const CombinedProjectReportModal = lazy(() =>
  import('./CombinedProjectReportModal').then((m) => ({ default: m.CombinedProjectReportModal }))
);

interface ProjectWorkspaceProps {
  version: string;
  sha: string;
  onSendSlabToSlab?: (slab: ProjectSlabNode) => void;
  onSendBeamToBeam?: (beam: ProjectBeamNode, beamSum: BeamResolvedSummary) => void;
  onSendColumnToColumn?: (colId: string, multiCol: MultiStoreyColumnDemand) => void;
  onSendColumnToPadFooting?: (
    colId: string,
    evalResult: ProjectEvaluationResult,
    multiCol?: MultiStoreyColumnDemand
  ) => void;
}

function DualInput({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-300">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            step={step}
            min={min}
            max={max}
            value={Number(value.toFixed(2))}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
            }}
            className="w-[74px] rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-right font-mono text-xs text-sky-300"
          />
          <span className="text-[10px] text-slate-400 w-9">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500 h-1.5"
      />
    </div>
  );
}

export function ProjectWorkspace(props: ProjectWorkspaceProps) {
  const model = useProjectStore(state => state.model);
  const beam = model.beams.find(node => invalidSectionGeometry('beam', node));
  if (beam) return <BlockedSectionGeometry scope="project" element="beam" inputs={model}
    message={`${beam.id}: ${invalidSectionGeometry('beam', beam)}`} version={props.version} sha={props.sha}
    onRepair={value => useProjectStore.getState().updateBeam(beam.id, { depthMm: value })}
    onReset={() => useProjectStore.getState().resetBenchmark()} />;
  return <SolvedProjectWorkspace {...props} />;
}

function SolvedProjectWorkspace({
  version,
  sha,
  onSendSlabToSlab,
  onSendBeamToBeam,
  onSendColumnToColumn,
  onSendColumnToPadFooting,
}: ProjectWorkspaceProps) {
  const store = useProjectStore();
  const { model, selectedNodeId, previewOpen, lastError, lastActionNotice } = store;
  const [windCfg, setWindCfg] = useState<MultiStoreyWindOptions>(DEFAULT_MULTI_STOREY_WIND);
  const [combinedReportOpen, setCombinedReportOpen] = useState(false);

  const evalRes = useMemo(() => evaluateProjectModel(model), [model]);
  const multiStoreyRes = useMemo(
    () => evaluateMultiStoreyWind(model, evalRes, windCfg),
    [model, evalRes, windCfg]
  );
  const ulsEq = evalRes.equilibriumByCase.find((e) => e.caseId === 'ULS1') ?? evalRes.equilibriumByCase[0];
  const slsEq = evalRes.equilibriumByCase.find((e) => e.caseId === 'SLS1');
  const staleCount = evalRes.transferRecords.filter((r) => r.status === 'stale').length;

  const selectedSlab = model.slabs.find((s) => s.id === selectedNodeId);
  const selectedBeam = model.beams.find((b) => b.id === selectedNodeId);
  const selectedCol = model.columns.find((c) => c.id === selectedNodeId);
  const selectedBeamSum = selectedBeam ? evalRes.beamSummaries[selectedBeam.id] : undefined;
  const selectedColSum = selectedCol ? evalRes.columnSummaries[selectedCol.id] : undefined;

  const allNodes = [
    ...model.slabs.map((s) => ({ id: s.id, kind: 'Slab 板', stale: false })),
    ...model.beams.map((b) => ({ id: b.id, kind: 'Beam 梁', stale: evalRes.beamSummaries[b.id]?.isStale ?? false })),
    ...model.columns.map((c) => ({ id: c.id, kind: 'Col 柱', stale: evalRes.columnSummaries[c.id]?.isStale ?? false })),
  ];

  const isHighlighted = (nodeId: string) => {
    if (selectedNodeId === nodeId) return true;
    if (selectedColSum) {
      return selectedColSum.tracePaths.some((p) => p.includes(nodeId));
    }
    if (selectedBeam) {
      return model.links.some(
        (l) => (l.sourceId === nodeId && l.targetId === selectedBeam.id) || (l.sourceId === selectedBeam.id && l.targetId === nodeId)
      );
    }
    return false;
  };

  return (
    <main
      className="flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
      data-testid="project-workspace"
    >
      {/* 1. LEFT PANE: Parametric Controls */}
      <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:hidden">
        <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                工程模型 · Project Model
              </h2>
              <button
                type="button"
                onClick={store.resetBenchmark}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:border-sky-500"
              >
                <RefreshCw className="h-3 w-3" /> 還原基準 HK-PROJ-01
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              首版範圍：單層、純重力、均布荷載（單向簡支板 S1 → 兩條簡支梁 B1/B2 → 四條支柱 C1–C4）。不自動分配剛架端彎矩或風載，亦不把包絡結果當作單一同時作用傳送。
            </p>
          </div>

          {/* Node Selector */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <GitMerge className="h-3.5 w-3.5 text-sky-400" />
              構件選擇 · Select Node
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {allNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => store.setSelectedNodeId(n.id)}
                  className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                    selectedNodeId === n.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : n.stale
                      ? 'border-amber-500/60 bg-amber-950/30 text-amber-200'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-mono text-xs font-bold flex items-center justify-between">
                    {n.id}
                    {n.stale && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="待重算 Stale" />}
                  </div>
                  <div className="text-[9px] text-slate-400">{n.kind}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Node Editor */}
          <div className="border-t border-slate-800 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                {selectedNodeId} 參數 · Parameters
              </span>
              <button
                type="button"
                onClick={() => store.attemptDeleteNode(selectedNodeId)}
                title="測試上游構件刪除保護 / Test upstream delete guard"
                className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-950/20 px-1.5 py-0.5 text-[10px] text-red-300 hover:bg-red-950/40"
              >
                <Trash2 className="h-3 w-3" /> 刪除保護測試
              </button>
            </div>

            {selectedSlab && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-sky-300">{selectedSlab.label} (Rev {selectedSlab.revision})</div>
                <DualInput
                  label="單向短跨 Short Span Lx"
                  unit="m"
                  value={selectedSlab.spanShortM}
                  min={2}
                  max={8}
                  step={0.1}
                  onChange={(v) => store.updateSlab(selectedSlab.id, { spanShortM: v })}
                />
                <DualInput
                  label="支承邊長 Length Ly"
                  unit="m"
                  value={selectedSlab.lengthLongM}
                  min={3}
                  max={12}
                  step={0.1}
                  onChange={(v) => store.updateSlab(selectedSlab.id, { lengthLongM: v })}
                />
                <DualInput
                  label="恆載總面荷載 Gk (含板自重)"
                  unit="kPa"
                  value={selectedSlab.gkTotalKPa}
                  min={0.5}
                  max={25}
                  step={0.1}
                  onChange={(v) => store.updateSlab(selectedSlab.id, { gkTotalKPa: v })}
                />
                <DualInput
                  label="活載面荷載 Qk (Imposed)"
                  unit="kPa"
                  value={selectedSlab.qkKPa}
                  min={0}
                  max={15}
                  step={0.1}
                  onChange={(v) => store.updateSlab(selectedSlab.id, { qkKPa: v })}
                />
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSlab.includesSelfWeight}
                    onChange={(e) => store.updateSlab(selectedSlab.id, { includesSelfWeight: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Gk 已包含板自重（避免下游重覆計重）
                </label>
                {onSendSlabToSlab && (
                  <button
                    type="button"
                    onClick={() => onSendSlabToSlab(selectedSlab)}
                    className="w-full rounded-md border border-sky-500/50 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    將 {selectedSlab.id} 參數傳送至樓板模組 · Send to Slab →
                  </button>
                )}
              </div>
            )}

            {selectedBeam && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-sky-300">{selectedBeam.label} (Rev {selectedBeam.revision})</div>
                <DualInput
                  label="簡支跨度 Span L"
                  unit="m"
                  value={selectedBeam.spanM}
                  min={3}
                  max={12}
                  step={0.1}
                  onChange={(v) => store.updateBeam(selectedBeam.id, { spanM: v })}
                />
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBeam.includeExtraSelfWeight}
                      onChange={(e) =>
                        store.updateBeam(selectedBeam.id, { includeExtraSelfWeight: e.target.checked })
                      }
                      className="accent-amber-500"
                    />
                    計入本梁額外自重 Include Extra Beam SW
                  </label>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 block">
                      T 梁翼緣自重歸屬 Flange Weight Ownership
                    </label>
                    <select
                      value={selectedBeam.flangeWeightOwnership}
                      onChange={(e) =>
                        store.updateBeam(selectedBeam.id, {
                          flangeWeightOwnership: e.target.value as FlangeWeightOwnership,
                        })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                    >
                      <option value="in-slab">翼緣已計入樓板（僅補計梁肋下垂 h-hf）· In-Slab</option>
                      <option value="web-drop-only">僅計梁肋下垂（h - hf）· Web Drop Only</option>
                      <option value="full-beam">計整截面矩形梁（bw × h）· Full Beam</option>
                    </select>
                  </div>
                </div>
                <DualInput
                  label="梁寬 Web Width bw"
                  unit="mm"
                  value={selectedBeam.widthMm}
                  min={200}
                  max={800}
                  step={25}
                  onChange={(v) => store.updateBeam(selectedBeam.id, { widthMm: v })}
                />
                <DualInput
                  label="梁高 Overall Depth h"
                  unit="mm"
                  value={selectedBeam.depthMm}
                  min={300}
                  max={1200}
                  step={25}
                  onChange={(v) => store.updateBeam(selectedBeam.id, { depthMm: v })}
                />
                <DualInput
                  label="本構件額外恆載 Local Extra Gk"
                  unit="kN/m"
                  value={selectedBeam.localExtraGkLineKNm}
                  min={0}
                  max={50}
                  step={0.5}
                  onChange={(v) => store.updateBeam(selectedBeam.id, { localExtraGkLineKNm: v })}
                />
                <DualInput
                  label="本構件額外活載 Local Extra Qk"
                  unit="kN/m"
                  value={selectedBeam.localExtraQkLineKNm}
                  min={0}
                  max={30}
                  step={0.5}
                  onChange={(v) => store.updateBeam(selectedBeam.id, { localExtraQkLineKNm: v })}
                />
                {onSendBeamToBeam && selectedBeamSum && (
                  <button
                    type="button"
                    disabled={evalRes.printBlocked}
                    onClick={() => onSendBeamToBeam(selectedBeam, selectedBeamSum)}
                    className="w-full rounded-md border border-sky-500/50 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                  >
                    將 {selectedBeam.id} 合計線荷載傳送至梁模組 · Send to Beam →
                  </button>
                )}
              </div>
            )}

            {selectedCol && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-sky-300">{selectedCol.label} (Rev {selectedCol.revision})</div>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCol.includeExtraSelfWeight}
                    onChange={(e) =>
                      store.updateColumn(selectedCol.id, { includeExtraSelfWeight: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                  計入本柱自重 Include Column SW (24.5 kN/m³)
                </label>
                <DualInput
                  label="本柱額外集中恆載 Local Extra Gk"
                  unit="kN"
                  value={selectedCol.localExtraGkKN}
                  min={0}
                  max={2000}
                  step={5}
                  onChange={(v) => store.updateColumn(selectedCol.id, { localExtraGkKN: v })}
                />
                <DualInput
                  label="本柱額外集中活載 Local Extra Qk"
                  unit="kN"
                  value={selectedCol.localExtraQkKN}
                  min={0}
                  max={1000}
                  step={5}
                  onChange={(v) => store.updateColumn(selectedCol.id, { localExtraQkKN: v })}
                />
                {onSendColumnToPadFooting && (
                  <div className="space-y-1.5">
                    {onSendColumnToColumn && multiStoreyRes.columns[selectedCol.id] && (
                      <button
                        type="button"
                        disabled={evalRes.printBlocked}
                        onClick={() => onSendColumnToColumn(selectedCol.id, multiStoreyRes.columns[selectedCol.id])}
                        className="w-full rounded-md border border-sky-500/50 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                      >
                        將 {selectedCol.id} ({windCfg.storeys}F+風載) 傳送至柱模組 · Send to Column →
                      </button>
                    )}
                  <button
                    type="button"
                    disabled={evalRes.printBlocked}
                    onClick={() =>
                      onSendColumnToPadFooting(selectedCol.id, evalRes, multiStoreyRes.columns[selectedCol.id])
                    }
                    className="w-full rounded-md border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
                  >
                    將 {selectedCol.id} ({windCfg.storeys}F+風剪力) 傳送至獨立基礎 · Send to Pad Footing →
                  </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Phase 3: Multi-Storey (DIL Table 3.12) & CoP Wind Effects 2019 Controls */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Wind className="h-3.5 w-3.5" />
                多層框架與風荷載 · Wind 2019
              </span>
              <label className="flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={windCfg.enableWind2019}
                  onChange={(e) => setWindCfg((c) => ({ ...c, enableWind2019: e.target.checked }))}
                  className="accent-sky-500"
                />
                啟用風載
              </label>
            </div>
            <DualInput
              label="樓層數 Storeys (DIL Table 3.12)"
              unit="層"
              value={windCfg.storeys}
              min={1}
              max={10}
              step={1}
              onChange={(v) => setWindCfg((c) => ({ ...c, storeys: Math.round(v) }))}
            />
            <DualInput
              label="標準層高 Storey Height"
              unit="m"
              value={windCfg.storeyHeightM}
              min={2.8}
              max={6.0}
              step={0.1}
              onChange={(v) => setWindCfg((c) => ({ ...c, storeyHeightM: v }))}
            />
            <DualInput
              label="地形放大係數 S_t (Cl. 3.3)"
              unit="—"
              value={windCfg.topographyFactorSt}
              min={1.0}
              max={1.6}
              step={0.05}
              onChange={(v) => setWindCfg((c) => ({ ...c, topographyFactorSt: v }))}
            />
            <DualInput
              label="力係數 C_f (Table 4.1)"
              unit="—"
              value={windCfg.forceCoeffCf}
              min={0.8}
              max={1.6}
              step={0.05}
              onChange={(v) => setWindCfg((c) => ({ ...c, forceCoeffCf: v }))}
            />
            <button
              type="button"
              data-testid="open-combined-report-btn"
              onClick={() => setCombinedReportOpen(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-violet-500/50 bg-violet-500/20 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/30"
            >
              <FileText className="h-3.5 w-3.5" />
              生成跨構件整套 A4 計算書 · Combined BD Report
            </button>
          </div>

          {lastError && (
            <div role="alert" className="rounded-lg border border-red-500/50 bg-red-950/40 p-2.5 text-xs text-red-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-red-300">
                <ShieldAlert className="h-4 w-4 shrink-0" /> 防錯守衛攔截 · Guard Blocked ({lastError.code})
              </div>
              <div>{lastError.messageZh}</div>
              <div className="text-[10px] text-red-300/80">{lastError.messageEn}</div>
            </div>
          )}

          {lastActionNotice && !lastError && (
            <div className="rounded-lg border border-sky-500/30 bg-sky-950/30 p-2.5 text-[11px] text-sky-200">
              {lastActionNotice}
            </div>
          )}
        </aside>
      </div>

      {/* 2. CENTER PANE: Equilibrium KPI + Load-Path Diagram + Preview Confirm + Node Tables */}
      <section className="flex flex-col gap-3 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0">
        {/* Print-only Header */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-2 mb-3 text-slate-900">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">HKStructViz v{version} · 重力荷載傳遞檢核表 (Project Model)</h2>
            <span className="font-mono text-xs">{model.projectId} · {sha}</span>
          </div>
          <p className="text-xs text-slate-700">{model.projectName}</p>
        </div>

        {/* Fail-Closed Stale Alert (Screen & Print) */}
        {evalRes.printBlocked && (
          <div
            role="alert"
            data-testid="project-stale-alert"
            className="rounded-xl border border-amber-500/60 bg-amber-950/40 p-3 text-amber-100 print:border-red-700 print:bg-white print:text-red-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="h-4 w-4 text-amber-400 print:text-red-700" />
                上游已變更 — 受影響下游標記「待重算 Stale」並封鎖列印 ({evalRes.staleNodeIds.join(', ')})
              </div>
              <button
                type="button"
                data-testid="open-transfer-preview"
                onClick={() => store.setPreviewOpen(!previewOpen)}
                className="print:hidden rounded-md border border-amber-400 bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                {previewOpen ? '收起傳力預覽' : '預覽並確認傳力 · Preview & Confirm'}
              </button>
            </div>
            <p className="mt-1 text-xs text-amber-200/90 print:text-red-800">
              為避免舊的計算表或 PASS 結論誤用，在用戶檢查來源、方向、單位與分項係數並按下「確認同步傳力」前，A4 列印結果輸出已被封鎖。
            </p>
          </div>
        )}

        {/* Transfer Confirmation Preview Drawer */}
        {previewOpen && (
          <div className="print:hidden rounded-xl border border-sky-500/50 bg-slate-900 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-300">
                傳力預覽確認 · Transfer Preview (方向轉換、單位與各工況同步數值)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => store.setPreviewOpen(false)}
                  className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300"
                >
                  取消 Cancel
                </button>
                <button
                  type="button"
                  data-testid="confirm-transfers-btn"
                  onClick={store.confirmAllPendingTransfers}
                  className="rounded bg-emerald-600 hover:bg-emerald-500 px-3 py-1 text-xs font-semibold text-white"
                >
                  確認同步傳力（原地更新不重複）· Confirm Sync
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-left">
                    <th className="py-1 pr-2">ID</th>
                    <th className="py-1 pr-2">方向與符號轉換 Sign Flip</th>
                    <th className="py-1 pr-2 text-right">Gk / Qk</th>
                    <th className="py-1 pr-2 text-right">SLS / ULS</th>
                    <th className="py-1">狀態</th>
                  </tr>
                </thead>
                <tbody>
                  {evalRes.transferRecords.map((r) => {
                    const slsV = r.caseActions.find((c) => c.caseId === 'SLS1')?.value;
                    const ulsV = r.caseActions.find((c) => c.caseId === 'ULS1')?.value;
                    return (
                      <tr key={r.transferId} className="border-b border-slate-800/60">
                        <td className="py-1.5 pr-2 font-mono text-sky-300">{r.transferId}</td>
                        <td className="py-1.5 pr-2 text-slate-300">{r.signConversion}</td>
                        <td className="py-1.5 pr-2 text-right font-mono text-slate-200">
                          {r.gkValue !== null ? r.gkValue.toFixed(2) : '—'} / {r.qkValue !== null ? r.qkValue.toFixed(2) : '—'} {r.unit}
                        </td>
                        <td className="py-1.5 pr-2 text-right font-mono text-emerald-300">
                          {slsV !== null && slsV !== undefined ? slsV.toFixed(2) : 'BLOCKED'} /{' '}
                          {ulsV !== null && ulsV !== undefined ? ulsV.toFixed(2) : '—'} {r.unit}
                        </td>
                        <td className="py-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              r.status === 'stale' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {r.status === 'stale' ? '將原地更新' : '已同步'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Hide stale calculations on print when blocked */}
        <div className={evalRes.printBlocked ? 'print:hidden space-y-3' : 'space-y-3'}>
          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
              <div className="text-[10px] text-slate-400 print:text-slate-600">ULS 總外荷載 / 四柱總軸力</div>
              <div className="font-mono text-sm font-bold text-rose-300 print:text-slate-900">
                {ulsEq ? `${ulsEq.totalAppliedDownKN.toFixed(2)} / ${ulsEq.totalColumnDownKN?.toFixed(2) ?? '—'} kN` : '—'}
              </div>
              <div className="text-[10px] text-slate-400">
                SLS: {slsEq?.totalAppliedDownKN.toFixed(2) ?? '—'} kN
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
              <div className="text-[10px] text-slate-400 print:text-slate-600">全球垂直平衡殘差 Residual</div>
              <div
                className={`font-mono text-sm font-bold ${
                  ulsEq?.balanced ? 'text-emerald-300 print:text-emerald-800' : 'text-red-400'
                }`}
              >
                {ulsEq?.residualKN !== null && ulsEq?.residualKN !== undefined
                  ? `${ulsEq.residualKN.toFixed(4)} kN`
                  : 'BLOCKED'}
              </div>
              <div className="text-[10px] text-slate-400">
                {ulsEq?.balanced ? '≤ 0.0001 kN · BALANCED' : '未平衡 / Unbalanced'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
              <div className="text-[10px] text-slate-400 print:text-slate-600">傳力同步狀態 Sync Status</div>
              <div
                className={`font-mono text-sm font-bold ${
                  staleCount > 0 ? 'text-amber-300' : 'text-emerald-300 print:text-emerald-800'
                }`}
              >
                {evalRes.transferRecords.length - staleCount} / {evalRes.transferRecords.length}{' '}
                {staleCount > 0 ? 'STALE' : 'SYNCED'}
              </div>
              <div className="text-[10px] text-slate-400">DAG 無環 · 同時多工況</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
              <div className="text-[10px] text-slate-400 print:text-slate-600">當前所選構件 {selectedNodeId}</div>
              <div className="font-mono text-sm font-bold text-sky-300 print:text-slate-900">
                {selectedColSum
                  ? `ULS ${selectedColSum.caseTotals.find((c) => c.caseId === 'ULS1')?.totalDownKN?.toFixed(2) ?? '—'} kN`
                  : selectedBeamSum
                  ? `Gk ${selectedBeamSum.totalGkLineKNm.toFixed(2)} kN/m`
                  : selectedSlab
                  ? `Gk ${selectedSlab.gkTotalKPa.toFixed(2)} kPa`
                  : '—'}
              </div>
              <div className="text-[10px] text-slate-400">
                {selectedColSum
                  ? `SLS ${selectedColSum.caseTotals.find((c) => c.caseId === 'SLS1')?.totalDownKN?.toFixed(2) ?? '—'} kN`
                  : selectedBeamSum
                  ? `Qk ${selectedBeamSum.totalQkLineKNm.toFixed(2)} kN/m`
                  : selectedSlab
                  ? `${selectedSlab.spanShortM.toFixed(1)}m × ${selectedSlab.lengthLongM.toFixed(1)}m`
                  : ''}
              </div>
            </div>
          </div>

          {/* Interactive SVG Gravity Load-Path Plan & Topology */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 print:border-slate-300 print:bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="text-xs font-semibold text-slate-200 print:text-slate-900">
                重力傳力平面與拓撲圖 · Interactive Gravity Load-Path Schematic (點擊構件檢視溯源鏈)
              </div>
              <button
                type="button"
                onClick={() => store.setPreviewOpen(!previewOpen)}
                className="print:hidden rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-sky-300 hover:border-sky-500"
              >
                檢視傳力預覽表 Preview
              </button>
            </div>
            <svg viewBox="0 0 680 270" className="w-full h-auto select-none" role="img" aria-label="S1 to B1/B2 to C1..C4 Load Path">
              {/* Background grid */}
              <rect x="0" y="0" width="680" height="270" rx="10" fill="#020617" className="print:fill-slate-50" />

              {/* Slab S1 Area */}
              <g onClick={() => store.setSelectedNodeId('S1')} className="cursor-pointer">
                <rect
                  x="130"
                  y="55"
                  width="420"
                  height="160"
                  rx="6"
                  fill={isHighlighted('S1') ? 'rgba(56,189,248,0.16)' : 'rgba(30,41,59,0.55)'}
                  stroke={selectedNodeId === 'S1' ? '#38bdf8' : '#475569'}
                  strokeWidth={selectedNodeId === 'S1' ? 2.5 : 1.5}
                />
                {/* Tributary center split line */}
                <line x1="130" y1="135" x2="550" y2="135" stroke="#64748b" strokeDasharray="6 4" strokeWidth="1.2" />
                {/* 1-way spanning arrows */}
                <line x1="340" y1="128" x2="340" y2="70" stroke="#38bdf8" strokeWidth="1.8" />
                <polygon points="340,64 335,74 345,74" fill="#38bdf8" />
                <line x1="340" y1="142" x2="340" y2="200" stroke="#38bdf8" strokeWidth="1.8" />
                <polygon points="340,206 335,196 345,196" fill="#38bdf8" />
                <text x="340" y="114" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">
                  S1 單向板 ({model.slabs[0]?.spanShortM.toFixed(1)}m × {model.slabs[0]?.lengthLongM.toFixed(1)}m)
                </text>
                <text x="340" y="156" textAnchor="middle" fill="#94a3b8" fontSize="11">
                  Gk={model.slabs[0]?.gkTotalKPa.toFixed(2)} kPa · Qk={model.slabs[0]?.qkKPa.toFixed(2)} kPa · 各分擔 {(model.slabs[0]?.spanShortM / 2).toFixed(2)}m
                </text>
              </g>

              {/* Beam B1 (top edge) */}
              <g onClick={() => store.setSelectedNodeId('B1')} className="cursor-pointer">
                <rect
                  x="130"
                  y="36"
                  width="420"
                  height="22"
                  rx="4"
                  fill={evalRes.beamSummaries.B1?.isStale ? '#78350f' : isHighlighted('B1') ? '#0369a1' : '#1e293b'}
                  stroke={selectedNodeId === 'B1' ? '#38bdf8' : '#64748b'}
                  strokeWidth={selectedNodeId === 'B1' ? 2.5 : 1.5}
                />
                <text x="340" y="51" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                  B1 (L={model.beams[0]?.spanM.toFixed(1)}m) · Total Gk={evalRes.beamSummaries.B1?.totalGkLineKNm.toFixed(2)} / Qk={evalRes.beamSummaries.B1?.totalQkLineKNm.toFixed(2)} kN/m
                </text>
              </g>

              {/* Beam B2 (bottom edge) */}
              <g onClick={() => store.setSelectedNodeId('B2')} className="cursor-pointer">
                <rect
                  x="130"
                  y="212"
                  width="420"
                  height="22"
                  rx="4"
                  fill={evalRes.beamSummaries.B2?.isStale ? '#78350f' : isHighlighted('B2') ? '#0369a1' : '#1e293b'}
                  stroke={selectedNodeId === 'B2' ? '#38bdf8' : '#64748b'}
                  strokeWidth={selectedNodeId === 'B2' ? 2.5 : 1.5}
                />
                <text x="340" y="227" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                  B2 (L={model.beams[1]?.spanM.toFixed(1)}m) · Total Gk={evalRes.beamSummaries.B2?.totalGkLineKNm.toFixed(2)} / Qk={evalRes.beamSummaries.B2?.totalQkLineKNm.toFixed(2)} kN/m
                </text>
              </g>

              {/* Columns C1..C4 */}
              {[
                { id: 'C1', cx: 112, cy: 47, align: 'end', tx: 92 },
                { id: 'C2', cx: 568, cy: 47, align: 'start', tx: 588 },
                { id: 'C3', cx: 112, cy: 223, align: 'end', tx: 92 },
                { id: 'C4', cx: 568, cy: 223, align: 'start', tx: 588 },
              ].map((pos) => {
                const cSum = evalRes.columnSummaries[pos.id];
                const ulsV = cSum?.caseTotals.find((x) => x.caseId === 'ULS1')?.totalDownKN;
                const slsV = cSum?.caseTotals.find((x) => x.caseId === 'SLS1')?.totalDownKN;
                return (
                  <g key={pos.id} onClick={() => store.setSelectedNodeId(pos.id)} className="cursor-pointer">
                    <rect
                      x={pos.cx - 16}
                      y={pos.cy - 16}
                      width="32"
                      height="32"
                      rx="5"
                      fill={cSum?.isStale ? '#b45309' : selectedNodeId === pos.id ? '#0284c7' : '#0f172a'}
                      stroke={selectedNodeId === pos.id ? '#7dd3fc' : '#10b981'}
                      strokeWidth="2"
                    />
                    <text x={pos.cx} y={pos.cy + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">
                      {pos.id}
                    </text>
                    <text x={pos.tx} y={pos.cy - 2} textAnchor={pos.align as 'start' | 'end'} fill="#fda4af" fontSize="10" fontWeight="700">
                      ULS {ulsV !== null && ulsV !== undefined ? ulsV.toFixed(1) : '—'} kN
                    </text>
                    <text x={pos.tx} y={pos.cy + 12} textAnchor={pos.align as 'start' | 'end'} fill="#94a3b8" fontSize="9.5">
                      SLS {slsV !== null && slsV !== undefined ? slsV.toFixed(1) : '—'} kN
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Column/Beam Traceable Breakdown (Transferred vs Local Strictly Separated) */}
          {selectedColSum && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2 print:border-slate-300 print:bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-sky-300 print:text-slate-900">
                  {selectedColSum.columnId} 傳入荷載 vs 本構件荷載明細 · Transferred vs Local Breakdown
                </h3>
                <span className="text-[11px] font-mono text-emerald-300 print:text-slate-700">
                  溯源鏈：{selectedColSum.tracePaths.join(' | ')}
                </span>
              </div>
              <div className="text-[11px] text-amber-300/90 print:text-slate-700">
                端彎矩狀態 Mx / My：{selectedColSum.momentsStatus === 'not_provided' ? '未提供（Not provided — 首版僅傳遞重力軸壓，請勿誤當無彎矩剛架柱）' : '鉸接對中零彎矩'}
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-left">
                    <th className="py-1">工況 Load Case</th>
                    <th className="py-1 text-right">傳入軸壓 Transferred (+Down)</th>
                    <th className="py-1 text-right">本柱自重+額外 Local (+Down)</th>
                    <th className="py-1 text-right">柱底合計 Total (+Down)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedColSum.caseTotals.map((ct) => (
                    <tr key={ct.caseId} className="border-b border-slate-800/50">
                      <td className="py-1.5 font-medium text-slate-200 print:text-slate-900">{ct.caseName}</td>
                      <td className="py-1.5 text-right font-mono text-sky-300 print:text-slate-800">
                        {ct.transferredDownKN !== null ? `${ct.transferredDownKN.toFixed(2)} kN` : 'BLOCKED'}
                      </td>
                      <td className="py-1.5 text-right font-mono text-slate-300 print:text-slate-800">
                        {ct.localDownKN.toFixed(2)} kN
                      </td>
                      <td className="py-1.5 text-right font-mono font-bold text-rose-300 print:text-slate-900">
                        {ct.totalDownKN !== null ? `${ct.totalDownKN.toFixed(2)} kN` : ct.blockedReason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedBeamSum && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2 print:border-slate-300 print:bg-white">
              <h3 className="text-xs font-bold text-sky-300 print:text-slate-900">
                {selectedBeamSum.beamId} 傳入均布線荷載 vs 本梁附加荷載 · Transferred vs Local Line Loads
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                <div className="rounded bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">板傳入 Gk / Qk</div>
                  <div className="text-sky-300 font-bold">
                    {selectedBeamSum.transferredGkLineKNm.toFixed(2)} / {selectedBeamSum.transferredQkLineKNm.toFixed(2)} kN/m
                  </div>
                </div>
                <div className="rounded bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">本梁額外自重 SW</div>
                  <div className="text-amber-300 font-bold">{selectedBeamSum.localExtraSelfWeightGkKNm.toFixed(3)} kN/m</div>
                </div>
                <div className="rounded bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">合計線荷載 Total</div>
                  <div className="text-rose-300 font-bold">
                    {selectedBeamSum.totalGkLineKNm.toFixed(2)} / {selectedBeamSum.totalQkLineKNm.toFixed(2)} kN/m
                  </div>
                </div>
                <div className="rounded bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">左右支座反力 R_G / R_Q</div>
                  <div className="text-emerald-300 font-bold">
                    {selectedBeamSum.reactionLeftGkKN.toFixed(2)} / {selectedBeamSum.reactionLeftQkKN.toFixed(2)} kN
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Global Equilibrium Summary Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2 print:border-slate-300 print:bg-white">
            <h3 className="text-xs font-bold text-slate-200 print:text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              全模型垂直平衡檢核 · Global Vertical Equilibrium Audit (Tolerance ≤ 0.0001 kN)
            </h3>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-left">
                  <th className="py-1">工況 Case</th>
                  <th className="py-1 text-right">總外荷載 ΣF_applied</th>
                  <th className="py-1 text-right">四柱總軸力 ΣN_cols</th>
                  <th className="py-1 text-right">殘差 |ΔF|</th>
                  <th className="py-1 text-right">狀態</th>
                </tr>
              </thead>
              <tbody>
                {evalRes.equilibriumByCase.map((eq) => (
                  <tr key={eq.caseId} className="border-b border-slate-800/50">
                    <td className="py-1.5 text-slate-200 print:text-slate-900">{eq.caseName}</td>
                    <td className="py-1.5 text-right font-mono">{eq.totalAppliedDownKN.toFixed(4)} kN</td>
                    <td className="py-1.5 text-right font-mono">{eq.totalColumnDownKN?.toFixed(4) ?? '—'} kN</td>
                    <td className="py-1.5 text-right font-mono">{eq.residualKN?.toFixed(6) ?? '—'} kN</td>
                    <td className="py-1.5 text-right">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          eq.balanced ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {eq.balanced ? 'BALANCED' : 'FAIL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phase 3: Multi-Storey CoP Wind Effects 2019 & DIL Table 3.12 Summary */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2 print:border-slate-300 print:bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-sky-300 print:text-slate-900 flex items-center gap-1.5">
                <Wind className="h-3.5 w-3.5" />
                {multiStoreyRes.storeys} 層框架風荷載與活載折減總表 · CoP Wind 2019 &amp; DIL Table 3.12
              </h3>
              <span className="font-mono text-[11px] text-amber-300 print:text-slate-700">
                H={multiStoreyRes.totalHeightM.toFixed(1)}m · DIL折減 {multiStoreyRes.dilReductionPct}% · V_base={multiStoreyRes.totalBaseShearKN.toFixed(1)} kN · M_ot={multiStoreyRes.totalOverturningMomentKNm.toFixed(0)} kNm
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-left">
                    <th className="py-1">樓層 Floor</th>
                    <th className="py-1 text-right">標高 z (m)</th>
                    <th className="py-1 text-right">Q_z (kPa)</th>
                    <th className="py-1 text-right">層風力 W_z (kN)</th>
                    <th className="py-1 text-right">累積剪力 V (kN)</th>
                    <th className="py-1 text-right">基底傾覆 M_ot (kNm)</th>
                  </tr>
                </thead>
                <tbody>
                  {[...multiStoreyRes.storeyRows].reverse().map((wf) => (
                    <tr key={wf.storey} className="border-b border-slate-800/50">
                      <td className="py-1 font-mono font-bold text-slate-200 print:text-slate-900">{wf.storey}F</td>
                      <td className="py-1 text-right font-mono">{wf.zTopM.toFixed(1)}</td>
                      <td className="py-1 text-right font-mono text-sky-300 print:text-slate-800">{wf.qzEffKPa.toFixed(3)}</td>
                      <td className="py-1 text-right font-mono text-amber-300 print:text-slate-800">{wf.storeyForceKN.toFixed(2)}</td>
                      <td className="py-1 text-right font-mono">{wf.cumulativeShearKN.toFixed(2)}</td>
                      <td className="py-1 text-right font-mono">{wf.cumulativeOverturningKNm.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {combinedReportOpen && (
        <Suspense fallback={null}>
          <CombinedProjectReportModal
            open={combinedReportOpen}
            onClose={() => setCombinedReportOpen(false)}
            version={version}
            sha={sha}
            model={model}
            evalRes={evalRes}
            multiStoreyRes={multiStoreyRes}
          />
        </Suspense>
      )}

      {/* 3. RIGHT PANE: Full Transfer Ledger & Audit Provenance */}
      <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
        <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0">
          <div className="border-b border-slate-800 p-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold text-amber-300 print:text-slate-900">
                可追溯傳力總帳 · Transfer Ledger
              </h2>
              <p className="text-[10px] text-slate-400">
                HK BD CoP Concrete 2013 Table 2.1 (1.4G+1.6Q / 1.0G+1.0Q) · Simultaneous Multi-Case
              </p>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                evalRes.printBlocked
                  ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                  : 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {evalRes.printBlocked ? 'STALE / BLOCKED' : 'EQUILIBRIUM OK'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 print:overflow-visible">
            {evalRes.transferRecords.map((rec) => (
              <div
                key={rec.transferId}
                onClick={() => store.setSelectedNodeId(rec.targetId)}
                className={`cursor-pointer rounded-lg border p-2.5 text-[11px] space-y-1 transition-colors break-inside-avoid ${
                  rec.status === 'stale'
                    ? 'border-amber-500/50 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-950/70 hover:border-sky-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sky-300 flex items-center gap-1">
                    {rec.sourceId} <ArrowRight className="h-3 w-3" /> {rec.targetId}
                    <span className="text-[10px] text-slate-400 font-normal">({rec.transferId})</span>
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      rec.status === 'stale' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {rec.status === 'stale' ? `待重算 Rev ${rec.confirmedSourceRevision}→${rec.sourceRevision}` : `Rev ${rec.sourceRevision} OK`}
                  </span>
                </div>
                <div className="text-slate-300">
                  {rec.sourceSupportOrSection} → {rec.targetPosition}
                </div>
                <div className="text-[10px] text-slate-400">{rec.signConversion}</div>
                <div className="font-mono text-[10px] text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 pt-1 border-t border-slate-800/70">
                  <span>
                    Gk={rec.gkValue?.toFixed(2) ?? '—'} {rec.unit}
                  </span>
                  <span>
                    Qk={rec.qkValue?.toFixed(2) ?? '—'} {rec.unit}
                  </span>
                  {rec.caseActions.map((ca) => (
                    <span key={ca.caseId} className="text-emerald-300">
                      {ca.caseId}: {ca.value !== null ? `${ca.value.toFixed(2)} ${rec.unit}` : 'BLOCKED'}
                    </span>
                  ))}
                </div>
                <div className="text-[10px] text-slate-500">
                  自重：{rec.includedSelfWeight} · 類型：{rec.valueKind}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
