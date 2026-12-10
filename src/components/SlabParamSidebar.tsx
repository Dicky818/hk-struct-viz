import { Layers, ShieldAlert, Sparkles, Sliders, SquareDashed } from 'lucide-react';
import { HKCP_BAR_SIZES, CONCRETE_GRADES, STEEL_GRADES } from '../engine/hkcpMaterials';
import { HK_SLAB_PRESETS } from '../store/useSlabStore';
import { TABLE_6_6_AND_6_7 } from '../engine/slabTables';
import { NumericParamField } from './NumericParamField';
import type { ConcreteGrade, HkBarDia, Language } from '../types/structural';
import type {
  ColumnLocationType,
  OneWaySupportType,
  SlabAnalysisResult,
  SlabInputs,
  SlabType,
  TwoWayCaseId,
} from '../types/slab';

interface SlabParamSidebarProps {
  lang: Language;
  inputs: SlabInputs;
  result: SlabAnalysisResult;
  activePresetId: string | null;
  onChange: <K extends keyof SlabInputs>(key: K, value: SlabInputs[K]) => void;
  onApplyPreset: (presetId: string) => void;
}

const SLAB_TYPES: { id: SlabType; zh: string; en: string }[] = [
  { id: 'one-way', zh: '單向板', en: 'One-Way' },
  { id: 'two-way', zh: '雙向板', en: 'Two-Way' },
  { id: 'flat-slab', zh: '無梁樓蓋', en: 'Flat Slab' },
  { id: 'waffle', zh: '井字／密肋', en: 'Waffle' },
  { id: 'transfer-slab', zh: '轉換板 Transfer Plate', en: 'Transfer Plate' },
];

const TWO_WAY_CASES: { id: TwoWayCaseId; zh: string; en: string }[] = [
  { id: 'table65_simply_supported', zh: 'Table 6.5 — 四邊簡支（無扭轉約束）', en: 'Table 6.5 — Simply Supported (4 edges)' },
  ...Object.values(TABLE_6_6_AND_6_7).map((c) => ({
    id: c.id as TwoWayCaseId,
    zh: c.labelZh,
    en: c.labelEn,
  })),
];

