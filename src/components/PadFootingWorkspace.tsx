import { useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import {
  analyzePadFooting,
  type CheckVerdict,
  type PadFootingInputs,
  type SoilBearingBasis,
} from '../engine/padFootingSolver';
import { usePadFootingStore } from '../store/usePadFootingStore';
import { PadFootingPlanHeatmapSVG, PadFootingViewport3D } from './PadFootingVisuals';
import { MathBlock } from './MathBlock';
import type { ConcreteGrade, HkBarDia, SteelGrade } from '../types/structural';

const CONCRETE_GRADES: ConcreteGrade[] = [30, 35, 40, 45, 50, 60, 70, 80, 90, 100];
const BAR_DIAS: HkBarDia[] = [10, 12, 16, 20, 25, 32, 40];

function verdictPillClass(v: CheckVerdict): string {
  switch (v) {
    case 'PASS':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
    case 'WARN':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    case 'FAIL':
      return 'border-red-500/50 bg-red-500/20 text-red-300';
    case 'BLOCKED':
      return 'border-red-500/60 bg-red-950/60 text-red-200';
    default:
      return 'border-slate-600 bg-slate-800/70 text-slate-300';
  }
}

function DualSlider({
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
              if (Number.isFinite(n)) onChange(n);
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
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500 h-1.5"
      />
    </div>
  );
}

export function PadFootingWorkspace({ version, sha }: { version: string; sha: string }) {
  const store = usePadFootingStore();
  const { inputs, viewMode, selectedStepId } = store;
  const result = useMemo(() => analyzePadFooting(inputs), [inputs]);

  const set = <K extends keyof PadFootingInputs>(k: K, v: PadFootingInputs[K]) => store.updateInput(k, v);

  return (
    <main
      className="flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
      data-testid="pad-footing-workspace"
    >
      {/* 1. LEFT PANE: Parametric Sidebar */}
      <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:hidden">
        <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              獨立基礎 · Pad Footing
            </h2>
            <button
              type="button"
              onClick={store.reset}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 hover:border-sky-500"
            >
              <RotateCcw className="h-3 w-3" /> 重設 PF1
            </button>
          </div>

          {inputs.importedFromNode && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-2 text-[11px] text-emerald-200">
              已由工程模型匯入柱底重力荷載：<strong>{inputs.importedFromNode}</strong>（請輸入岩土 qa 與偏心彎矩核對）
            </div>
          )}

          {/* Mandatory Soil Bearing Input Block */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              岩土承載力（必填）· Soil Bearing
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">容許承載力 qa (kPa)</label>
                <input
                  type="number"
                  step={10}
                  value={inputs.soilBearingKPa ?? ''}
                  placeholder="必填 Required"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    set('soilBearingKPa', raw === '' ? null : Number(raw));
                  }}
                  className={`w-full rounded border px-2 py-1 font-mono text-xs ${
                    !inputs.soilBearingKPa || inputs.soilBearingKPa <= 0
                      ? 'border-red-500 bg-red-950/40 text-red-200'
                      : 'border-slate-700 bg-slate-950 text-sky-300'
                  }`}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">承壓基準 Basis</label>
                <select
                  value={inputs.soilBearingBasis}
                  onChange={(e) => set('soilBearingBasis', e.target.value as SoilBearingBasis)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  <option value="gross">Gross 總壓應力</option>
                  <option value="net">Net 淨壓應力</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">地質依據 / GI Reference (必填)</label>
              <input
                type="text"
                value={inputs.soilProvenanceNote}
                placeholder="例如 BD Foundation Code Table 2.1 Cat. 3(b)"
                onChange={(e) => set('soilProvenanceNote', e.target.value)}
                className={`w-full rounded border px-2 py-1 text-[11px] ${
                  !inputs.soilProvenanceNote.trim()
                    ? 'border-red-500 bg-red-950/40 text-red-200'
                    : 'border-slate-700 bg-slate-950 text-slate-200'
                }`}
              />
            </div>
          </div>

          {/* Geometry */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              幾何尺寸 · Geometry
            </div>
            <DualSlider label="基礎長 Lx" unit="m" value={inputs.lxM} min={1.0} max={6.0} step={0.1} onChange={(v) => set('lxM', v)} />
            <DualSlider label="基礎寬 Ly" unit="m" value={inputs.lyM} min={1.0} max={6.0} step={0.1} onChange={(v) => set('lyM', v)} />
            <DualSlider label="底板厚 h" unit="mm" value={inputs.thicknessMm} min={250} max={1400} step={25} onChange={(v) => set('thicknessMm', v)} />
            <DualSlider label="柱寬 cx" unit="mm" value={inputs.colCxMm} min={200} max={1200} step={25} onChange={(v) => set('colCxMm', v)} />
            <DualSlider label="柱深 cy" unit="mm" value={inputs.colCyMm} min={200} max={1200} step={25} onChange={(v) => set('colCyMm', v)} />
            <DualSlider label="底保護層 Cover" unit="mm" value={inputs.coverMm} min={40} max={100} step={5} onChange={(v) => set('coverMm', v)} />
            <DualSlider label="回填覆土深 h_soil" unit="m" value={inputs.backfillDepthM} min={0} max={2.5} step={0.1} onChange={(v) => set('backfillDepthM', v)} />
            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.includeOverburdenInSls}
                onChange={(e) => set('includeOverburdenInSls', e.target.checked)}
                className="accent-sky-500"
              />
              SLS 計入底板自重 (24.5) 與覆土重 ({inputs.soilUnitWeightKNm3} kN/m³)
            </label>
          </div>

          {/* SLS Unfactored Actions */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              SLS 服務荷載（地基承壓專用 · Unfactored）
            </div>
            <DualSlider label="N_SLS (+向下)" unit="kN" value={inputs.nSlsKN} min={50} max={5000} step={10} onChange={(v) => set('nSlsKN', v)} />
            <DualSlider label="Mx_SLS (沿 X 偏心)" unit="kNm" value={inputs.mxSlsKNm} min={-1000} max={1000} step={10} onChange={(v) => set('mxSlsKNm', v)} />
            <DualSlider label="My_SLS (沿 Y 偏心)" unit="kNm" value={inputs.mySlsKNm} min={-1000} max={1000} step={10} onChange={(v) => set('mySlsKNm', v)} />
            <label className="flex items-center gap-2 text-[11px] text-amber-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={inputs.allowCrackedUpliftRedistribution === true}
                onChange={(e) => set('allowCrackedUpliftRedistribution', e.target.checked)}
                className="accent-amber-500"
              />
              容許開裂基底無拉力重分布 · Allow Cracked-Base Uplift
            </label>
          </div>

          {/* Phase 3: BD CoP Foundations Cl. 2.5.4 Stability Controls */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                整體抗傾覆與抗滑移 · Stability FOS
              </span>
              <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.enableStabilityChecks === true || Math.abs(inputs.hxSlsKN ?? 0) > 0 || Math.abs(inputs.hySlsKN ?? 0) > 0}
                  onChange={(e) => set('enableStabilityChecks', e.target.checked)}
                  className="accent-amber-500"
                />
                啟用
              </label>
            </div>
            <DualSlider label="水平剪力 Hx_SLS" unit="kN" value={inputs.hxSlsKN ?? 0} min={0} max={600} step={5} onChange={(v) => set('hxSlsKN', v)} />
            <DualSlider label="水平剪力 Hy_SLS" unit="kN" value={inputs.hySlsKN ?? 0} min={0} max={600} step={5} onChange={(v) => set('hySlsKN', v)} />
            <DualSlider label="基底摩擦係數 μ" unit="tanδ" value={inputs.baseFrictionCoeff ?? 0.45} min={0.25} max={0.65} step={0.05} onChange={(v) => set('baseFrictionCoeff', v)} />
          </div>

          {/* ULS Factored Actions */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              ULS 極限荷載（RC 配筋/抗剪專用 · Factored）
            </div>
            <DualSlider label="N_ULS (+向下)" unit="kN" value={inputs.nUlsKN} min={50} max={7500} step={10} onChange={(v) => set('nUlsKN', v)} />
            <DualSlider label="Mx_ULS (沿 X 偏心)" unit="kNm" value={inputs.mxUlsKNm} min={-1500} max={1500} step={10} onChange={(v) => set('mxUlsKNm', v)} />
            <DualSlider label="My_ULS (沿 Y 偏心)" unit="kNm" value={inputs.myUlsKNm} min={-1500} max={1500} step={10} onChange={(v) => set('myUlsKNm', v)} />
          </div>

          {/* Concrete & Rebar */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              材料與底層雙向配筋 · Materials & Rebar
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">混凝土 fcu</label>
                <select
                  value={inputs.fcu}
                  onChange={(e) => set('fcu', Number(e.target.value) as ConcreteGrade)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  {CONCRETE_GRADES.map((g) => (
                    <option key={g} value={g}>C{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">鋼筋等級 fy</label>
                <select
                  value={inputs.steelGrade}
                  onChange={(e) => set('steelGrade', e.target.value as SteelGrade)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  <option value="500B">Grade 500B</option>
                  <option value="500C">Grade 500C</option>
                  <option value="250">Grade 250</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">X 向底筋直徑</label>
                <select
                  value={inputs.barDiaX}
                  onChange={(e) => set('barDiaX', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  {BAR_DIAS.map((d) => (
                    <option key={d} value={d}>T{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">X 向間距 (mm)</label>
                <input
                  type="number"
                  step={25}
                  min={75}
                  max={300}
                  value={inputs.barSpacingXMm}
                  onChange={(e) => set('barSpacingXMm', Math.max(75, Number(e.target.value) || 150))}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">Y 向底筋直徑</label>
                <select
                  value={inputs.barDiaY}
                  onChange={(e) => set('barDiaY', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  {BAR_DIAS.map((d) => (
                    <option key={d} value={d}>T{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Y 向間距 (mm)</label>
                <input
                  type="number"
                  step={25}
                  min={75}
                  max={300}
                  value={inputs.barSpacingYMm}
                  onChange={(e) => set('barSpacingYMm', Math.max(75, Number(e.target.value) || 150))}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* 2. CENTER PANE: KPI Strip + Fail-Closed Gate + 3D/2D Visuals + Separate SLS & ULS Check Cards */}
      <section className="flex flex-col gap-2.5 p-3 lg:h-[calc(100vh-53px)] lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0">
        {/* Print-only A4 Header */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-2 mb-3 text-slate-900">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold">HKStructViz v{version} — 獨立基礎計算書 RC Pad Footing Calculation Sheet</h2>
            <span className="font-mono text-xs">{sha}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-700">
            Pad: {inputs.lxM.toFixed(2)}m × {inputs.lyM.toFixed(2)}m × {inputs.thicknessMm}mm | Col: {inputs.colCxMm}×{inputs.colCyMm}mm | C{inputs.fcu} | qa={inputs.soilBearingKPa ?? 'MISSING'} kPa ({inputs.soilBearingBasis}) | SLS N={inputs.nSlsKN}kN | ULS N={inputs.nUlsKN}kN
          </p>
        </div>

        {/* Fail-Closed Alert Banner (Unmounts stale PASS verdicts!) */}
        {result.blocked && (
          <div
            role="alert"
            data-testid="pad-footing-blocked-alert"
            className="rounded-xl border border-red-500/60 bg-red-950/40 p-3 text-red-100 space-y-1.5 print:border-red-700 print:bg-white print:text-red-900"
          >
            <div className="font-bold text-sm flex items-center gap-2 text-red-300 print:text-red-800">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              獨立基礎分析已封鎖 · PAD FOOTING BLOCKED (Fail-Closed)
            </div>
            {result.blockReasons.map((r) => (
              <div key={r.code} className="text-xs">
                <span className="font-mono font-bold mr-1">[{r.code}]</span>
                {r.messageZh}
              </div>
            ))}
          </div>
        )}

        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
            <div className="text-[10px] text-slate-400">SLS 地基承壓 Bearing ({inputs.soilBearingBasis})</div>
            <div className={`font-mono text-sm font-bold ${result.verdicts.slsBearing === 'PASS' ? 'text-emerald-300' : result.verdicts.slsBearing === 'WARN' ? 'text-amber-300' : 'text-red-400'}`}>
              {result.sls.comparedMaxKPa.toFixed(1)} / {result.sls.allowableKPa?.toFixed(0) ?? '—'} kPa
            </div>
            <div className="text-[10px] text-slate-400">
              q_min={result.sls.grossCorners.qMin.toFixed(1)} kPa · {result.verdicts.slsBearing}
              {result.sls.crackedRedistribution && (
                <span className="text-amber-300"> · 接觸 {(result.sls.crackedRedistribution.contactAreaRatio * 100).toFixed(0)}%</span>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
            <div className="text-[10px] text-slate-400">ULS 柱面彎矩 Flexure X / Y</div>
            <div className={`font-mono text-sm font-bold ${result.blocked ? 'text-red-400' : 'text-rose-300'}`}>
              {result.blocked ? 'BLOCKED' : `${result.uls.flexureX.momentKNm.toFixed(1)} / ${result.uls.flexureY.momentKNm.toFixed(1)} kNm`}
            </div>
            <div className="text-[10px] text-slate-400">
              {result.uls.flexureX.barLabel} · {result.verdicts.ulsFlexureX}/{result.verdicts.ulsFlexureY}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
            <div className="text-[10px] text-slate-400">1.0d 單向剪 One-Way v/vc</div>
            <div className={`font-mono text-sm font-bold ${result.verdicts.ulsOneWayShearX === 'FAIL' || result.verdicts.ulsOneWayShearY === 'FAIL' || result.blocked ? 'text-red-400' : 'text-emerald-300'}`}>
              {result.blocked
                ? 'BLOCKED'
                : `${Math.max(result.uls.oneWayShearX.vMPa, result.uls.oneWayShearY.vMPa).toFixed(3)} / ${Math.min(result.uls.oneWayShearX.vcMPa, result.uls.oneWayShearY.vcMPa).toFixed(3)} MPa`}
            </div>
            <div className="text-[10px] text-slate-400">
              X:{result.verdicts.ulsOneWayShearX} · Y:{result.verdicts.ulsOneWayShearY}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 print:border-slate-300 print:bg-white">
            <div className="text-[10px] text-slate-400">1.5d 沖切剪應力 Punching v1/vc</div>
            <div className={`font-mono text-sm font-bold ${result.verdicts.ulsPunching === 'PASS' ? 'text-emerald-300' : result.verdicts.ulsPunching === 'WARN' ? 'text-amber-300' : result.verdicts.ulsPunching === 'NOT_ASSESSED' ? 'text-slate-300' : 'text-red-400'}`}>
              {result.blocked
                ? 'BLOCKED'
                : result.uls.punching.perimeterInsideFooting
                ? `${result.uls.punching.v1MPa.toFixed(3)} / ${result.uls.punching.vcMPa.toFixed(3)} MPa`
                : 'OUT OF BOUNDS'}
            </div>
            {result.stability && (
              <div className="text-[10px] text-amber-300 mt-0.5">
                FOS ot={Number.isFinite(result.stability.fosOverturningMin) ? result.stability.fosOverturningMin.toFixed(2) : '∞'} / slide={Number.isFinite(result.stability.fosSliding) ? result.stability.fosSliding.toFixed(2) : '∞'} ({result.stability.verdict})
              </div>
            )}
            <div className="text-[10px] text-slate-400">
              {result.verdicts.ulsPunching} · d_avg={result.uls.punching.dAvgMm.toFixed(0)}mm
            </div>
          </div>
        </div>

        {/* View Toggle (3D / 2D) */}
        <div className="print:hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => store.setViewMode('3d')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium border ${
                viewMode === '3d' ? 'bg-sky-600 border-sky-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D 鋼筋與沖切模型
            </button>
            <button
              type="button"
              onClick={() => store.setViewMode('2d')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium border ${
                viewMode === '2d' ? 'bg-sky-600 border-sky-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              僅顯示 2D 雲圖
            </button>
          </div>
          <span className="text-[11px] text-slate-400">
            各檢核項目獨立誠實判定 · 不設虛假全基礎單一 PASS 徽章
          </span>
        </div>

        {/* 3D Viewport (hidden in print or 2D-only mode) */}
        {viewMode === '3d' && (
          <div className="print:hidden h-[260px] sm:h-[290px] shrink-0">
            <PadFootingViewport3D inputs={inputs} result={result} />
          </div>
        )}

        {/* Synchronized 2D Bearing Pressure Heatmap & Critical Section Overlay (always visible on screen & print) */}
        <PadFootingPlanHeatmapSVG inputs={inputs} result={result} />

        {/* Honest Individual Verdict Matrix (Separates Assessed vs NOT_ASSESSED clearly!) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2 print:border-slate-300 print:bg-white">
          <h3 className="text-xs font-bold text-slate-200 print:text-slate-900">
            獨立分項檢核總表 · Honest Per-Check Verdict Matrix (SLS vs ULS Strictly Separated)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            {[
              { label: 'SLS 地基承壓 Bearing', v: result.verdicts.slsBearing },
              { label: 'ULS X向抗彎 Flexure X', v: result.verdicts.ulsFlexureX },
              { label: 'ULS Y向抗彎 Flexure Y', v: result.verdicts.ulsFlexureY },
              { label: 'ULS 1.0d 單向剪 X', v: result.verdicts.ulsOneWayShearX },
              { label: 'ULS 1.0d 單向剪 Y', v: result.verdicts.ulsOneWayShearY },
              { label: 'ULS 1.5d 沖切 Punching', v: result.verdicts.ulsPunching },
              { label: '沉降 / 差異沉降 Cl.4.4.1', v: result.verdicts.settlement },
              { label: '滑移 / 傾覆穩定 Cl.2.5.4', v: result.verdicts.slidingOverturning },
            ].map((item) => (
              <div key={item.label} className="rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5 flex items-center justify-between gap-1 print:border-slate-300 print:bg-white">
                <span className="text-slate-300 print:text-slate-800 truncate">{item.label}</span>
                <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold shrink-0 ${verdictPillClass(item.v)}`}>
                  {item.v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. RIGHT PANE: HK BD CoP Formula Provenance Drawer */}
      <div className="lg:h-[calc(100vh-53px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
        <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0">
          <div className="border-b border-slate-800 p-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 print:text-slate-900">
                <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                屋宇署 CoP 公式溯源 · Pad Footing Provenance
              </h2>
              <p className="text-[10px] text-slate-400">
                Foundation Code 2017 (2024 Ed. + Sep 2025) Cl. 4.2–4.4.1 · Concrete CoP 2013 Cl. 6.7
              </p>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                result.blocked ? verdictPillClass('BLOCKED') : verdictPillClass('NOT_ASSESSED')
              }`}
            >
              {result.blocked ? 'BLOCKED' : 'PER-CHECK'}
            </span>
          </div>

          {result.warnings.length > 0 && (
            <div className="bg-amber-950/30 border-b border-slate-800 p-2.5 space-y-1 text-[11px] text-amber-200">
              {result.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 print:overflow-visible">
            {result.steps.map((step) => {
              const expanded = selectedStepId === step.id;
              return (
                <div
                  key={step.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-2 break-inside-avoid print:border-slate-300 print:bg-white"
                >
                  <button
                    type="button"
                    onClick={() => store.setSelectedStepId(expanded ? null : step.id)}
                    className="w-full flex items-center justify-between gap-2 text-left"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100 print:text-slate-900">{step.titleZh}</div>
                      <div className="text-[10px] text-slate-400">{step.titleEn}</div>
                    </div>
                    <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${verdictPillClass(step.verdict)}`}>
                      {step.verdict}
                    </span>
                  </button>

                  {/* 1. Formula */}
                  <div className="rounded bg-slate-900/90 px-2 py-1.5 overflow-x-auto print:bg-slate-50">
                    <MathBlock latex={step.formula} />
                  </div>

                  {/* 2. Current Values */}
                  <div className="font-mono text-[10.5px] text-sky-300 print:text-slate-800">{step.values}</div>

                  {/* 3. Derivation & Primary Source */}
                  <div className="text-[11px] text-slate-300 print:text-slate-700 leading-relaxed">{step.derivation}</div>
                  <div className="border-t border-slate-800/80 pt-1.5 text-[10px] text-slate-400">
                    <div>
                      <strong>{step.source.codeTitle}</strong> ({step.source.amendmentStatus})
                    </div>
                    <div>
                      {step.source.clause} · PDF p. {step.source.pdfPage}
                      {step.source.pdfUrl && (
                        <>
                          {' · '}
                          <a
                            href={`${step.source.pdfUrl}#page=${step.source.pdfPage}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 underline"
                          >
                            官方 PDF ↗
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
