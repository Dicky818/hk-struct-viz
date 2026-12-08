import { Sliders, Layers, Plus, Trash2, CheckCircle2, XCircle, Star } from 'lucide-react';
import type {
  CircularLinkType,
  ColumnAnalysisResult,
  ColumnBracing,
  ColumnBottomEndCondition,
  ColumnEndCondition,
  ColumnInputs,
  ColumnLoadCase,
  ColumnShape,
  ConcreteGrade,
  HkBarDia,
  Language,
  SteelGrade,
} from '../types/structural';
import {
  barAreaMm2,
  COLUMN_LINK_SIZES,
  COLUMN_MAIN_BAR_SIZES,
  CONCRETE_GRADES,
  gradeToPrefix,
  STEEL_GRADES,
} from '../engine/hkcpMaterials';
import { HK_COLUMN_PRESETS, lookupEffectiveLengthBeta } from '../engine/columnSolver';
import { useColumnStore } from '../store/useColumnStore';
import { NumericParamField } from './NumericParamField';
import { ColumnSameSectionShearEditor } from './ColumnSameSectionShearEditor';

interface ColumnParamSidebarProps {
  lang: Language;
  inputs: ColumnInputs;
  result: ColumnAnalysisResult;
  activePreset: string | null;
  onChange: <K extends keyof ColumnInputs>(key: K, value: ColumnInputs[K]) => void;
  onApplyPreset: (key: string) => void;
  onSelectLoadCase: (id: string) => void;
  onUpdateLoadCase: <K extends keyof ColumnLoadCase>(
    id: string,
    key: K,
    value: ColumnLoadCase[K]
  ) => void;
  onAddLoadCase: () => void;
  onRemoveLoadCase: (id: string) => void;
}

const COL_PRESET_LABELS: Record<Language, Record<string, { label: string; desc: string }>> = {
  'zh-HK': {
    residential_rect: {
      label: '標準住宅矩形柱 (C45 · 500×500)',
      desc: 'HK 短支撐柱，含 4 組重力＋雙向風載包絡',
    },
    highrise_c80: {
      label: '高層塔樓高強雙向柱 (C80 · 四角T40)',
      desc: 'C80 高強本構 (s=0.72x) 配四角加大筋',
    },
    slender_lobby: {
      label: '大堂雙層高長細柱 (L₀=6.5m)',
      desc: '展示 P–Δ 附加彎矩 Madd 與 K 迭代修正',
    },
    circular_pier: {
      label: '圓形柱連螺旋箍筋 (Ø600 Spiral)',
      desc: '含 Eq. 6.58a & 6.58c 圓柱抗剪與螺旋約束',
    },
  },
  en: {
    residential_rect: {
      label: 'Residential Rect Column (C45 · 500×500)',
      desc: 'Short braced column with 4 gravity & biaxial wind cases',
    },
    highrise_c80: {
      label: 'High-Rise C80 Biaxial (Enlarged T40)',
      desc: 'High-strength C80 (s=0.72x) with enlarged corner bars',
    },
    slender_lobby: {
      label: 'Double-Height Slender Column (L₀=6.5m)',
      desc: 'Demonstrates P-Delta Madd & iterative K factor',
    },
    circular_pier: {
      label: 'Circular Spiral Column (Ø600 · 12T25)',
      desc: 'Circular shear Eq. 6.58a/c & helical spiral confinement',
    },
  },
};