export function SlabParamSidebar({
  lang,
  inputs,
  result,
  activePresetId,
  onChange,
  onApplyPreset,
}: SlabParamSidebarProps) {
  const isEn = lang === 'en';
  const showColControls = inputs.slabType === 'flat-slab' || inputs.slabType === 'waffle';
  const isTransferSlab = inputs.slabType === 'transfer-slab';

  return (
    <aside className="h-full overflow-y-auto bg-slate-900/75 border-r border-slate-800 p-3 space-y-4">
      {/* 1. HK Engineering Presets */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Sparkles className="h-3.5 w-3.5" />
          {isEn ? 'HK Slab Engineering Presets' : '香港樓板工程預設 (Presets)'}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {Object.values(HK_SLAB_PRESETS).map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`text-left rounded-lg border px-2.5 py-2 transition-colors ${
                  active
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">
                  {isEn ? preset.nameEn : preset.name}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                  {isEn ? preset.descriptionEn : preset.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Slab System Selector */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Layers className="h-3.5 w-3.5" />
          {isEn ? 'Slab System & Geometry' : '樓板類型與幾何尺寸'}
        </div>

        <div className="grid grid-cols-2 gap-1">
          {SLAB_TYPES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                onChange('slabType', st.id);
                if (st.id === 'transfer-slab' && inputs.thicknessMm < 1000) {
                  onChange('thicknessMm', 2200);
                  onChange('coverMm', 50);
                  onChange('fcu', 50);
                  onChange('barDiaX', 32);
                  onChange('barDiaY', 32);
                  onChange('topBarDia', 32);
                  onChange('colWidthXmm', 1200);
                  onChange('colWidthYmm', 1200);
                }
              }}
              className={`rounded-md px-2 py-1.5 text-xs font-semibold border transition-colors ${
                st.id === 'transfer-slab' ? 'col-span-2' : ''
              } ${
                inputs.slabType === st.id
                  ? st.id === 'transfer-slab'
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? st.en : st.zh}
            </button>
          ))}
        </div>

        {/* One-Way Boundary Controls */}
        {inputs.slabType === 'one-way' && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
            <div className="text-[11px] font-semibold text-slate-300">
              {isEn ? 'One-Way Support Condition (Table 6.4 / Cl. 9.4)' : '單向板支承條件 (Table 6.4 / Cl. 9.4)'}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['simply-supported', '簡支', 'Simply'],
                  ['continuous', '連續板', 'Cont.'],
                  ['cantilever', '懸臂板', 'Cant.'],
                ] as [OneWaySupportType, string, string][]
              ).map(([val, zh, en]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChange('oneWaySupport', val)}
                  className={`rounded px-2 py-1 text-[11px] font-semibold border ${
                    inputs.oneWaySupport === val
                      ? 'bg-sky-500/20 border-sky-500 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {isEn ? en : zh}
                </button>
              ))}
            </div>
            {inputs.oneWaySupport === 'continuous' && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-400">{isEn ? 'Spans (2–5)' : '連續跨數 (2–5)'}</span>
                <div className="flex gap-1">
                  {([2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChange('oneWaySpanCount', n)}
                      className={`w-6 h-6 rounded text-xs font-mono font-bold border ${
                        inputs.oneWaySpanCount === n
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Two-Way Boundary Case Selector */}
        {inputs.slabType === 'two-way' && (
          <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
            <label className="text-[11px] font-semibold text-slate-300 block">
              {isEn ? 'Boundary Restraint (Table 6.5 / 6.6)' : '四邊支承邊界條件 (Table 6.5 / 6.6)'}
            </label>
            <select
              value={inputs.twoWayCase}
              onChange={(e) => onChange('twoWayCase', e.target.value as TwoWayCaseId)}
              className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              {TWO_WAY_CASES.map((c) => (
                <option key={c.id} value={c.id}>
                  {isEn ? c.en : c.zh}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Core Dimensions */}
        <NumericParamField
          label={isEn ? 'Span Lx (X-direction)' : 'X 向跨度 Lx'}
          value={inputs.lxM}
          min={inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever' ? 0.5 : 1.5}
          max={14.0}
          step={0.1}
          unit="m"
          onChange={(v) => onChange('lxM', v)}
        />
        <NumericParamField
          label={isEn ? 'Span Ly (Y-direction)' : 'Y 向跨度 Ly'}
          value={inputs.lyM}
          min={1.5}
          max={14.0}
          step={0.1}
          unit="m"
          onChange={(v) => onChange('lyM', v)}
        />
        <NumericParamField
          label={
            isTransferSlab
              ? isEn
                ? 'Transfer Plate Depth h'
                : '轉換板厚度 h (1000–3500)'
              : inputs.slabType === 'waffle'
              ? isEn
                ? 'Overall Depth h'
                : '井字板總深 h'
              : isEn
              ? 'Slab Thickness h'
              : '樓板厚度 h'
          }
          value={inputs.thicknessMm}
          min={isTransferSlab ? 600 : 100}
          max={isTransferSlab ? 4000 : 800}
          step={isTransferSlab ? 50 : 5}
          unit="mm"
          integerOnly
          onChange={(v) => onChange('thicknessMm', v)}
        />
        <NumericParamField
          label={isEn ? 'Nominal Cover c' : '名義保護層 c'}
          value={inputs.coverMm}
          min={15}
          max={isTransferSlab ? 75 : 60}
          step={5}
          unit="mm"
          integerOnly
          onChange={(v) => onChange('coverMm', v)}
        />
      </section>

      {/* 2B. Transfer Slab / Transfer Plate Parameters (Cl. 5.5, Cl. 6.1.5.7 & Apr 2024 Cl. 6.9) */}
      {isTransferSlab && (
        <section className="space-y-2.5 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            {isEn ? 'Transfer Plate & 3D STM (Cl. 5.5 / 6.9)' : '轉換柱荷載、支承與三維壓拉桿 (Cl. 5.5 / 6.9)'}
          </div>
          <div className="rounded-lg border border-amber-500/35 bg-amber-950/15 p-2.5 space-y-2.5">
            <NumericParamField
              label={isEn ? 'Upper Col Gk' : '上層轉換柱恆載 Gk,up'}
              value={inputs.transferUpperLoadGkKN ?? 6500}
              min={0}
              max={25000}
              step={100}
              unit="kN"
              integerOnly
              onChange={(v) => onChange('transferUpperLoadGkKN', v)}
            />
            <NumericParamField
              label={isEn ? 'Upper Col Qk' : '上層轉換柱活載 Qk,up'}
              value={inputs.transferUpperLoadQkKN ?? 1800}
              min={0}
              max={10000}
              step={50}
              unit="kN"
              integerOnly
              onChange={(v) => onChange('transferUpperLoadQkKN', v)}
            />
            <div className="grid grid-cols-2 gap-2">
              <NumericParamField
                label="上柱 cx,up"
                value={inputs.transferUpperColXmm ?? 900}
                min={300}
                max={2400}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('transferUpperColXmm', v)}
              />
              <NumericParamField
                label="上柱 cy,up"
                value={inputs.transferUpperColYmm ?? 900}
                min={300}
                max={2400}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('transferUpperColYmm', v)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <NumericParamField
                label="下柱 cx,low"
                value={inputs.colWidthXmm}
                min={400}
                max={2500}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('colWidthXmm', v)}
              />
              <NumericParamField
                label="下柱 cy,low"
                value={inputs.colWidthYmm}
                min={400}
                max={2500}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('colWidthYmm', v)}
              />
            </div>
            <NumericParamField
              label="水平傳力偏距 STM ah"
              value={inputs.transferStrutOffsetMm ?? 3000}
              min={500}
              max={6000}
              step={100}
              unit="mm"
              integerOnly
              onChange={(v) => onChange('transferStrutOffsetMm', v)}
            />
            <div className="grid grid-cols-2 gap-2">
              <NumericParamField
                label="配筋層數 Layers"
                value={inputs.transferBarLayers ?? 2}
                min={1}
                max={5}
                step={1}
                unit="層"
                integerOnly
                onChange={(v) => onChange('transferBarLayers', v)}
              />
              <NumericParamField
                label="下層層高 Hs"
                value={inputs.transferStoreyHeightBelowM ?? 6.0}
                min={2.8}
                max={12.0}
                step={0.1}
                unit="m"
                onChange={(v) => onChange('transferStoreyHeightBelowM', v)}
              />
            </div>

            {/* Lower column location (Fig. 6.15 truncated edge/corner perimeters) */}
            <div className="space-y-1 pt-1 border-t border-amber-500/20">
              <div className="text-[11px] font-semibold text-amber-200">
                {isEn ? 'Lower Column Location (Fig. 6.15)' : '下層支承柱位置 (Fig. 6.15)'}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['internal', '中柱 Int.', 'Internal'],
                    ['edge', '邊柱 Edge', 'Edge'],
                    ['corner', '角柱 Cor.', 'Corner'],
                  ] as [ColumnLocationType, string, string][]
                ).map(([loc, zh, en]) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onChange('columnLocation', loc)}
                    className={`rounded px-2 py-1.5 min-h-[38px] lg:min-h-0 text-[11px] font-semibold border ${
                      inputs.columnLocation === loc
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {isEn ? en : zh}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Moment Transfer Mt (Eq. 6.40/6.41) */}
            <div className="space-y-2 pt-1.5 border-t border-amber-500/20">
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="text-slate-200 font-medium">
                  {isEn ? 'Exact Mt Transfer (Eq. 6.40/6.41)' : '精確不平衡彎矩 Mt (Eq. 6.40/6.41)'}
                </span>
                <input
                  type="checkbox"
                  checked={inputs.useExactMomentTransfer}
                  onChange={(e) => onChange('useExactMomentTransfer', e.target.checked)}
                  className="accent-amber-500 h-4 w-4"
                />
              </label>
              {inputs.useExactMomentTransfer && (
                <NumericParamField
                  label={isEn ? 'Lower Col Transfer Mt' : '下柱傳遞彎矩 Mt'}
                  value={inputs.mtTransferKNm}
                  min={0}
                  max={100000}
                  step={50}
                  unit="kNm"
                  onChange={(v) => onChange('mtTransferKNm', v)}
                />
              )}
            </div>

            {/* MEP Opening within 6d (Fig. 6.14) */}
            <div className="space-y-2 pt-1.5 border-t border-amber-500/20">
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="flex items-center gap-1.5 font-semibold text-rose-200">
                  <SquareDashed className="h-3.5 w-3.5 text-rose-400" />
                  {isEn ? 'Opening Deduction (Fig. 6.14)' : '板面開孔沖切折減 (Fig. 6.14)'}
                </span>
                <input
                  type="checkbox"
                  checked={inputs.hasOpening}
                  onChange={(e) => onChange('hasOpening', e.target.checked)}
                  className="accent-rose-500 h-4 w-4"
                />
              </label>
              {inputs.hasOpening && (
                <div className="space-y-2 pt-1">
                  <NumericParamField
                    label={isEn ? 'Offset X (from lower col)' : '開孔中心 X 偏移'}
                    value={inputs.openingOffsetXmm}
                    min={-5000}
                    max={5000}
                    step={50}
                    unit="mm"
                    integerOnly
                    onChange={(v) => onChange('openingOffsetXmm', v)}
                  />
                  <NumericParamField
                    label={isEn ? 'Offset Y (from lower col)' : '開孔中心 Y 偏移'}
                    value={inputs.openingOffsetYmm}
                    min={-5000}
                    max={5000}
                    step={50}
                    unit="mm"
                    integerOnly
                    onChange={(v) => onChange('openingOffsetYmm', v)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <NumericParamField
                      label={isEn ? 'Hole Wx' : '孔寬 Wx'}
                      value={inputs.openingWidthXmm}
                      min={100}
                      max={2500}
                      step={50}
                      unit="mm"
                      integerOnly
                      onChange={(v) => onChange('openingWidthXmm', v)}
                    />
                    <NumericParamField
                      label={isEn ? 'Hole Wy' : '孔長 Wy'}
                      value={inputs.openingWidthYmm}
                      min={100}
                      max={2500}
                      step={50}
                      unit="mm"
                      integerOnly
                      onChange={(v) => onChange('openingWidthYmm', v)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Waffle / Ribbed Geometry (Cl. 6.1.4) */}
      {inputs.slabType === 'waffle' && (
        <section className="space-y-2.5 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {isEn ? 'Waffle / Ribbed Geometry (Cl. 6.1.4)' : '井字／密肋幾何 (Cl. 6.1.4)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(['two-way', 'one-way'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => onChange('waffleDirection', dir)}
                className={`rounded px-2 py-1 text-xs font-semibold border ${
                  inputs.waffleDirection === dir
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {dir === 'two-way'
                  ? isEn
                    ? 'Two-Way Waffle'
                    : '雙向井字板'
                  : isEn
                  ? 'One-Way Ribbed'
                  : '單向密肋板'}
              </button>
            ))}
          </div>
          <NumericParamField
            label={isEn ? 'Topping hf (Table 6.9)' : '面層厚度 hf (Table 6.9)'}
            value={inputs.toppingMm}
            min={50}
            max={200}
            step={5}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('toppingMm', v)}
          />
          <NumericParamField
            label={isEn ? 'Rib Width bw' : '肋梁寬度 bw'}
            value={inputs.ribWidthMm}
            min={100}
            max={350}
            step={5}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('ribWidthMm', v)}
          />
          <NumericParamField
            label={isEn ? 'Rib Spacing sr (≤1500)' : '肋中心距 sr (≤1500)'}
            value={inputs.ribSpacingMm}
            min={450}
            max={1600}
            step={25}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('ribSpacingMm', v)}
          />
          <NumericParamField
            label={isEn ? 'Solid Head Size' : '柱頂實心頭寬度 Solid Head'}
            value={inputs.solidHeadSizeMm}
            min={1000}
            max={4500}
            step={100}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('solidHeadSizeMm', v)}
          />
          <NumericParamField
            label={isEn ? 'Tension Bars / Rib' : '每肋底部主筋支數'}
            value={inputs.waffleBarsPerRib}
            min={1}
            max={4}
            step={1}
            unit={isEn ? 'bars' : '支'}
            integerOnly
            onChange={(v) => onChange('waffleBarsPerRib', v)}
          />
          <div className="space-y-1 rounded border border-slate-800 bg-slate-950/60 p-2">
            <div className="flex items-center justify-between text-[10px] text-sky-300">
              <span>實心頭每肋頂筋 / Top Bars per Rib (Cl. 6.1.4.4)</span>
              <button
                type="button"
                data-testid="waffle-top-bars-mode-toggle"
                onClick={() =>
                  onChange(
                    'waffleTopBarsPerRib',
                    inputs.waffleTopBarsPerRib === undefined ? 2 : undefined
                  )
                }
                className="underline text-amber-300"
              >
                {inputs.waffleTopBarsPerRib === undefined ? '改為手動支數' : '改回按頂筋間距折算'}
              </button>
            </div>
            {inputs.waffleTopBarsPerRib !== undefined ? (
              <NumericParamField
                label="每肋頂部負筋支數 / Top Bars / Rib"
                value={inputs.waffleTopBarsPerRib}
                min={1}
                max={6}
                step={1}
                unit="支"
                integerOnly
                onChange={(v) => onChange('waffleTopBarsPerRib', v)}
              />
            ) : (
              <div className="text-[10px] text-slate-400">
                依頂部負筋 T{inputs.topBarDia}@{inputs.topBarSpacingMm} 按肋距 sr={inputs.ribSpacingMm} mm 折算每肋有效頂筋。
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Flat Slab / Waffle Column, Drop Panel, Opening & Punching Controls */}
      {showColControls && (
        <section className="space-y-2.5 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            {isEn ? 'Column, Drop & Punching (Cl. 6.1.5)' : '支承柱、托板與沖切參數 (Cl. 6.1.5)'}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['internal', '中柱 Int.', 'Internal'],
                ['edge', '邊柱 Edge', 'Edge'],
                ['corner', '角柱 Cor.', 'Corner'],
              ] as [ColumnLocationType, string, string][]
            ).map(([loc, zh, en]) => (
              <button
                key={loc}
                type="button"
                onClick={() => onChange('columnLocation', loc)}
                className={`rounded px-2 py-1 text-[11px] font-semibold border ${
                  inputs.columnLocation === loc
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {isEn ? en : zh}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumericParamField
              label={isEn ? 'Col cx' : '柱寬 cx'}
              value={inputs.colWidthXmm}
              min={250}
              max={1500}
              step={25}
              unit="mm"
              integerOnly
              onChange={(v) => onChange('colWidthXmm', v)}
            />
            <NumericParamField
              label={isEn ? 'Col cy' : '柱深 cy'}
              value={inputs.colWidthYmm}
              min={250}
              max={1500}
              step={25}
              unit="mm"
              integerOnly
              onChange={(v) => onChange('colWidthYmm', v)}
            />
          </div>

          {/* Drop Panel & Column Head (Flat Slab) */}
          {inputs.slabType === 'flat-slab' && (
            <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span className="font-semibold text-slate-200">
                  {isEn ? 'Drop Panel (Cl. 6.1.5.1)' : '啟用柱頂托板 Drop Panel'}
                </span>
                <input
                  type="checkbox"
                  checked={inputs.hasDropPanel}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onChange('hasDropPanel', checked);
                    if (checked) {
                      if (inputs.dropEdgeTopBarDia === undefined) onChange('dropEdgeTopBarDia', inputs.topBarDia);
                      if (inputs.dropEdgeTopBarSpacingMm === undefined) onChange('dropEdgeTopBarSpacingMm', inputs.topBarSpacingMm);
                    }
                  }}
                  className="accent-emerald-500"
                />
              </label>
              {inputs.hasDropPanel && (
                <div className="space-y-2 pt-1">
                  <NumericParamField
                    label={isEn ? 'Drop Width (X = Y)' : '托板平面寬度'}
                    value={inputs.dropSizeXmm}
                    min={1000}
                    max={4500}
                    step={100}
                    unit="mm"
                    integerOnly
                    onChange={(v) => {
                      onChange('dropSizeXmm', v);
                      onChange('dropSizeYmm', v);
                    }}
                  />
                  <NumericParamField
                    label={isEn ? 'Drop Extra Depth' : '托板加厚深度'}
                    value={inputs.dropExtraDepthMm}
                    min={50}
                    max={350}
                    step={25}
                    unit="mm"
                    integerOnly
                    onChange={(v) => onChange('dropExtraDepthMm', v)}
                  />
                  <div className="space-y-1.5 rounded border border-emerald-500/30 bg-emerald-950/15 p-2">
                    <div className="text-[10px] font-semibold text-emerald-300">
                      托板外緣普通板段實配頂筋（取代舊 0.75 估算） / Drop-Edge Outer Top Steel
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">
                          外緣 X 頂筋 φ
                        </label>
                        <select
                          data-testid="drop-edge-top-bar-dia"
                          value={inputs.dropEdgeTopBarDia ?? inputs.topBarDia}
                          onChange={(e) => onChange('dropEdgeTopBarDia', Number(e.target.value) as HkBarDia)}
                          className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-emerald-300"
                        >
                          {HKCP_BAR_SIZES.map((d) => (
                            <option key={d} value={d}>
                              T{d} (Ø{d}mm)
                            </option>
                          ))}
                        </select>
                      </div>
                      <NumericParamField
                        label="外緣 X 間距"
                        value={inputs.dropEdgeTopBarSpacingMm ?? inputs.topBarSpacingMm}
                        min={75}
                        max={400}
                        step={25}
                        unit="mm"
                        integerOnly
                        onChange={(v) => onChange('dropEdgeTopBarSpacingMm', v)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">
                          外緣 Y 頂筋 φ
                        </label>
                        <select
                          data-testid="drop-edge-top-bar-dia-y"
                          value={inputs.dropEdgeTopBarDiaY ?? inputs.dropEdgeTopBarDia ?? inputs.topBarDia}
                          onChange={(e) => onChange('dropEdgeTopBarDiaY', Number(e.target.value) as HkBarDia)}
                          className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-emerald-300"
                        >
                          {HKCP_BAR_SIZES.map((d) => (
                            <option key={d} value={d}>
                              T{d} (Ø{d}mm)
                            </option>
                          ))}
                        </select>
                      </div>
                      <NumericParamField
                        label="外緣 Y 間距"
                        value={inputs.dropEdgeTopBarSpacingYmm ?? inputs.dropEdgeTopBarSpacingMm ?? inputs.topBarSpacingMm}
                        min={75}
                        max={400}
                        step={25}
                        unit="mm"
                        integerOnly
                        onChange={(v) => onChange('dropEdgeTopBarSpacingYmm', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between text-xs cursor-pointer pt-1 border-t border-slate-800/80">
                <span className="font-semibold text-slate-200">
                  {isEn ? 'Flared Column Head (Eq. 6.37)' : '啟用擴口柱帽 Column Head'}
                </span>
                <input
                  type="checkbox"
                  checked={inputs.hasColumnHead}
                  onChange={(e) => onChange('hasColumnHead', e.target.checked)}
                  className="accent-emerald-500"
                />
              </label>
              {inputs.hasColumnHead && (
                <NumericParamField
                  label={isEn ? 'Column Head Eff. Dia' : '柱帽有效寬度 lh'}
                  value={inputs.columnHeadDiaMm}
                  min={600}
                  max={2500}
                  step={50}
                  unit="mm"
                  integerOnly
                  onChange={(v) => onChange('columnHeadDiaMm', v)}
                />
              )}

              {/* HK 0.9 Flat Slab Deflection Factor */}
              <label className="flex items-center justify-between text-xs cursor-pointer pt-1 border-t border-slate-800/80">
                <span className="text-slate-300">
                  {isEn ? 'HK 0.9 Deflection Factor (no drop ≥ l/3)' : '套用香港 0.9 無托板撓度折減'}
                </span>
                <input
                  type="checkbox"
                  checked={inputs.applyFlatSlab09Factor}
                  onChange={(e) => onChange('applyFlatSlab09Factor', e.target.checked)}
                  className="accent-sky-500"
                />
              </label>
            </div>
          )}

          {/* Moment Transfer Mt */}
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-slate-200 font-medium">
                {isEn ? 'Exact Mt Transfer (Eq. 6.40/6.41)' : '精確不平衡彎矩 Mt (Eq. 6.40/6.41)'}
              </span>
              <input
                type="checkbox"
                checked={inputs.useExactMomentTransfer}
                onChange={(e) => onChange('useExactMomentTransfer', e.target.checked)}
                className="accent-sky-500"
              />
            </label>
            {inputs.useExactMomentTransfer && (
              <NumericParamField
                label={isEn ? 'Transfer Moment Mt' : '柱板傳遞彎矩 Mt'}
                value={inputs.mtTransferKNm}
                min={0}
                max={800}
                step={5}
                unit="kNm"
                onChange={(v) => onChange('mtTransferKNm', v)}
              />
            )}
          </div>

          {/* Interactive Rectangular MEP Opening (Fig. 6.14) */}
          <div className="space-y-2 rounded-lg border border-rose-500/30 bg-rose-950/15 p-2.5">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="flex items-center gap-1.5 font-semibold text-rose-200">
                <SquareDashed className="h-3.5 w-3.5 text-rose-400" />
                {isEn ? 'Slab MEP Opening (Fig. 6.14)' : '板面開孔沖切折減 (Fig. 6.14)'}
              </span>
              <input
                type="checkbox"
                checked={inputs.hasOpening}
                onChange={(e) => onChange('hasOpening', e.target.checked)}
                className="accent-rose-500"
              />
            </label>
            {inputs.hasOpening && (
              <div className="space-y-2 pt-1">
                <NumericParamField
                  label="6d 內開孔數量（僅支援 1 孔，多孔 NOT_ASSESSED） / Opening Count"
                  value={inputs.openingCount ?? 1}
                  min={1}
                  max={4}
                  step={1}
                  unit="個"
                  integerOnly
                  onChange={(v) => onChange('openingCount', v)}
                />
                <NumericParamField
                  label={isEn ? 'Offset X (from col)' : '開孔中心 X 偏移'}
                  value={inputs.openingOffsetXmm}
                  min={-2500}
                  max={2500}
                  step={25}
                  unit="mm"
                  integerOnly
                  onChange={(v) => onChange('openingOffsetXmm', v)}
                />
                <NumericParamField
                  label={isEn ? 'Offset Y (from col)' : '開孔中心 Y 偏移'}
                  value={inputs.openingOffsetYmm}
                  min={-2500}
                  max={2500}
                  step={25}
                  unit="mm"
                  integerOnly
                  onChange={(v) => onChange('openingOffsetYmm', v)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <NumericParamField
                    label={isEn ? 'Hole Wx' : '孔寬 Wx'}
                    value={inputs.openingWidthXmm}
                    min={100}
                    max={1200}
                    step={25}
                    unit="mm"
                    integerOnly
                    onChange={(v) => onChange('openingWidthXmm', v)}
                  />
                  <NumericParamField
                    label={isEn ? 'Hole Wy' : '孔長 Wy'}
                    value={inputs.openingWidthYmm}
                    min={100}
                    max={1200}
                    step={25}
                    unit="mm"
                    integerOnly
                    onChange={(v) => onChange('openingWidthYmm', v)}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Materials & HKCP-2020 Reinforcement */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Sliders className="h-3.5 w-3.5" />
          {isEn ? 'Materials & CS2:2012 Rebar' : '材料與 HKCP-2020 配筋規格'}
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-xs">
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">fcu (MPa)</label>
            <select
              value={inputs.fcu}
              onChange={(e) => onChange('fcu', Number(e.target.value) as ConcreteGrade)}
              className="w-full rounded bg-slate-950 border border-slate-700 px-1.5 py-1 font-mono text-sky-300"
            >
              {CONCRETE_GRADES.map((g) => (
                <option key={g} value={g}>
                  C{g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Main fy' : '主筋級別'}
            </label>
            <select
              value={inputs.mainSteelGrade}
              onChange={(e) => onChange('mainSteelGrade', e.target.value as SlabInputs['mainSteelGrade'])}
              className="w-full rounded bg-slate-950 border border-slate-700 px-1.5 py-1 font-mono text-sky-300"
            >
              {STEEL_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Link fyv' : '箍筋級別'}
            </label>
            <select
              value={inputs.linkSteelGrade}
              onChange={(e) => onChange('linkSteelGrade', e.target.value as SlabInputs['linkSteelGrade'])}
              className="w-full rounded bg-slate-950 border border-slate-700 px-1.5 py-1 font-mono text-emerald-300"
            >
              {STEEL_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Bottom X & Y Bars */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Bottom X Bar φ' : '底筋 X 向直徑 φx'}
            </label>
            <select
              value={inputs.barDiaX}
              onChange={(e) => onChange('barDiaX', Number(e.target.value) as HkBarDia)}
              className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-rose-300"
            >
              {HKCP_BAR_SIZES.map((d) => (
                <option key={d} value={d}>
                  T{d} (Ø{d}mm)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Bottom Y Bar φ' : '底筋 Y 向直徑 φy'}
            </label>
            <select
              value={inputs.barDiaY}
              onChange={(e) => onChange('barDiaY', Number(e.target.value) as HkBarDia)}
              className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-amber-300"
            >
              {HKCP_BAR_SIZES.map((d) => (
                <option key={d} value={d}>
                  T{d} (Ø{d}mm)
                </option>
              ))}
            </select>
          </div>
        </div>

        {inputs.slabType !== 'waffle' && (
          <>
            <NumericParamField
              label={isEn ? 'Bottom X Spacing' : '底筋 X 向間距 sx'}
              value={inputs.barSpacingXmm}
              min={75}
              max={400}
              step={25}
              unit="mm"
              integerOnly
              onChange={(v) => onChange('barSpacingXmm', v)}
            />
            <NumericParamField
              label={isEn ? 'Bottom Y Spacing' : '底筋 Y 向間距 sy'}
              value={inputs.barSpacingYmm}
              min={75}
              max={450}
              step={25}
              unit="mm"
              integerOnly
              onChange={(v) => onChange('barSpacingYmm', v)}
            />
          </>
        )}

        {/* Top Bar & Punching Link Dia */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Top Hogging Bar φ' : '頂部負筋直徑 φtop'}
            </label>
            <select
              value={inputs.topBarDia}
              onChange={(e) => onChange('topBarDia', Number(e.target.value) as HkBarDia)}
              className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-sky-300"
            >
              {HKCP_BAR_SIZES.map((d) => (
                <option key={d} value={d}>
                  T{d} (Ø{d}mm)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-0.5">
              {isEn ? 'Punching Link φv' : '沖切箍筋直徑 φv'}
            </label>
            <select
              value={inputs.punchLinkDia}
              onChange={(e) => onChange('punchLinkDia', Number(e.target.value) as HkBarDia)}
              className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-emerald-300"
            >
              {[8, 10, 12, 16].map((d) => (
                <option key={d} value={d}>
                  T{d} (Ø{d}mm)
                </option>
              ))}
            </select>
          </div>
        </div>

        <NumericParamField
          label={isEn ? 'Top Bar Spacing' : '頂部負筋間距 s_top'}
          value={inputs.topBarSpacingMm}
          min={75}
          max={400}
          step={25}
          unit="mm"
          integerOnly
          onChange={(v) => onChange('topBarSpacingMm', v)}
        />

        {(inputs.slabType === 'two-way' || inputs.slabType === 'flat-slab' || (inputs.slabType === 'waffle' && inputs.waffleDirection === 'two-way')) && (
          <div className="space-y-2 rounded border border-slate-800 bg-slate-950/60 p-2">
            <div className="text-[10px] font-semibold text-sky-300">
              {inputs.slabType === 'two-way'
                ? '長向連續邊頂筋（Y 向） / Long-Span Continuous Top Steel (Y)'
                : '柱周雙向頂筋（Y 向內層） / Orthogonal Column Top Steel (Y)'}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">
                  Y 頂筋直徑 φtop,Y
                </label>
                <select
                  data-testid="slab-top-bar-dia-y"
                  value={inputs.topBarDiaY ?? inputs.topBarDia}
                  onChange={(e) => onChange('topBarDiaY', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded bg-slate-950 border border-slate-700 px-2 py-1 font-mono text-sky-300"
                >
                  {HKCP_BAR_SIZES.map((d) => (
                    <option key={d} value={d}>
                      T{d} (Ø{d}mm)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <NumericParamField
                  label="Y 頂筋間距 s_top,Y"
                  value={inputs.topBarSpacingYmm ?? inputs.topBarSpacingMm}
                  min={75}
                  max={400}
                  step={25}
                  unit="mm"
                  integerOnly
                  onChange={(v) => onChange('topBarSpacingYmm', v)}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6. Surface Loads & SLS Crack Limit */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800 pb-4">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-400">
          <span>{isEn ? 'Area Loads (CoP DIL 2011)' : '樓面荷載 (CoP DIL 2011)'}</span>
          <span className="font-mono text-[10px] text-amber-300">
            n_ULS = {result.nUlsKPa.toFixed(2)} kPa
          </span>
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer">
          <span className="text-slate-300">
            {`計入樓板自重 / Include slab self-weight (${result.selfWeightKPa.toFixed(3)} kN/m²)`}
          </span>
          <input
            type="checkbox"
            aria-label="計入樓板自重 / Include slab self-weight"
            data-testid="slab-include-self-weight"
            checked={inputs.includeSelfWeight}
            onChange={(e) => onChange('includeSelfWeight', e.target.checked)}
            className="accent-sky-500 h-4 w-4 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
          />
        </label>

        {(inputs.slabType === 'one-way' || inputs.slabType === 'two-way' || inputs.slabType === 'waffle' || inputs.slabType === 'flat-slab') && (
          <label className="flex items-start justify-between gap-2 text-xs cursor-pointer rounded border border-amber-800/60 p-2">
            <span className="text-amber-200">
              {inputs.slabType === 'flat-slab' || (inputs.slabType === 'waffle' && inputs.waffleDirection === 'two-way')
                ? '確認柱周雙向頂筋位於柱帶寬度並延伸越過檢核周界 ≥d（Cl. 6.1.5.7(c) & Cl. 6.1.2.5(c)）。此為用戶假設，非自動詳圖驗證。 / Confirm orthogonal top tension steel lies in column strip and extends >= d beyond checked perimeter (Cl. 6.1.5.7(c)). User assumption, not automatic detailing verification.'
                : '確認各檢核邊全數實配受拉筋有效：延伸 ≥d 或符合支承截斷／錨固（Cl. 6.1.2.5(c)）。此為用戶假設，非自動詳圖驗證。 / Confirm provided tension steel at each checked edge is effective: extends ≥d or satisfies support curtailment/anchorage (Cl. 6.1.2.5(c)). User assumption, not automatic detailing verification.'}
            </span>
            <input type="checkbox" data-testid="slab-shear-anchorage-confirmed" checked={inputs.slabShearAnchorageConfirmed === true}
              onChange={(e) => onChange('slabShearAnchorageConfirmed', e.target.checked)} className="accent-sky-500 h-4 w-4 shrink-0" />
          </label>
        )}

        <NumericParamField
          label={isEn ? 'SDL Finishes / Partitions Gk' : '飾面及間牆恆載 SDL'}
          value={inputs.gkFinishesKPa}
          min={0}
          max={12}
          step={0.25}
          unit="kPa"
          onChange={(v) => onChange('gkFinishesKPa', v)}
        />
        <NumericParamField
          label={isEn ? 'Imposed Live Load Qk' : '外加活荷載 Qk'}
          value={inputs.qkImposedKPa}
          min={0.5}
          max={15}
          step={0.25}
          unit="kPa"
          onChange={(v) => onChange('qkImposedKPa', v)}
        />

        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-slate-300">
            {isEn ? 'SLS Crack Limit wk (Cl. 7.2)' : 'SLS 裂縫限值 wk (Cl. 7.2)'}
          </span>
          <div className="flex gap-1">
            {([0.3, 0.2, 0.1] as const).map((lim) => (
              <button
                key={lim}
                type="button"
                onClick={() => onChange('crackLimitMm', lim)}
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold border ${
                  inputs.crackLimitMm === lim
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
                }`}
              >
                {lim.toFixed(1)}
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
}
