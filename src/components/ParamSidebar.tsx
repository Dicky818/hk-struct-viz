import { Sliders, Layers } from 'lucide-react';
import type { BeamInputs, BeamSupportType, ConcreteGrade } from '../types/structural';
import { CONCRETE_GRADES, HK_BEAM_PRESETS } from '../engine/beamSolver';

interface ParamSidebarProps {
  inputs: BeamInputs;
  activePreset: string | null;
  onChange: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
  onApplyPreset: (key: string) => void;
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-sky-300">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
      />
    </label>
  );
}

export function ParamSidebar({
  inputs,
  activePreset,
  onChange,
  onApplyPreset,
}: ParamSidebarProps) {
  const supportOptions: { id: BeamSupportType; label: string }[] = [
    { id: 'simply-supported', label: '簡支梁' },
    { id: 'cantilever', label: '懸臂梁' },
    { id: 'two-span-continuous', label: '兩跨連續梁' },
  ];

  return (
    <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
      {/* Presets */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Layers className="h-3.5 w-3.5 text-sky-400" /> 香港常見工程預設 (Presets)
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {Object.entries(HK_BEAM_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              onClick={() => onApplyPreset(key)}
              className={`text-left rounded-lg border px-2.5 py-1.5 transition-colors ${
                activePreset === key
                  ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-semibold">{preset.label}</div>
              <div className="text-[10px] text-slate-400 line-clamp-1">{preset.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Support System */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Sliders className="h-3.5 w-3.5 text-sky-400" /> 支承與幾何參數
        </div>
        <div className="grid grid-cols-3 gap-1">
          {supportOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange('supportType', opt.id)}
              className={`rounded-md py-1.5 text-[11px] font-semibold border transition-colors ${
                inputs.supportType === opt.id
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 pt-1">
          <SliderField
            label={inputs.supportType === 'two-span-continuous' ? '單跨跨度 L (每跨)' : '有效跨度 L'}
            value={inputs.spanM}
            min={inputs.supportType === 'cantilever' ? 1.0 : 2.0}
            max={inputs.supportType === 'cantilever' ? 6.0 : 12.0}
            step={0.1}
            unit="m"
            onChange={(v) => onChange('spanM', v)}
          />
          <SliderField
            label="梁寬 b"
            value={inputs.widthMm}
            min={200}
            max={800}
            step={25}
            unit="mm"
            onChange={(v) => onChange('widthMm', v)}
          />
          <SliderField
            label="梁總深 h"
            value={inputs.depthMm}
            min={300}
            max={1200}
            step={25}
            unit="mm"
            onChange={(v) => onChange('depthMm', v)}
          />
          <SliderField
            label="名義保護層 Cover"
            value={inputs.coverMm}
            min={25}
            max={60}
            step={5}
            unit="mm"
            onChange={(v) => onChange('coverMm', v)}
          />
        </div>
      </section>

      {/* Materials */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="text-xs font-bold text-slate-200 uppercase tracking-wider">
          材料與配筋規格 (CoP Sec. 3)
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">混凝土等級 fcu</span>
            <select
              value={inputs.fcu}
              onChange={(e) => onChange('fcu', Number(e.target.value) as ConcreteGrade)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono"
            >
              {CONCRETE_GRADES.map((g) => (
                <option key={g} value={g}>
                  C{g} ({g} MPa)
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">鋼筋等級 fy</span>
            <select
              value={inputs.fy}
              onChange={(e) => onChange('fy', Number(e.target.value) as 500 | 250)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono"
            >
              <option value={500}>Grade 500B/C</option>
              <option value={250}>Grade 250</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">主筋直徑 φ</span>
            <select
              value={inputs.mainBarDia}
              onChange={(e) =>
                onChange('mainBarDia', Number(e.target.value) as 16 | 20 | 25 | 32)
              }
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono"
            >
              {[16, 20, 25, 32].map((d) => (
                <option key={d} value={d}>
                  T{d} ({d} mm)
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">箍筋直徑 φv</span>
            <select
              value={inputs.linkDia}
              onChange={(e) => onChange('linkDia', Number(e.target.value) as 8 | 10 | 12)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono"
            >
              {[8, 10, 12].map((d) => (
                <option key={d} value={d}>
                  T{d} ({d} mm)
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Loads */}
      <section className="space-y-3 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            荷載參數 (CoP DIL 2011)
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.includeSelfWeight}
              onChange={(e) => onChange('includeSelfWeight', e.target.checked)}
              className="accent-sky-500"
            />
            計入自重
          </label>
        </div>

        <SliderField
          label="附加均佈恆載 Gk"
          value={inputs.gkExtra}
          min={0}
          max={80}
          step={1}
          unit="kN/m"
          onChange={(v) => onChange('gkExtra', v)}
        />
        <SliderField
          label="均佈活載 Qk"
          value={inputs.qk}
          min={0}
          max={80}
          step={1}
          unit="kN/m"
          onChange={(v) => onChange('qk', v)}
        />
        <SliderField
          label={inputs.supportType === 'cantilever' ? '端點集中恆載 Pk,G' : '跨中集中恆載 Pk,G'}
          value={inputs.pointLoadGk}
          min={0}
          max={200}
          step={5}
          unit="kN"
          onChange={(v) => onChange('pointLoadGk', v)}
        />
        <SliderField
          label={inputs.supportType === 'cantilever' ? '端點集中活載 Pk,Q' : '跨中集中活載 Pk,Q'}
          value={inputs.pointLoadQk}
          min={0}
          max={200}
          step={5}
          unit="kN"
          onChange={(v) => onChange('pointLoadQk', v)}
        />
        <SliderField
          label="服務軸向力 Nk (+壓 / -拉)"
          value={inputs.axialNk}
          min={-300}
          max={900}
          step={10}
          unit="kN"
          onChange={(v) => onChange('axialNk', v)}
        />

        {inputs.supportType === 'two-span-continuous' && (
          <SliderField
            label="支座彎矩重分佈 (Cl. 5.2.9)"
            value={inputs.redistributionPct}
            min={0}
            max={30}
            step={5}
            unit="%"
            onChange={(v) => onChange('redistributionPct', v)}
          />
        )}
      </section>
    </aside>
  );
}
