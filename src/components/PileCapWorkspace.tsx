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
  analyzePileCap,
  type PileCapCount,
  type PileCapInputs,
  type PileCapVerdict,
} from '../engine/pileCapSolver';
import { usePileCapStore } from '../store/usePileCapStore';
import { PileCapPlanAndTrussSVG, PileCapViewport3D } from './PileCapVisuals';
import { MathBlock } from './MathBlock';
import type { ConcreteGrade, HkBarDia, SteelGrade } from '../types/structural';

const CONCRETE_GRADES: ConcreteGrade[] = [30, 35, 40, 45, 50, 60, 70, 80, 90, 100];
const BAR_DIAS: HkBarDia[] = [12, 16, 20, 25, 32, 40];

function verdictPillClass(v: PileCapVerdict): string {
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
  integer = false,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  integer?: boolean;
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
            value={integer ? Math.round(value) : Number(value.toFixed(2))}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n)) onChange(integer ? Math.round(n) : n);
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

export function PileCapWorkspace({
  version,
  sha,
  inputsOverride,
}: {
  version: string;
  sha: string;
  inputsOverride?: PileCapInputs;
}) {
  const store = usePileCapStore();
  const { viewMode, selectedStepId } = store;
  const inputs = inputsOverride ?? store.inputs;
  const result = useMemo(() => analyzePileCap(inputs), [inputs]);
  const set = <K extends keyof PileCapInputs>(k: K, v: PileCapInputs[K]) => store.updateInput(k, v);

  const govShearApplied =
    result.shear.governingShearDir === 'Y' ? result.shear.vAppliedYMPa : result.shear.vAppliedXMPa;
  const govShearCap =
    result.shear.governingShearDir === 'Y' ? result.shear.vcEffYMPa : result.shear.vcEffXMPa;

  return (
    <main
      className="flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
      data-testid="pile-cap-workspace"
    >
      {/* 1. LEFT PANE: Parametric Sidebar */}
      <div className="lg:h-full lg:min-h-0 lg:overflow-hidden print:hidden">
        <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              樁承台 · Pile Cap (Cl. 6.7.3)
            </h2>
            <button
              type="button"
              onClick={store.reset}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 hover:border-sky-500"
            >
              <RotateCcw className="h-3 w-3" /> 重設 PC1
            </button>
          </div>

          {inputs.importedFromNode && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-2 text-[11px] text-emerald-200">
              已由工程模型匯入柱底荷載：<strong>{inputs.importedFromNode}</strong>（請填寫單樁容許載力 P_allow 核對）
            </div>
          )}

          {/* Mandatory Allowable Pile Working Load & GI Basis */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              單樁承載力（必填）· Pile Capacity
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">單樁容許工作荷載 P_allow (kN, SLS)</label>
              <input
                type="number"
                data-testid="pile-cap-input-pallow"
                step={50}
                value={inputs.pileAllowableLoadKN ?? ''}
                placeholder="必填 Required"
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  set('pileAllowableLoadKN', raw === '' ? null : Number(raw));
                }}
                className={`w-full rounded border px-2 py-1 font-mono text-xs ${
                  !inputs.pileAllowableLoadKN || inputs.pileAllowableLoadKN <= 0
                    ? 'border-red-500 bg-red-950/40 text-red-200'
                    : 'border-slate-700 bg-slate-950 text-sky-300'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">岩土／試樁依據 · GI / Pile Basis (必填)</label>
              <input
                type="text"
                data-testid="pile-cap-input-provenance"
                value={inputs.pileProvenanceNote}
                placeholder="例如 BD Foundation Code Ch. 5 / 靜載試樁"
                onChange={(e) => set('pileProvenanceNote', e.target.value)}
                className={`w-full rounded border px-2 py-1 text-[11px] ${
                  !inputs.pileProvenanceNote.trim()
                    ? 'border-red-500 bg-red-950/40 text-red-200'
                    : 'border-slate-700 bg-slate-950 text-slate-200'
                }`}
              />
            </div>
          </div>

          {/* Pile Group Configuration */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              群樁布置與幾何 · Pile Layout &amp; Geometry
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([2, 3, 4] as PileCapCount[]).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  data-testid={`pile-cap-count-${cnt}`}
                  onClick={() => {
                    set('pileCount', cnt);
                    if (cnt === 2) {
                      set('mySlsKNm', 0);
                      set('myUlsKNm', 0);
                    }
                  }}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${
                    inputs.pileCount === cnt
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cnt} 樁 ({cnt}-Pile)
                </button>
              ))}
            </div>
            <DualSlider label="基樁直徑 φ" unit="mm" value={inputs.pileDiaMm} min={250} max={1500} step={10} integer onChange={(v) => set('pileDiaMm', v)} />
            <DualSlider
              label={inputs.pileCount === 3 ? '等邊樁心距 L' : 'X 向樁心距 Lx'}
              unit="mm"
              value={inputs.pileSpacingXMm}
              min={700}
              max={4500}
              step={25}
              integer
              onChange={(v) => {
                set('pileSpacingXMm', v);
                if (inputs.pileCount !== 4) set('pileSpacingYMm', v);
              }}
            />
            {inputs.pileCount === 4 && (
              <DualSlider label="Y 向樁心距 Ly" unit="mm" value={inputs.pileSpacingYMm} min={700} max={4500} step={25} integer onChange={(v) => set('pileSpacingYMm', v)} />
            )}
            <DualSlider label="樁邊保護距 Edge" unit="mm" value={inputs.edgeClearanceMm} min={100} max={500} step={25} integer onChange={(v) => set('edgeClearanceMm', v)} />
            <DualSlider label="承台總高 h" unit="mm" value={inputs.thicknessMm} min={450} max={2500} step={25} integer onChange={(v) => set('thicknessMm', v)} />
            <DualSlider label="柱寬 cx" unit="mm" value={inputs.colCxMm} min={250} max={1400} step={25} integer onChange={(v) => set('colCxMm', v)} />
            <DualSlider label="柱深 cy" unit="mm" value={inputs.colCyMm} min={250} max={1400} step={25} integer onChange={(v) => set('colCyMm', v)} />
            <DualSlider label="底保護層 Cover" unit="mm" value={inputs.coverMm} min={50} max={125} step={5} integer onChange={(v) => set('coverMm', v)} />
          </div>

          {/* Loads */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              柱底荷載 · Column Actions (1.4Gk + 1.6Qk)
            </div>
            <DualSlider label="恆載 Gk (+向下)" unit="kN" value={inputs.gkKN} min={100} max={15000} step={50} onChange={(v) => set('gkKN', v)} />
            <DualSlider label="活載 Qk (+向下)" unit="kN" value={inputs.qkKN} min={0} max={10000} step={50} onChange={(v) => set('qkKN', v)} />
            <DualSlider label="Mx_SLS (沿 X 偏心)" unit="kNm" value={inputs.mxSlsKNm} min={-3000} max={3000} step={25} onChange={(v) => set('mxSlsKNm', v)} />
            <DualSlider label="Mx_ULS (沿 X 偏心)" unit="kNm" value={inputs.mxUlsKNm} min={-4500} max={4500} step={25} onChange={(v) => set('mxUlsKNm', v)} />
            {inputs.pileCount !== 2 && (
              <>
                <DualSlider label="My_SLS (沿 Y 偏心)" unit="kNm" value={inputs.mySlsKNm} min={-3000} max={3000} step={25} onChange={(v) => set('mySlsKNm', v)} />
                <DualSlider label="My_ULS (沿 Y 偏心)" unit="kNm" value={inputs.myUlsKNm} min={-4500} max={4500} step={25} onChange={(v) => set('myUlsKNm', v)} />
              </>
            )}
            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.includeCapSelfWeight}
                onChange={(e) => set('includeCapSelfWeight', e.target.checked)}
                className="accent-sky-500"
              />
              計入承台自重 24.5 kN/m³ ({result.geometry.capSelfWeightKN.toFixed(1)} kN)
            </label>
          </div>

          {/* Materials & Reinforcement */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              材料與底部受拉主筋 · Concrete &amp; Tie Steel
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">混凝土 fcu</label>
                <select
                  value={inputs.fcu}
                  onChange={(e) => set('fcu', Number(e.target.value) as ConcreteGrade)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                >
                  {CONCRETE_GRADES.map((g) => (
                    <option key={g} value={g}>C{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">鋼筋級別 Grade</label>
                <select
                  value={inputs.steelGrade}
                  onChange={(e) => set('steelGrade', e.target.value as SteelGrade)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                >
                  <option value="500B">500B (fy=500)</option>
                  <option value="500C">500C (fy=500)</option>
                  <option value="250">250 (fy=250)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">
                  {inputs.pileCount === 3 ? '每帶主筋直徑' : 'X 向主筋直徑'}
                </label>
                <select
                  value={inputs.barDiaXMm}
                  onChange={(e) => set('barDiaXMm', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                >
                  {BAR_DIAS.map((d) => (
                    <option key={d} value={d}>T{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  {inputs.pileCount === 3 ? '每帶支數' : 'X 向總支數'}
                </label>
                <input
                  type="number"
                  min={2}
                  max={40}
                  step={1}
                  value={inputs.barCountX}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isInteger(n) && n >= 2 && n <= 60) set('barCountX', n);
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                />
              </div>
            </div>
            {inputs.pileCount === 4 && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Y 向主筋直徑</label>
                  <select
                    value={inputs.barDiaYMm}
                    onChange={(e) => set('barDiaYMm', Number(e.target.value) as HkBarDia)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                  >
                    {BAR_DIAS.map((d) => (
                      <option key={d} value={d}>T{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Y 向總支數</label>
                  <input
                    type="number"
                    min={2}
                    max={40}
                    step={1}
                    value={inputs.barCountY}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n >= 2 && n <= 60) set('barCountY', n);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
                  />
                </div>
              </div>
            )}
            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.concentrateBarsInPileBands}
                onChange={(e) => set('concentrateBarsInPileBands', e.target.checked)}
                className="accent-sky-500"
              />
              L/φ &gt; 3 時確認底筋集中於樁心 1.5φ 範圍 (Cl. 6.7.3.1)
            </label>
          </div>
        </aside>
      </div>

      {/* 2. CENTER PANE: KPI Strip + 3D/2D Visuals + Pile Reaction Table + Print Sheet */}
      <section className="flex flex-col gap-2.5 p-3 lg:h-full lg:min-h-0 lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0">
        {/* Screen UI */}
        <div className="space-y-2.5 print:hidden">
          {result.blocked && (
            <div
              role="alert"
              data-testid="pile-cap-blocked"
              className="rounded-xl border border-red-500/60 bg-red-950/50 p-3 text-xs text-red-200 space-y-1.5"
            >
              <div className="font-bold flex items-center gap-1.5 text-red-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                樁承台分析已封鎖（Fail-Closed BLOCKED）
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {result.blockReasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="pile-cap-kpi-sls">
              <div className="text-[10px] text-slate-400">最大單樁 SLS / P_allow</div>
              <div className={`font-mono text-sm font-bold ${result.verdicts.slsPileLoad === 'FAIL' || result.blocked ? 'text-red-400' : 'text-sky-300'}`}>
                {result.loads.pSlsMaxKN.toFixed(1)} / {inputs.pileAllowableLoadKN ?? '—'} kN
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {result.valid ? `Util ${(result.loads.slsUtilMax * 100).toFixed(1)}% · Pmin ${result.loads.pSlsMinKN.toFixed(0)}` : 'BLOCKED'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="pile-cap-kpi-truss">
              <div className="text-[10px] text-slate-400">桁架拉力 T · 配筋 As,req/eff</div>
              <div className={`font-mono text-sm font-bold ${result.verdicts.trussFlexureX === 'FAIL' ? 'text-red-400' : 'text-rose-300'}`}>
                {result.valid ? `${result.truss.asReqXMm2.toFixed(0)} / ${result.truss.asEffXMm2.toFixed(0)} mm²` : '—'}
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {result.valid ? `T=${result.truss.tensionPerChordXKN.toFixed(1)} kN/chord · ${inputs.barCountX}T${inputs.barDiaXMm}` : 'BLOCKED'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="pile-cap-kpi-shear">
              <div className="text-[10px] text-slate-400">0.2φ 臨界剪力 v / vc,eff</div>
              <div className={`font-mono text-sm font-bold ${result.verdicts.criticalSectionShear === 'FAIL' ? 'text-red-400' : 'text-emerald-300'}`}>
                {result.valid ? `${govShearApplied.toFixed(3)} / ${govShearCap.toFixed(3)} MPa` : '—'}
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {result.valid ? `av=${result.shear.avXMm.toFixed(1)}mm · ×${result.shear.enhFactorX.toFixed(2)}` : 'BLOCKED'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="pile-cap-kpi-punch">
              <div className="text-[10px] text-slate-400">柱周壓剪 / 1.5d 沖切</div>
              <div className={`font-mono text-sm font-bold ${result.verdicts.colFaceShear === 'FAIL' || result.verdicts.punchingShear === 'FAIL' ? 'text-red-400' : 'text-amber-300'}`}>
                {result.valid ? `vmax ${result.shear.vMaxAppliedMPa.toFixed(2)} / ${result.shear.vMaxAllowMPa.toFixed(2)}` : '—'}
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {result.valid
                  ? result.shear.punchingRequired
                    ? `1.5d: ${result.shear.v1MPa.toFixed(2)}/${result.shear.vcPunchMPa.toFixed(2)} (${result.verdicts.punchingShear})`
                    : `L/φ=${result.geometry.maxSpacingRatio.toFixed(2)}≤3 豁免沖切`
                  : 'BLOCKED'}
              </div>
            </div>
          </div>

          {/* 3D / 2D View Switcher + Canvas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => store.setViewMode('3d')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                    viewMode === '3d'
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" /> 3D 桁架與基樁模型
                </button>
                <button
                  type="button"
                  onClick={() => store.setViewMode('2d')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                    viewMode === '2d'
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  2D 平面與桁架立面
                </button>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                d = {result.geometry.dDesignMm.toFixed(1)} mm · Fu = {result.loads.nUlsColKN.toFixed(0)} kN
              </span>
            </div>

            {viewMode === '3d' ? (
              <div className="h-[310px]">
                <PileCapViewport3D inputs={inputs} result={result} />
              </div>
            ) : null}

            <PileCapPlanAndTrussSVG inputs={inputs} result={result} />
          </div>

          {/* Pile Reactions & Verdicts Table */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="text-xs font-bold text-slate-200 mb-1.5">
                各基樁反力分布 · Pile Reactions (Rigid Cap)
              </div>
              <table className="w-full text-[11px] font-mono">
                <thead className="text-[10px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-1 text-left">Pile</th>
                    <th className="py-1 text-right">x, y (mm)</th>
                    <th className="py-1 text-right">SLS (kN)</th>
                    <th className="py-1 text-right">ULS (kN)</th>
                    <th className="py-1 text-right">SLS/P_a</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.loads.piles.map((p) => (
                    <tr key={p.id}>
                      <td className="py-1 font-bold text-sky-300">{p.id}</td>
                      <td className="py-1 text-right text-slate-400">
                        ({p.xMm.toFixed(0)}, {p.yMm.toFixed(0)})
                      </td>
                      <td className={`py-1 text-right ${p.slsKN < 0 ? 'text-red-400 font-bold' : 'text-slate-200'}`}>
                        {p.slsKN.toFixed(1)}
                      </td>
                      <td className={`py-1 text-right ${p.ulsKN < 0 ? 'text-red-400 font-bold' : 'text-rose-300'}`}>
                        {p.ulsKN.toFixed(1)}
                      </td>
                      <td className={`py-1 text-right ${p.slsUtil > 1 ? 'text-red-400 font-bold' : 'text-emerald-300'}`}>
                        {Number.isFinite(p.slsUtil) ? `${(p.slsUtil * 100).toFixed(1)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
              <div className="text-xs font-bold text-slate-200">
                分項規範檢核摘要 · HKCP-2013 &amp; CoP 2017 Verdicts
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {(
                  [
                    ['SLS 單樁荷載', result.verdicts.slsPileLoad],
                    ['桁架底筋 (X)', result.verdicts.trussFlexureX],
                    ...(inputs.pileCount === 4 ? ([['桁架底筋 (Y)', result.verdicts.trussFlexureY]] as const) : []),
                    ['柱周壓剪 u0', result.verdicts.colFaceShear],
                    ['0.2φ 臨界剪力', result.verdicts.criticalSectionShear],
                    ['1.5d 沖切剪力', result.verdicts.punchingShear],
                    ['樁外錨固 L_anc', result.verdicts.anchorageDetailing],
                    ['樁身/岩土承載', result.verdicts.pileGeotechCapacity],
                    ['群樁沉降/側力', result.verdicts.groupSettlementLateral],
                  ] as [string, PileCapVerdict][]
                ).map(([lbl, v]) => (
                  <div key={lbl} className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1">
                    <span className="text-slate-300 truncate">{lbl}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[9.5px] font-mono font-bold ${verdictPillClass(v)}`}>
                      {v.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Native A4 Print-Only Calculation Sheet */}
        <article className="hidden print:block print:bg-white text-slate-900 text-xs space-y-3" data-testid="pile-cap-print-sheet">
          <header className="border-2 border-slate-900 p-3 flex justify-between items-start">
            <div>
              <h1 className="text-base font-bold">
                HKStructViz — Reinforced Concrete Pile Cap Design Calculation Sheet
              </h1>
              <p className="text-[10.5px] text-slate-700">
                Design Standards: HK BD CoP Concrete 2013 (2020 Ed., Cl. 6.7.3, Fig. 6.19, Table 6.3, Table 9.1, Cl. 8.4.4) &amp; CoP Foundations 2017 (2024 Ed., Ch. 5)
              </p>
              <p className="text-[10px] font-mono text-slate-700 mt-1">
                {inputs.pileCount}-Pile Cap · Cap {(result.geometry.capLxMm / 1000).toFixed(2)}×{(result.geometry.capLyMm / 1000).toFixed(2)} m × h={inputs.thicknessMm} mm · φ={inputs.pileDiaMm} mm · L={inputs.pileSpacingXMm} mm (L/φ={result.geometry.maxSpacingRatio.toFixed(2)}) · Col {inputs.colCxMm}×{inputs.colCyMm} mm · C{inputs.fcu} · Grade {inputs.steelGrade}
              </p>
            </div>
            <div className="text-right font-mono text-[10.5px] whitespace-nowrap shrink-0 pl-3">
              <div>HKStructViz v{version} ({sha})</div>
              <div>Overall: {result.verdicts.overall.replace('_', ' ')}</div>
            </div>
          </header>

          {result.blocked ? (
            <div className="border border-red-800 p-3 text-red-900">
              <strong>ANALYSIS BLOCKED (Fail-Closed):</strong>
              <ul className="list-disc pl-5 mt-1">
                {result.blockReasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <div className="break-inside-avoid">
                <PileCapPlanAndTrussSVG inputs={inputs} result={result} forPrint />
              </div>

              <div className="border border-slate-400 p-2 text-[10px] break-inside-avoid">
                <strong>Scope &amp; Unassessed Items (NOT ASSESSED):</strong> Pile structural/geotechnical shaft &amp; end-bearing resistance (user-supplied P_allow = {inputs.pileAllowableLoadKN} kN; basis: {inputs.pileProvenanceNote}), pile-group settlement, lateral p–y resistance, and 3D Cl. 6.9 nodal bearing zones are NOT ASSESSED in this module.
              </div>

              <table className="w-full border-collapse border border-slate-700 text-[10.5px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-700 p-1.5 text-left w-[70%]">Calculation Steps &amp; Numerical Substitution</th>
                    <th className="border border-slate-700 p-1.5 text-left w-[30%]">HK BD CoP Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {result.steps.map((st) => (
                    <tr key={st.stepId} className="break-inside-avoid">
                      <td className="border border-slate-700 p-2 align-top space-y-1">
                        <div className="font-bold">
                          {st.titleZh} / {st.titleEn} — [{st.verdict}]
                        </div>
                        <div><MathBlock latex={st.formulaLatex} /></div>
                        <div><MathBlock latex={st.substitutionLatex} /></div>
                        <p className="text-[10px] text-slate-700">{st.noteZh}</p>
                      </td>
                      <td className="border border-slate-700 p-2 align-top text-[10px]">
                        <div className="font-semibold">{st.clauseRef}</div>
                        <div>Printed: {st.printedPage} · PDF p.{st.pdfPage}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </article>
      </section>

      {/* 3. RIGHT PANE: HK BD CoP Provenance Drawer */}
      <div className="lg:h-full lg:min-h-0 lg:overflow-hidden print:hidden">
        <div className="flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden">
          <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-100 leading-tight truncate">
                  屋宇署 CoP 公式溯源 · Pile Cap Provenance
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  HKCP-2020 Cl. 6.7.3 · Fig. 6.19 · CoP 2017 Ch. 5
                </p>
              </div>
            </div>
            <span
              data-testid="pile-cap-overall-badge"
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shrink-0 border ${verdictPillClass(result.verdicts.overall)}`}
            >
              {result.verdicts.overall.replace('_', ' ')}
            </span>
          </div>

          {/* Scope Boundary Banner */}
          <div className="p-2.5 border-b border-slate-800 bg-amber-950/30 text-xs text-amber-200 leading-relaxed" data-testid="pile-cap-scope-banner">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0 break-words">
                <b>模型界線 / Scope：</b>
                單柱剛性 2/3/4 樁承台桁架類比（Cl. 6.7.3.2）、0.2φ 臨界剪力（Fig. 6.19）與 L/φ &gt; 3 條件式 1.5d 沖切。樁身岩土承載、群樁沉降及水平側力屬 <b>NOT ASSESSED</b>；出現拉力樁或欠缺 P_allow 依據一律 <b>BLOCKED</b>。
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {result.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-2 text-[11px] text-amber-200 space-y-1">
                {result.warnings.map((w, i) => (
                  <p key={i}>⚠ {w}</p>
                ))}
              </div>
            )}

            {result.steps.map((st) => {
              const expanded = selectedStepId === st.stepId || selectedStepId === null;
              return (
                <div
                  key={st.stepId}
                  data-testid={`pile-cap-step-${st.stepId}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/75 p-2.5 space-y-1.5"
                >
                  <button
                    type="button"
                    onClick={() => store.setSelectedStepId(selectedStepId === st.stepId ? null : st.stepId)}
                    className="w-full flex items-center justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 leading-snug">{st.titleZh}</div>
                      <div className="text-[10px] text-slate-400">{st.titleEn}</div>
                    </div>
                    <span className={`rounded border px-1.5 py-0.5 text-[9.5px] font-mono font-bold shrink-0 ${verdictPillClass(st.verdict)}`}>
                      {st.verdict}
                    </span>
                  </button>
                  <div className="font-mono text-[11px] text-sky-300">{st.valueText}</div>
                  {expanded && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                      <div className="overflow-x-auto text-[11px]"><MathBlock latex={st.formulaLatex} /></div>
                      <div className="overflow-x-auto text-[10.5px] text-sky-300"><MathBlock latex={st.substitutionLatex} /></div>
                      <p className="text-[10.5px] text-slate-300 leading-relaxed">{st.noteZh}</p>
                      <a
                        href={st.codeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-[10px] text-amber-300 underline underline-offset-2"
                      >
                        {st.clauseRef} ({st.printedPage} · PDF p.{st.pdfPage}) ↗
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}

export default PileCapWorkspace;