export function ColumnParamSidebar({
  lang,
  inputs,
  result,
  activePreset,
  onChange,
  onApplyPreset,
  onSelectLoadCase,
  onUpdateLoadCase,
  onAddLoadCase,
  onRemoveLoadCase,
}: ColumnParamSidebarProps) {
  const isEn = lang === 'en';
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  const activeLc =
    inputs.loadCases.find((c) => c.id === inputs.activeLoadCaseId) ?? inputs.loadCases[0];
  const govId = result.governingCaseResult.caseId;
  const supportError = useColumnStore((state) => state.supportError);
  const endConditions: ColumnEndCondition[] = [1, 2, 3, 4];
  const isAvailable = (top: ColumnEndCondition, bottom: ColumnEndCondition) => {
    try {
      lookupEffectiveLengthBeta(inputs.bracing, top, bottom);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
      {supportError && (
        <div role="alert" className="rounded border border-red-500 bg-red-950/50 p-2 text-xs text-red-200">
          <strong>{isEn ? 'Column state rejected — results blocked.' : '柱狀態不獲接受 — 計算結果已封鎖。'}</strong>
          <p>{supportError}</p>
          <p>{isEn ? 'Previous valid inputs are retained, not silently reinterpreted. Select a valid setting or preset to resume.' : '保留上次有效輸入，並無暗中更改支承。請選擇有效設定或預設以繼續。'}</p>
        </div>
      )}
      {/* Presets */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          {isEn ? 'HK Column Presets' : '香港柱工程預設 (Presets)'}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {Object.keys(HK_COLUMN_PRESETS).map((key) => {
            const p = COL_PRESET_LABELS[lang][key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onApplyPreset(key)}
                className={`text-left rounded-lg border px-2.5 py-1.5 transition-colors ${
                  activePreset === key
                    ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold">{p.label}</div>
                <div className="text-[10px] text-slate-400 leading-snug">{p.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section Shape & Geometry */}
      <section className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          <Sliders className="h-3.5 w-3.5 text-sky-400" />
          {isEn ? 'Section Shape & Slenderness' : '截面形狀與長細支承'}
        </div>

        {/* Shape Switch */}
        <div className="grid grid-cols-2 gap-1">
          {([
            ['rectangular', isEn ? 'Rectangular 矩形柱' : '矩形／正方形柱'],
            ['circular', isEn ? 'Circular 圓形柱' : '圓形柱 (Circular)'],
          ] as [ColumnShape, string][]).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange('shape', val)}
              className={`rounded-md py-1.5 text-[11px] font-semibold border transition-colors ${
                inputs.shape === val
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {inputs.shape === 'rectangular' ? (
          <>
            <NumericParamField
              label={isEn ? 'Width b (X-dir)' : '柱寬 b (X 向)'}
              value={inputs.widthMm}
              min={200}
              max={1500}
              step={25}
              unit="mm"
              onChange={(v) => onChange('widthMm', v)}
            />
            <NumericParamField
              label={isEn ? 'Depth h (Y-dir)' : '柱深 h (Y 向)'}
              value={inputs.depthMm}
              min={200}
              max={1500}
              step={25}
              unit="mm"
              onChange={(v) => onChange('depthMm', v)}
            />
          </>
        ) : (
          <NumericParamField
            label={isEn ? 'Diameter D' : '圓柱直徑 D'}
            value={inputs.diameterMm}
            min={250}
            max={1600}
            step={25}
            unit="mm"
            onChange={(v) => onChange('diameterMm', v)}
          />
        )}

        <NumericParamField
          label={isEn ? 'Clear Height L₀' : '柱淨高 L₀'}
          value={inputs.clearHeightM}
          min={1.8}
          max={14.0}
          step={0.05}
          unit="m"
          onChange={(v) => onChange('clearHeightM', v)}
        />
        <NumericParamField
          label={isEn ? 'Nominal Cover' : '名義保護層 Cover'}
          value={inputs.coverMm}
          min={25}
          max={75}
          step={5}
          unit="mm"
          onChange={(v) => onChange('coverMm', v)}
        />

        {/* Bracing & End Conditions */}
        <div className="grid grid-cols-2 gap-1 pt-1">
          {([
            ['braced', isEn ? 'Braced (Table 6.11)' : '有側向支撐 Braced'],
            ['unbraced', isEn ? 'Unbraced (Table 6.12)' : '無側向支撐 Unbraced'],
          ] as [ColumnBracing, string][]).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange('bracing', val)}
              disabled={val === 'braced' && (inputs.endCondTopX === 4 || inputs.endCondTopY === 4)}
              title={isEn ? 'Condition 4 requires unbraced classification. Change the actual end restraint before selecting Braced.' : '條件 4 僅適用於無側向支撐柱。改為有支撐前必須更改實際端部支承。'}
              className={`rounded-md py-1 text-[10.5px] font-semibold border transition-colors ${
                inputs.bracing === val
                  ? 'bg-violet-600 border-violet-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="space-y-2 text-xs">
          {([
            {
              plane: 'X',
              heading: 'X 平面 頂 / 底支承 · X-Plane Top / Bot Cond.',
              topVal: inputs.endCondTopX,
              botVal: inputs.endCondBotX,
              topKey: 'endCondTopX' as const,
              botKey: 'endCondBotX' as const,
              topAria: 'X-plane top end condition / X 平面柱頂支承條件',
              botAria: 'X-plane bottom end condition / X 平面柱底支承條件',
            },
            {
              plane: 'Y',
              heading: 'Y 平面 頂 / 底支承 · Y-Plane Top / Bot Cond.',
              topVal: inputs.endCondTopY,
              botVal: inputs.endCondBotY,
              topKey: 'endCondTopY' as const,
              botKey: 'endCondBotY' as const,
              topAria: 'Y-plane top end condition / Y 平面柱頂支承條件',
              botAria: 'Y-plane bottom end condition / Y 平面柱底支承條件',
            },
          ]).map((row) => {
            const condLabel = (c: ColumnEndCondition) =>
              c === 1
                ? '1 · 剛接 / Fixed'
                : c === 2
                ? '2 · 半剛接 / Semi-rigid'
                : c === 3
                ? '3 · 鉸支 / Pinned'
                : '4 · 自由端 / Free end';
            return (
              <div key={row.plane} className="space-y-1">
                <div className="text-[10px] font-medium text-slate-400">{row.heading}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5 min-w-0">
                    <span className="block text-[9.5px] text-slate-500">柱頂 Top</span>
                    <select
                      aria-label={row.topAria}
                      value={row.topVal}
                      onChange={(e) => onChange(row.topKey, Number(e.target.value) as ColumnEndCondition)}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-1.5 py-1 text-[10.5px] font-mono text-slate-200"
                    >
                      {endConditions.map((c) => (
                        <option key={c} value={c} disabled={!isAvailable(c, row.botVal)}>
                          {condLabel(c)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-0.5 min-w-0">
                    <span className="block text-[9.5px] text-slate-500">柱底 Bot</span>
                    <select
                      aria-label={row.botAria}
                      value={row.botVal}
                      onChange={(e) => onChange(row.botKey, Number(e.target.value) as ColumnBottomEndCondition)}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-1.5 py-1 text-[10.5px] font-mono text-slate-200"
                    >
                      {([1, 2, 3] as ColumnBottomEndCondition[]).map((c) => (
                        <option key={c} value={c} disabled={!isAvailable(row.topVal, c)}>
                          {condLabel(c)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        {/* CoP Concrete 2013 Cl. 6.2.1.1(e)(ii) End Condition 1-4 Reference Guide */}
        <div
          data-testid="column-end-cond-guide"
          className="rounded-lg border border-slate-800 bg-slate-950/75 p-2 text-[10px] leading-relaxed text-slate-300 space-y-1"
        >
          <div className="font-semibold text-sky-300">
            端部支承條件說明 · End Conditions 1–4 (CoP Cl. 6.2.1.1(e)(ii), Tables 6.11–6.12)
          </div>
          <ul className="space-y-0.5 text-slate-300">
            <li>
              <span className="font-mono font-bold text-emerald-300">1</span>{' '}
              <strong className="text-slate-100">剛接／固端 Fixed</strong>：與該平面深度 ≥ 柱尺寸之梁整體澆築，或抗彎基礎（Fully fixed rotational restraint）。
            </li>
            <li>
              <span className="font-mono font-bold text-sky-300">2</span>{' '}
              <strong className="text-slate-100">半剛接 Semi-rigid</strong>：與該平面深度 &lt; 柱尺寸之梁或樓板整體澆築（Partial fixity，介乎 Fixed 與 Pinned 之間）。
            </li>
            <li>
              <span className="font-mono font-bold text-amber-300">3</span>{' '}
              <strong className="text-slate-100">鉸支 Pinned</strong>：連接非專為抗轉動設計之構件，僅具名義轉動約束（Nominal rotational restraint）。
            </li>
            <li>
              <span className="font-mono font-bold text-rose-300">4</span>{' '}
              <strong className="text-slate-100">自由端 Free End</strong>：無側移亦無轉動約束（懸臂柱頂；Table 6.12 僅允許 Unbraced + 柱底 Condition 1，β = 2.2）。
            </li>
          </ul>
          <div className="border-t border-slate-800/80 pt-1 text-[9.5px] text-slate-400">
            <strong className="text-slate-300">滾支 / 側移對照 (Roller / Sway)：</strong>
            Braced (Table 6.11) 鎖定水平側移；Unbraced (Table 6.12) 容許柱頂水平側移——其中頂部 Condition 1/2/3 對應可側移導向支承 (Guided / Sway Roller + 轉動約束)，而 Condition 4 為完全自由端 (Free)，非單純滾支。L₀ ≤ min(100b²/h, 60b) (Cl. 6.2.1.1(g), Eq. 6.47)。
          </div>
        </div>
        <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={inputs.iterateKFactor}
            onChange={(e) => onChange('iterateKFactor', e.target.checked)}
            className="accent-sky-500"
          />
          {isEn
            ? 'Reduce Madd by K = (Nuz-N)/(Nuz-Nbal) (Eq. 6.49)'
            : '啟用 Eq. 6.49 軸力折減係數 K（否則保守取 1.0）'}
        </label>
      </section>

      {/* Materials & Reinforcement */}
      <section className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {isEn ? 'Materials & HKCP-2020 Rebar' : '材料與 HKCP-2020 配筋配置'}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-[11px] text-slate-400">
              {isEn ? 'Concrete fcu (C30–C100)' : '混凝土等級 fcu'}
            </span>
            <select
              value={inputs.fcu}
              onChange={(e) => onChange('fcu', Number(e.target.value) as ConcreteGrade)}
              className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-slate-200"
            >
              {CONCRETE_GRADES.map((g) => (
                <option key={g} value={g}>C{g}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-400">
              {isEn ? 'Main Steel fy' : '主筋級別 fy'}
            </span>
            <select
              value={inputs.mainSteelGrade}
              onChange={(e) => onChange('mainSteelGrade', e.target.value as SteelGrade)}
              className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-slate-200"
            >
              {STEEL_GRADES.filter((g) => g.id !== '250').map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
          </label>
        </div>

        {inputs.shape === 'rectangular' ? (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2">
            <div className="grid grid-cols-2 gap-2">
              <NumericParamField
                label={isEn ? 'Bars nx (along b)' : 'X 邊排支數 nx'}
                value={inputs.nx}
                min={2}
                max={8}
                step={1}
                integerOnly
                onChange={(v) => onChange('nx', v)}
              />
              <NumericParamField
                label={isEn ? 'Bars ny (along h)' : 'Y 邊排支數 ny'}
                value={inputs.ny}
                min={2}
                max={8}
                step={1}
                integerOnly
                onChange={(v) => onChange('ny', v)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[10.5px] text-slate-400">
                  {isEn ? 'Main / Side Bar φ' : '主筋／邊筋直徑 φ'}
                </span>
                <select
                  value={inputs.mainBarDia}
                  onChange={(e) => onChange('mainBarDia', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-xs font-mono text-slate-200"
                >
                  {COLUMN_MAIN_BAR_SIZES.map((d) => (
                    <option key={d} value={d}>
                      {mainPrefix}{d} ({barAreaMm2(d).toFixed(0)}mm²)
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[10.5px] text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.useEnlargedCorners}
                    onChange={(e) => onChange('useEnlargedCorners', e.target.checked)}
                    className="accent-amber-500"
                  />
                  {isEn ? 'Enlarged Corners' : '四角加大筋'}
                </label>
                <select
                  disabled={!inputs.useEnlargedCorners}
                  value={inputs.cornerBarDia}
                  onChange={(e) => onChange('cornerBarDia', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-xs font-mono text-amber-200 disabled:opacity-40"
                >
                  {COLUMN_MAIN_BAR_SIZES.map((d) => (
                    <option key={d} value={d}>
                      4{mainPrefix}{d} ({barAreaMm2(d).toFixed(0)}mm²)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2">
            <NumericParamField
              label={isEn ? 'Circular Bar Count (≥6)' : '圓周主筋支數 (≥6)'}
              value={inputs.circBarCount}
              min={6}
              max={24}
              step={1}
              integerOnly
              onChange={(v) => onChange('circBarCount', v)}
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[10.5px] text-slate-400">
                  {isEn ? 'Main Bar φ (CS2)' : '主筋直徑 φ'}
                </span>
                <select
                  value={inputs.circBarDia}
                  onChange={(e) => onChange('circBarDia', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-xs font-mono text-slate-200"
                >
                  {COLUMN_MAIN_BAR_SIZES.map((d) => (
                    <option key={d} value={d}>
                      {mainPrefix}{d} ({barAreaMm2(d).toFixed(0)}mm²)
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[10.5px] text-slate-400">
                  {isEn ? 'Transverse Type' : '箍筋形式'}
                </span>
                <select
                  value={inputs.circLinkType}
                  onChange={(e) => onChange('circLinkType', e.target.value as CircularLinkType)}
                  className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-xs font-mono text-emerald-300"
                >
                  <option value="spiral">
                    {isEn ? 'Spiral (Eq. 6.58c)' : '螺旋箍 Spiral (6.58c)'}
                  </option>
                  <option value="circular-links">
                    {isEn ? 'Circular Links (6.58b)' : '圓形箍 Links (6.58b)'}
                  </option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Provided Asc,prov & rho Summary Card */}
        {!supportError && <div
          className={`rounded-lg border p-2 text-[11px] font-mono space-y-1 ${
            result.detailing.rhoOk && result.detailing.barSizeRatioOk
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : 'border-red-500/50 bg-red-950/25'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-100">{result.barSummaryLabel}</span>
            <span className="inline-flex items-center gap-1">
              {result.detailing.rhoOk ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-red-400" />
              )}
              <span className={result.detailing.rhoOk ? 'text-emerald-300' : 'text-red-300'}>
                ρ = {result.rhoPct.toFixed(2)}%
              </span>
            </span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Asc,prov = {result.Asc_mm2.toFixed(0)} mm²</span>
            <span>
              Limit [{result.detailing.rhoMinPct}%, {result.detailing.rhoMaxPct}%]
            </span>
          </div>
        </div>}

        {/* Transverse Links & Ductility */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-[10.5px] text-slate-400">
              {isEn ? 'Link Steel fyv' : '箍筋級別 fyv'}
            </span>
            <select
              value={inputs.linkSteelGrade}
              onChange={(e) => onChange('linkSteelGrade', e.target.value as SteelGrade)}
              className="w-full rounded bg-slate-950 border border-slate-800 px-1.5 py-1 text-[11px] font-mono text-slate-200"
            >
              {STEEL_GRADES.map((g) => (
                <option key={g.id} value={g.id}>{g.id} ({g.prefix})</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[10.5px] text-slate-400">
              {isEn ? 'Link Dia φv' : '箍筋直徑 φv'}
            </span>
            <select
              value={inputs.linkDia}
              onChange={(e) => onChange('linkDia', Number(e.target.value) as HkBarDia)}
              className="w-full rounded bg-slate-950 border border-slate-800 px-1.5 py-1 text-[11px] font-mono text-slate-200"
            >
              {COLUMN_LINK_SIZES.map((d) => (
                <option key={d} value={d}>
                  {linkPrefix}{d}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <NumericParamField
            label={isEn ? 'Crit Zone sv' : '臨界區間距'}
            value={inputs.linkSpacingCritMm}
            min={50}
            max={250}
            step={25}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('linkSpacingCritMm', v)}
          />
          <NumericParamField
            label={isEn ? 'General sv' : '一般區間距'}
            value={inputs.linkSpacingGenMm}
            min={75}
            max={400}
            step={25}
            unit="mm"
            integerOnly
            onChange={(v) => onChange('linkSpacingGenMm', v)}
          />
        </div>

        <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={inputs.ductilityMode}
            onChange={(e) => onChange('ductilityMode', e.target.checked)}
            className="accent-emerald-500"
          />
          {isEn
            ? 'HKCP-2020 Cl. 9.9.2 Ductility Mode (ρ≤4%, N/Agfcu≤0.6)'
            : '啟用 Cl. 9.9.2 延性構造（ρ≤4%、軸壓比≤0.60）'}
        </label>
      </section>

      {/* Multi-Load-Case Envelope Manager */}
      <section className="space-y-2.5 border-t border-slate-800 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {isEn ? 'Multi-Load-Case Envelope' : '多荷載工況包絡 (Envelope)'}
          </span>
          <button
            type="button"
            onClick={onAddLoadCase}
            className="inline-flex items-center gap-1 rounded bg-sky-600/25 border border-sky-500/40 px-2 py-0.5 text-[10.5px] font-semibold text-sky-300 hover:bg-sky-600/40"
          >
            <Plus className="h-3 w-3" /> {isEn ? 'Add' : '新增工況'}
          </button>
        </div>

        {/* Load Case List */}
        <div className="space-y-1">
          {inputs.loadCases.map((lc) => {
            const cr = result.caseResults.find((r) => r.caseId === lc.id);
            const isAct = lc.id === activeLc.id;
            const isGov = lc.id === govId;
            return (
              <div
                key={lc.id}
                onClick={() => onSelectLoadCase(lc.id)}
                className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 cursor-pointer transition-colors ${
                  isAct
                    ? 'border-rose-500/70 bg-rose-950/25'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                } ${!lc.enabled ? 'opacity-45' : ''}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={lc.enabled}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateLoadCase(lc.id, 'enabled', e.target.checked)}
                    className="accent-sky-500 shrink-0"
                  />
                  <span className="text-[11px] font-medium text-slate-200 truncate">
                    {lc.name}
                  </span>
                  {isGov && lc.enabled && (
                    <Star className="h-3 w-3 text-amber-400 fill-amber-400 shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {cr && !supportError && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        cr.status === 'FAIL'
                          ? 'bg-red-500/20 text-red-300'
                          : cr.status === 'WARN'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {(cr.dcrExact * 100).toFixed(0)}%
                    </span>
                  )}
                  {inputs.loadCases.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveLoadCase(lc.id);
                      }}
                      className="text-slate-500 hover:text-red-400"
                      aria-label="Delete load case"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Load Case Editor */}
        {activeLc && (
          <div className="rounded-lg border border-rose-500/30 bg-slate-950/75 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase text-rose-300">
                {isEn ? 'Edit Selected Case' : '編輯目前工況'}
              </span>
              <input
                type="text"
                aria-label="Case label / 工況標籤"
                value={activeLc.name}
                onChange={(e) => onUpdateLoadCase(activeLc.id, 'name', e.target.value)}
                className="w-[155px] rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-200 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <label className="block text-[11px] space-y-1">
              <span>工況 ID / Case ID（離開欄位時確認 / apply on blur）</span>
              <input key={activeLc.id} type="text" aria-label="Case ID / 工況 ID" defaultValue={activeLc.id}
                onBlur={e => {
                  const nextId = e.target.value.trim();
                  if (!nextId || inputs.loadCases.some(c => c.id === nextId && c.id !== activeLc.id)) {
                    e.target.value = activeLc.id;
                    return;
                  }
                  if (nextId !== activeLc.id) {
                    onUpdateLoadCase(activeLc.id, 'id', nextId);
                    onSelectLoadCase(nextId);
                  }
                }}
                className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-slate-200" />
            </label>

            <NumericParamField
              label={isEn ? 'Axial Load N (+Comp)' : '設計軸力 N (+受壓)'}
              value={activeLc.N_kN}
              min={-3000}
              max={25000}
              step={50}
              unit="kN"
              onChange={(v) => onUpdateLoadCase(activeLc.id, 'N_kN', v)}
            />
            <NumericParamField
              label={isEn ? 'Top Moment Mx,top' : '柱頂彎矩 Mx,top'}
              value={activeLc.MxTop_kNm}
              min={-2500}
              max={2500}
              step={10}
              unit="kNm"
              onChange={(v) => onUpdateLoadCase(activeLc.id, 'MxTop_kNm', v)}
            />
            <NumericParamField
              label={isEn ? 'Bot Moment Mx,bot' : '柱底彎矩 Mx,bot'}
              value={activeLc.MxBot_kNm}
              min={-2500}
              max={2500}
              step={10}
              unit="kNm"
              onChange={(v) => onUpdateLoadCase(activeLc.id, 'MxBot_kNm', v)}
            />
            <NumericParamField
              label={isEn ? 'Top Moment My,top' : '柱頂彎矩 My,top'}
              value={activeLc.MyTop_kNm}
              min={-2500}
              max={2500}
              step={10}
              unit="kNm"
              onChange={(v) => onUpdateLoadCase(activeLc.id, 'MyTop_kNm', v)}
            />
            <NumericParamField
              label={isEn ? 'Bot Moment My,bot' : '柱底彎矩 My,bot'}
              value={activeLc.MyBot_kNm}
              min={-2500}
              max={2500}
              step={10}
              unit="kNm"
              onChange={(v) => onUpdateLoadCase(activeLc.id, 'MyBot_kNm', v)}
            />
            <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-800/80">
              <NumericParamField
                label={isEn ? 'Design Shear Vy (h-plane)' : '設計剪力 Vy (h 平面)'}
                value={activeLc.Vy_kN}
                min={0}
                max={2000}
                step={5}
                unit="kN"
                onChange={(v) => onUpdateLoadCase(activeLc.id, 'Vy_kN', v)}
              />
              <NumericParamField
                label={isEn ? 'Design Shear Vx (b-plane)' : '設計剪力 Vx (b 平面)'}
                value={activeLc.Vx_kN}
                min={0}
                max={2000}
                step={5}
                unit="kN"
                onChange={(v) => onUpdateLoadCase(activeLc.id, 'Vx_kN', v)}
              />
            </div>
            {<ColumnSameSectionShearEditor
              key={activeLc.id}
              lang={lang}
              loadCase={activeLc}
              result={supportError ? undefined : result.caseResults.find(cr => cr.caseId === activeLc.id)?.sameSectionShear}
              onChange={value => onUpdateLoadCase(activeLc.id, 'sameSectionShear', value)}
            />}
          </div>
        )}
      </section>
    </aside>
  );
}
