import { useEffect, useState } from 'react';
import {
  Sliders,
  Layers,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  ListChecks,
} from 'lucide-react';
import type {
  BeamAnalysisResult,
  BeamEndSupport,
  BeamInputs,
  BeamLoadCase,
  BeamLoadPattern,
  BeamSectionType,
  BeamSupportType,
  ConcreteGrade,
  HkBarDia,
  Language,
  SpanCount,
  SteelGrade,
  TdlShape,
} from '../types/structural';
import {
  barAreaMm2,
  calcEffectiveFlangeWidthHK2013,
  CONCRETE_GRADES,
  gradeToPrefix,
  HK_BEAM_PRESETS,
  HKCP_BAR_SIZES,
  STEEL_GRADES,
} from '../engine/beamSolver';
import { UI_STRINGS } from '../i18n/translations';

interface ParamSidebarProps {
  lang: Language;
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  activePreset: string | null;
  onChange: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
  onUpdateSpanLength: (index: number, lengthM: number) => void;
  onSelectLoadCase: (id: 'envelope' | string) => void;
  onUpdateLoadCase: (id: string, patch: Partial<BeamLoadCase>) => void;
  onAddLoadCase: () => void;
  onRemoveLoadCase: (id: string) => void;
  onApplyPreset: (key: string) => void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Dual Slider + Direct Numeric Input (rounded to up to 2 decimal places).
 */
function NumericParamField({
  label,
  value,
  min,
  max,
  step,
  unit,
  integerOnly = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  integerOnly?: boolean;
  onChange: (v: number) => void;
}) {
  const formatVal = (v: number) => (integerOnly ? String(Math.round(v)) : v.toFixed(2));
  const [draft, setDraft] = useState<string>(formatVal(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, focused, integerOnly]);

  const commitDraft = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(formatVal(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = integerOnly ? Math.round(clamped) : round2(clamped);
    onChange(rounded);
    setDraft(formatVal(rounded));
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-300 truncate">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="text"
            inputMode="decimal"
            value={draft}
            onFocus={(e) => {
              setFocused(true);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const txt = e.target.value;
              setDraft(txt);
              if (
                /^-?\d*\.?\d{0,2}$/.test(txt) &&
                txt !== '' &&
                txt !== '-' &&
                txt !== '.' &&
                !txt.endsWith('.')
              ) {
                const parsed = Number(txt);
                if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                  onChange(integerOnly ? Math.round(parsed) : round2(parsed));
                }
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft(draft);
                e.currentTarget.blur();
              }
            }}
            aria-label={label}
            className="w-[72px] rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-sky-300 focus:border-sky-400 focus:outline-none"
          />
          {unit && <span className="text-[10px] font-mono text-slate-400 min-w-[26px]">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => {
          const next = Number(e.target.value);
          onChange(integerOnly ? Math.round(next) : round2(next));
        }}
        className="w-full accent-sky-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
      />
    </div>
  );
}

/** Loading width is independent of the effective design flange and clear slab distance. */
function SelfWeightWidthEditor({ inputs, result, onChange }: Pick<ParamSidebarProps, 'inputs' | 'result' | 'onChange'>) {
  const value = inputs.selfWeightFlangeWidthMm;
  const [editing, setEditing] = useState(value !== undefined);
  const [draft, setDraft] = useState(value === undefined ? '' : String(value));
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(value === undefined ? '' : String(value));
    setEditing(value !== undefined);
    setError('');
  }, [value]);

  const reset = () => {
    onChange('selfWeightFlangeWidthMm', undefined);
    setDraft('');
    setEditing(false);
    setError('');
  };
  const commit = () => {
    if (draft.trim() === '') {
      reset();
      return;
    }
    const parsed = Number(draft);
    const finiteArea = Number.isFinite(inputs.widthMm * (inputs.depthMm - result.flangeThicknessMm) + result.flangeThicknessMm * parsed);
    if (!Number.isFinite(parsed) || parsed < inputs.widthMm || !finiteArea) {
      setError(`未套用：須為有限數值、面積有限且 ≥ bw (${inputs.widthMm} mm)。Not applied: enter a finite width ≥ bw with finite area; previous / provisional value retained.`);
      setDraft(value === undefined ? '' : String(value));
      return;
    }
    onChange('selfWeightFlangeWidthMm', parsed);
    setDraft(String(parsed));
    setError('');
  };

  return (
    <div data-testid="beam-self-weight-width-controls" className="rounded-lg border border-slate-700 bg-slate-950/60 p-2 space-y-2">
      <div className="text-[11px] font-semibold text-amber-300">自重翼緣寬 Self-weight flange width</div>
      <div className="grid grid-cols-2 gap-1 text-[10px]">
        <button type="button" data-testid="beam-self-weight-width-legacy" aria-pressed={!editing}
          onClick={reset}
          className={`rounded border px-1.5 py-1 font-semibold ${!editing ? 'border-amber-400 bg-amber-600 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500'}`}>
          暫用 beff / Reset legacy
        </button>
        <button type="button" data-testid="beam-self-weight-width-explicit" aria-pressed={editing}
          onClick={() => { setEditing(true); setError(''); }}
          className={`rounded border px-1.5 py-1 font-semibold ${editing ? 'border-sky-400 bg-sky-600 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500'}`}>
          輸入實際寬 Explicit width
        </button>
      </div>
      {editing && (
        <label className="block space-y-1 text-[11px] text-slate-300">
          <span>實際／分配翼緣總寬（含腹板）Total actual / allocated width incl. web</span>
          <div className="flex items-center gap-2">
            <input type="text" inputMode="decimal" data-testid="beam-self-weight-flange-width"
              aria-label="自重翼緣總寬 Self-weight total flange width (mm)" aria-describedby="beam-self-weight-width-hint" aria-invalid={!!error}
              value={draft} placeholder={`beff assumed: ${result.effectiveFlangeWidthMm.toFixed(0)}`}
              onFocus={(e) => e.currentTarget.select()} onChange={(e) => { setDraft(e.target.value); setError(''); }}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              className="min-w-0 flex-1 rounded bg-slate-950 border border-slate-700 px-2 py-1 text-right font-mono text-sky-300 focus:border-sky-400 focus:outline-none" />
            <span className="font-mono text-slate-400">mm</span>
          </div>
        </label>
      )}
      {error && <p role="alert" className="text-[10px] text-red-300">{error}</p>}
      <p id="beam-self-weight-width-hint" className="text-[10px] leading-relaxed text-slate-400">
        總寬含 bw；不是板淨距 bi，也不是單側外伸。與設計 beff 獨立，輸入後按 Enter／離開欄位套用；清空則回復暫定值。
        {' '}Includes bw, not clear bi or overhang. Independent of design beff; Enter / blur applies. Clear resets to provisional.
      </p>
      {value === undefined && <p className="text-[10px] leading-relaxed text-amber-200">
        尚未提供實際寬：暫以設計有效寬 beff 計自重（舊項目假設，非實際幾何）。請核實並輸入。
        {' '}No actual width supplied: design effective beff is a provisional legacy self-weight assumption, not actual geometry. Verify and enter the allocated width.
      </p>}
      {result.selfWeightWidthSource === 'invalid-effective-width-fallback' && <p role="alert" className="text-[10px] text-amber-200">
        匯入寬度無效；以下顯示引擎回退採用寬度。請修正或重設。Imported width invalid; engine fallback width is shown below. Correct or reset.
      </p>}
      <div data-testid="beam-self-weight-summary" className="text-[10px] font-mono text-slate-200 space-y-1">
        <div>採用自重寬 Width used = {result.selfWeightFlangeWidthMm.toFixed(0)} mm</div>
        <div>A_sw = {result.selfWeightAreaMm2.toFixed(0)} mm² · sw = {result.selfWeight_kNm.toFixed(2)} kN/m</div>
        <div className="text-slate-400">{inputs.includeSelfWeight ? '已加入 Added to Gk' : '未加入 Disabled; sw = 0'} · A = bw(h − hf) + b_sw hf</div>
      </div>
      <p className="text-[10px] leading-relaxed text-amber-200">
        勿重複計入 Gk／TDL 已包含的板自重；本自重包含上述分配翼緣。覆核荷載分配。
        {' '}Do not duplicate slab self-weight already included in Gk / TDL; this self-weight includes the allocated flange above. Review load allocation.
      </p>
    </div>
  );
}

export function ParamSidebar({
  lang,
  inputs,
  result,
  activePreset,
  onChange,
  onUpdateSpanLength,
  onSelectLoadCase,
  onUpdateLoadCase,
  onAddLoadCase,
  onRemoveLoadCase,
  onApplyPreset,
}: ParamSidebarProps) {
  const t = UI_STRINGS[lang];
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  const sectionType: BeamSectionType = inputs.sectionType ?? 'rectangular';
  const spanMode = inputs.spanMode ?? 'equal';
  const leftSupport = result.leftSupport;
  const rightSupport = result.rightSupport;
  const loadCases = inputs.loadCases ?? [];
  const flange = calcEffectiveFlangeWidthHK2013({ sectionType, bwMm: inputs.widthMm,
    flangeWidthMode: inputs.flangeWidthMode ?? 'auto',
    manualFlangeWidthMm: inputs.flangeWidthMm ?? Math.max(inputs.widthMm * 3, 1000),
    slabClearDistMm: inputs.slabClearDistMm ?? 2000,
    govSpanM: Math.max(...result.spanLengthsM), leftSupport, rightSupport, spanCount: result.spanCount });
  const flangeNumber = (v: number) => Number(v.toFixed(2)).toString();

  const supportOptions: { id: BeamSupportType; label: string }[] = [
    { id: 'simply-supported', label: t.supSimply },
    { id: 'cantilever', label: t.supCantilever },
    { id: 'continuous', label: t.supContinuous },
  ];

  const sectionOptions: { id: BeamSectionType; label: string }[] = [
    { id: 'rectangular', label: '矩形 Rect' },
    { id: 't-beam', label: 'T 形梁 T-Beam' },
    { id: 'l-beam', label: 'L 形梁 L-Beam' },
  ];

  const leftEndOptions: { id: 'fixed' | 'pinned' | 'roller'; label: string }[] = [
    { id: 'fixed', label: '固定 Fixed' },
    { id: 'pinned', label: '鉸支 Pinned' },
    { id: 'roller', label: '滾軸 Roller' },
  ];

  const rightEndOptions: { id: BeamEndSupport; label: string }[] =
    inputs.supportType === 'continuous'
      ? [
          { id: 'fixed', label: '固定 Fixed' },
          { id: 'pinned', label: '鉸支 Pinned' },
          { id: 'roller', label: '滾軸 Roller' },
        ]
      : [
          { id: 'fixed', label: '固定 Fixed' },
          { id: 'pinned', label: '鉸支 Pinned' },
          { id: 'roller', label: '滾軸 Roller' },
          { id: 'free', label: '自由 Free' },
        ];

  const spanCounts: SpanCount[] = [2, 3, 4, 5];

  const tdlShapes: { id: TdlShape; label: string }[] = [
    { id: 'symmetric', label: t.tdlSymmetric },
    { id: 'ascending', label: t.tdlAscending },
    { id: 'descending', label: t.tdlDescending },
  ];

  // Determine which span the point load currently sits on (handles unequal spans!)
  let activePointSpanIdx = result.spanCount;
  let accumX = 0;
  for (let i = 0; i < result.spanLengthsM.length; i++) {
    accumX += result.spanLengthsM[i];
    if (result.pointLoadPosClampedM <= accumX + 1e-6) {
      activePointSpanIdx = i + 1;
      break;
    }
  }

  return (
    <aside className="flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4">
      {/* 1. Presets */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Layers className="h-3.5 w-3.5 text-sky-400" /> {t.secPresets}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {Object.keys(HK_BEAM_PRESETS).map((key) => {
            const pText = t.presets[key];
            return (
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
                <div className="text-xs font-semibold leading-snug">{pText?.label ?? key}</div>
                <div className="text-[10px] text-slate-400 line-clamp-2">{pText?.desc ?? ''}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Section Type (Rect / T / L), Independent Supports & Equal/Unequal Spans */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Sliders className="h-3.5 w-3.5 text-sky-400" /> {t.secSupportGeom}
        </div>

        {/* Section Type: Rectangular / T-Beam / L-Beam */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>截面形狀 Section Type</span>
            <span className="font-mono text-sky-300">
              {sectionType === 'rectangular'
                ? `${inputs.widthMm}×${inputs.depthMm}mm`
                : `beff=${result.effectiveFlangeWidthMm.toFixed(0)} × hf=${result.flangeThicknessMm}mm`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {sectionOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange('sectionType', opt.id)}
                className={`rounded-md py-1.5 text-[11px] font-semibold border transition-colors ${
                  sectionType === opt.id
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transfer Beam Mode Toggle (HK BD CoP Cl. 5.5 & Apr 2024 Cl. 6.9 STM) */}
        <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-2.5 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <div>
              <div className="text-[11px] font-bold text-amber-300">
                轉換梁模式 Transfer Beam (Cl. 5.5 &amp; Cl. 6.9 STM)
              </div>
              <div className="text-[10px] text-slate-400">
                啟用深轉換梁壓拉桿、短剪跨增強與 0.25% 腹板腰筋檢核
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(inputs.isTransferBeam)}
              onChange={(e) => {
                const enabled = e.target.checked;
                onChange('isTransferBeam', enabled);
                if (enabled) {
                  if (inputs.depthMm < 1200) onChange('depthMm', 2000);
                  if (inputs.widthMm < 600) onChange('widthMm', 800);
                  if (inputs.pointLoadGk < 500) onChange('pointLoadGk', 2500);
                  if (inputs.pointLoadQk < 200) onChange('pointLoadQk', 800);
                }
              }}
              className="accent-amber-500 h-4 w-4 shrink-0"
            />
          </label>

          {inputs.isTransferBeam && (
            <div className="space-y-2.5 pt-2 border-t border-amber-500/25">
              <NumericParamField
                label="上層轉換柱寬 Upper Col cx"
                value={inputs.transferColWidthMm ?? 900}
                min={250}
                max={2500}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('transferColWidthMm', v)}
              />
              <NumericParamField
                label="上層轉換柱深 Upper Col cy"
                value={inputs.transferColDepthMm ?? 900}
                min={250}
                max={2000}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('transferColDepthMm', v)}
              />
              <NumericParamField
                label="支座柱寬 Support ws"
                value={inputs.supportColWidthMm ?? 1000}
                min={300}
                max={2500}
                step={50}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('supportColWidthMm', v)}
              />
              <label className="block space-y-1 text-xs">
                <span className="text-[11px] text-slate-400">腹板正交腰筋直徑 Web Steel Dia (Cl. 6.9.3.5)</span>
                <select
                  value={inputs.transferWebBarDia ?? 20}
                  onChange={(e) => onChange('transferWebBarDia', Number(e.target.value) as HkBarDia)}
                  className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 font-mono text-xs"
                >
                  {HKCP_BAR_SIZES.filter((d) => d >= 10 && d <= 32).map((d) => (
                    <option key={d} value={d}>
                      T{d} (2 Faces)
                    </option>
                  ))}
                </select>
              </label>
              <NumericParamField
                label="腹板腰筋間距 Web Spacing s_web"
                value={inputs.transferWebSpacingMm ?? 200}
                min={100}
                max={300}
                step={25}
                unit="mm"
                integerOnly
                onChange={(v) => onChange('transferWebSpacingMm', v)}
              />
              <NumericParamField
                label="下層層高 Hs (Cl. 5.5(g))"
                value={inputs.transferStoreyHeightBelowM ?? 5.5}
                min={2.8}
                max={12.0}
                step={0.1}
                unit="m"
                onChange={(v) => onChange('transferStoreyHeightBelowM', v)}
              />
              {result.transferBeam && (
                <div className="rounded bg-slate-950/80 border border-slate-800 px-2 py-1.5 text-[10px] font-mono space-y-0.5 text-slate-200">
                  <div className="flex justify-between">
                    <span className="text-amber-300">
                      {result.transferBeam.isDeepBeam ? 'DEEP BEAM STM' : 'FLEXURAL TRANSFER'}
                    </span>
                    <span className={result.transferBeam.status === 'FAIL' ? 'text-red-400 font-bold' : result.transferBeam.status === 'WARN' ? 'text-amber-300 font-bold' : 'text-emerald-300 font-bold'}>
                      {result.transferBeam.status}
                    </span>
                  </div>
                  <div>
                    θ = {result.transferBeam.thetaLeftDeg.toFixed(1)}° / {result.transferBeam.thetaRightDeg.toFixed(1)}° · σs = {result.transferBeam.sigmaStrutMPa.toFixed(2)}/{result.transferBeam.fceStrutMPa.toFixed(1)} MPa
                  </div>
                  <div>
                    As,tie = {result.transferBeam.As_tie_req_mm2.toFixed(0)} mm² · ρweb = {result.transferBeam.webRhoProvidedPct.toFixed(2)}%
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Flange Geometry Controls (T-Beam / L-Beam) */}
        {sectionType !== 'rectangular' && (
          <div className="rounded-lg border border-amber-500/35 bg-amber-950/15 p-2 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-300">
                設計有效翼緣 Design beff
              </span>
              <div className="inline-flex rounded border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => onChange('flangeWidthMode', 'auto')}
                  className={`rounded px-1.5 py-0.5 font-semibold ${
                    (inputs.flangeWidthMode ?? 'auto') === 'auto'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  自動 Auto
                </button>
                <button
                  type="button"
                  onClick={() => onChange('flangeWidthMode', 'manual')}
                  className={`rounded px-1.5 py-0.5 font-semibold ${
                    inputs.flangeWidthMode === 'manual'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  自訂 Manual
                </button>
              </div>
            </div>

            <NumericParamField
              label="翼緣厚 Flange hf"
              value={inputs.flangeThicknessMm ?? 150}
              min={80}
              max={Math.max(100, inputs.depthMm - 100)}
              step={10}
              unit="mm"
              onChange={(v) => onChange('flangeThicknessMm', v)}
            />

            <NumericParamField
                label="單側可用寬 Available bi"
                value={inputs.slabClearDistMm ?? 2000}
                min={0}
                max={6000}
                step={50}
                unit="mm"
                onChange={(v) => onChange('slabClearDistMm', v)}
              />
            <p className="text-[10px] leading-relaxed text-slate-400">
              bi ≠ beff,i：bi 為腹板面至分配界線的單側幾何可用寬，beff,i 為有效部分。
              {' '}Interior bay: bi = ½ clear gap between web faces (Fig. 5.2a); L: absent side = 0; active adjacent-web side also uses ½ gap. Only a real free slab edge uses web-face-to-edge width. Not centre spacing.
              {' '}T 假設兩側相同；L 另一側為零。舊數值直接作 bi，沒有自動除二。Legacy numeric bi is unchanged, not auto-halved.
            </p>
            {inputs.flangeWidthMode === 'manual' && (
              <NumericParamField
                label="手動總有效寬 Total beff"
                value={inputs.flangeWidthMm ?? Math.max(inputs.widthMm * 3, 1000)}
                min={inputs.widthMm}
                max={4000}
                step={25}
                unit="mm"
                onChange={(v) => onChange('flangeWidthMm', v)}
              />
            )}
            <div data-testid="beam-flange-candidates" className="rounded border border-slate-700 bg-slate-950/60 p-2 text-[10px] leading-relaxed text-slate-300 space-y-1 break-words">
              <div className="font-semibold text-amber-200">{inputs.flangeWidthMode === 'manual' ? '自動比較（不是手動來源）Auto comparison only' : '單側候選值 Per-side candidates'} · mm</div>
              <div>lpi (l0) ≈ max(500, {flange.lpiFactor} × {flangeNumber(Math.max(...result.spanLengthsM) * 1000)}) = {flangeNumber(flange.lpiMm)}</div>
              <div>0.2bi + 0.1lpi = 0.2 × {flangeNumber(flange.biMm)} + 0.1 × {flangeNumber(flange.lpiMm)} = {flangeNumber(flange.candidatesMm[0])}</div>
              <div>0.2lpi = 0.2 × {flangeNumber(flange.lpiMm)} = {flangeNumber(flange.candidatesMm[1])}; bi = {flangeNumber(flange.biMm)}</div>
              <div className="text-sky-200">beff,i = min({flange.candidatesMm.map(flangeNumber).join(', ')}) = {flangeNumber(flange.beffEachSideMm)} · Governing: {['0.2bi + 0.1lpi', '0.2lpi', 'bi'].filter((_, i) => flange.candidatesMm[i] === flange.beffEachSideMm).join(' / ')}</div>
              <div>{sectionType === 't-beam' ? `beff,1 = beff,2 = ${flangeNumber(flange.beffEachSideMm)}` : `beff,1 = ${flangeNumber(flange.beffEachSideMm)}; beff,2 = 0`}</div>
              <div>b = bw + {flange.sideCount}bi = {inputs.widthMm} + {flange.sideCount} × {flangeNumber(flange.biMm)} = {flangeNumber(flange.geometryCapMm)} (implied geometry cap, not printed Eq. 5.1; not self-weight width)</div>
              <div>beff,auto = min({inputs.widthMm} + {flange.sideCount} × {flangeNumber(flange.beffEachSideMm)}, b) = {flangeNumber(flange.autoBeffMm)}</div>
              <div className="font-semibold">Used beff = {flangeNumber(result.effectiveFlangeWidthMm)} ({inputs.flangeWidthMode === 'manual' ? 'manual override; not code-verified' : 'automatic'})</div>
              {inputs.flangeWidthMode === 'manual' && result.effectiveFlangeWidthMm > flange.geometryCapMm && <div className="text-amber-300">Manual beff exceeds modeled b: verify geometry; legacy override is not capped automatically.</div>}
              <div className="text-amber-300">Note 1(a) {inputs.flangeWidthMode === 'manual' ? '(auto comparison)' : ''}: {flangeNumber(flange.beffEachSideMm)} {flange.beffEachSideMm > 0.1 * flange.lpiMm ? '>' : '≤'} {flangeNumber(0.1 * flange.lpiMm)} (0.1lpi). {flange.beffEachSideMm > 0.1 * flange.lpiMm ? 'Interface shear / transverse reinforcement required, NOT CHECKED.' : 'No additional width trigger; other detailing requirements remain.'} {inputs.flangeWidthMode === 'manual' ? 'Assess actual manual side allocation separately.' : ''}</div>
            </div>
            <p className="text-[10px] leading-relaxed text-amber-300/90">
              lpi 是零彎矩點間距；本程式用最長跨 × 舊支承係數，最少 500 mm，並非由彎矩圖擷取的精確值。
              {' '}lpi is an app approximation, not exact zero-moment spacing. Fig. 5.1 adjacent-span ratio 2/3–1.5 and cantilever &lt; ½ adjacent span are not validated; isolated-cantilever factor is not the figure expression. See calculation card for factor source / limits.
            </p>
            <p className="text-[10px] leading-relaxed text-slate-400">
              Cl. 5.2.1.2：自動／自訂 beff 用於設計及 3D；不代表實際自重分配寬。自重寬請於下方荷載欄輸入。
              {' '}Auto / manual beff controls design and 3D only, not actual allocated self-weight width. Enter that separately under Loads.
            </p>
          </div>
        )}

        {/* Structural System Mode */}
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

        {/* Independent Left & Right End Support Selectors */}
        <div className="rounded-lg border border-slate-700/80 bg-slate-950/60 p-2 space-y-2">
          <div className="text-[11px] font-semibold text-slate-300">
            兩端獨立支座 End Supports (Left / Right)
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="space-y-1">
              <span className="text-[10.5px] text-slate-400">左端 Left End</span>
              <select
                value={leftSupport}
                onChange={(e) =>
                  onChange('leftSupport', e.target.value as 'fixed' | 'pinned' | 'roller')
                }
                className="w-full rounded-md bg-slate-900 border border-slate-700 px-1.5 py-1 text-slate-100 font-mono text-[11px]"
              >
                {leftEndOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-slate-400">右端 Right End</span>
              <select
                value={rightSupport}
                onChange={(e) => onChange('rightSupport', e.target.value as BeamEndSupport)}
                className="w-full rounded-md bg-slate-900 border border-slate-700 px-1.5 py-1 text-slate-100 font-mono text-[11px]"
              >
                {rightEndOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Continuous Span Count (2-5) & Equal / Unequal Mode */}
        {inputs.supportType === 'continuous' && (
          <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 p-2 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-sky-200 font-semibold">{t.spanCountLabel}</span>
              <span className="font-mono text-sky-300">
                {t.totalLengthBadge} = {result.totalLengthM.toFixed(2)} m
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {spanCounts.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChange('spanCount', cnt)}
                  className={`rounded py-1 text-xs font-mono font-bold border transition-colors ${
                    inputs.spanCount === cnt
                      ? 'bg-sky-500 border-sky-300 text-slate-950'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {cnt}
                  {t.spanSuffix}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => onChange('spanMode', 'equal')}
                className={`rounded py-1 text-[11px] font-semibold border transition-colors ${
                  spanMode === 'equal'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                等跨 Equal Spans
              </button>
              <button
                type="button"
                onClick={() => onChange('spanMode', 'unequal')}
                className={`rounded py-1 text-[11px] font-semibold border transition-colors ${
                  spanMode === 'unequal'
                    ? 'bg-violet-600 border-violet-400 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                不等跨 Unequal Spans
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3 pt-1">
          {inputs.supportType === 'continuous' && spanMode === 'unequal' ? (
            <div className="space-y-2.5 rounded-lg border border-violet-500/30 bg-violet-950/15 p-2">
              {result.spanLengthsM.map((len, idx) => (
                <NumericParamField
                  key={`span-${idx}`}
                  label={`第 ${idx + 1} 跨 Span L${idx + 1}`}
                  value={len}
                  min={1.5}
                  max={15.0}
                  step={0.05}
                  unit="m"
                  onChange={(v) => onUpdateSpanLength(idx, v)}
                />
              ))}
            </div>
          ) : (
            <NumericParamField
              label={inputs.supportType === 'continuous' ? t.lblSpanEach : t.lblSpanSingle}
              value={inputs.spanM}
              min={inputs.supportType === 'cantilever' ? 0.5 : 1.5}
              max={inputs.supportType === 'cantilever' ? 6.0 : 15.0}
              step={0.05}
              unit="m"
              onChange={(v) => onChange('spanM', v)}
            />
          )}

          <NumericParamField
            label={t.lblWidth}
            value={inputs.widthMm}
            min={150}
            max={inputs.isTransferBeam ? 2000 : 1200}
            step={25}
            unit="mm"
            onChange={(v) => onChange('widthMm', v)}
          />
          <NumericParamField
            label={t.lblDepth}
            value={inputs.depthMm}
            min={250}
            max={inputs.isTransferBeam ? 3500 : 1800}
            step={25}
            unit="mm"
            onChange={(v) => onChange('depthMm', v)}
          />
          <NumericParamField
            label={t.lblCover}
            value={inputs.coverMm}
            min={20}
            max={75}
            step={5}
            unit="mm"
            onChange={(v) => onChange('coverMm', v)}
          />
        </div>
      </section>

      {/* 3. Materials & HKCP-2020 Full Bar Sizes / Grades */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="text-xs font-bold text-slate-200 uppercase tracking-wider">
          {t.secMaterialRebar}
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">{t.lblConcreteGrade}</span>
            <select
              value={inputs.fcu}
              onChange={(e) => onChange('fcu', Number(e.target.value) as ConcreteGrade)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono text-xs"
            >
              {CONCRETE_GRADES.map((g) => (
                <option key={g} value={g}>
                  C{g} ({g} N/mm²)
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-slate-400">{t.lblMainSteelGrade}</span>
              <select
                value={inputs.mainSteelGrade}
                onChange={(e) => onChange('mainSteelGrade', e.target.value as SteelGrade)}
                className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono text-[11px]"
              >
                {STEEL_GRADES.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.id} ({sg.fy})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-emerald-300 font-medium">{t.lblLinkSteelGrade}</span>
              <select
                value={inputs.linkSteelGrade}
                onChange={(e) => onChange('linkSteelGrade', e.target.value as SteelGrade)}
                className="w-full rounded-md bg-slate-950 border border-emerald-700/70 px-2 py-1.5 text-slate-100 font-mono text-[11px]"
              >
                {STEEL_GRADES.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.id} ({sg.fy})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1">
            <span className="text-slate-400">{t.lblMainBarDia}</span>
            <select
              value={inputs.mainBarDia}
              onChange={(e) => onChange('mainBarDia', Number(e.target.value) as HkBarDia)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono text-xs"
            >
              {HKCP_BAR_SIZES.map((d) => (
                <option key={d} value={d}>
                  {mainPrefix}
                  {d} ({d} mm · {barAreaMm2(d).toFixed(2)} mm²)
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-slate-400">{t.lblCompBarDia}</span>
              <select
                value={inputs.compBarDia}
                onChange={(e) => onChange('compBarDia', Number(e.target.value) as HkBarDia)}
                className="w-full rounded-md bg-slate-950 border border-slate-700 px-1.5 py-1.5 text-slate-100 font-mono text-[11px]"
              >
                {HKCP_BAR_SIZES.map((d) => (
                  <option key={d} value={d}>
                    {mainPrefix}
                    {d} ({barAreaMm2(d).toFixed(1)})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">{t.lblLinkDia}</span>
              <select
                value={inputs.linkDia}
                onChange={(e) => onChange('linkDia', Number(e.target.value) as HkBarDia)}
                className="w-full rounded-md bg-slate-950 border border-slate-700 px-1.5 py-1.5 text-slate-100 font-mono text-[11px]"
              >
                {HKCP_BAR_SIZES.map((d) => (
                  <option key={d} value={d}>
                    {linkPrefix}
                    {d} ({barAreaMm2(d).toFixed(1)})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* 4. Provided Steel Area (As,prov) Control & Live Check */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            {t.secAsProv}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              result.flexure.asProvOk && result.flexure.asPrimeProvOk
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-red-500/20 text-red-300 border border-red-500/40'
            }`}
          >
            {result.flexure.asProvOk && result.flexure.asPrimeProvOk ? (
              <>
                <CheckCircle2 className="h-3 w-3" /> {t.lblPass}
              </>
            ) : (
              <>
                <XCircle className="h-3 w-3" /> {t.lblInsufficient}
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onChange('asProvMode', 'auto')}
            className={`rounded-md py-1 text-[11px] font-semibold border transition-colors ${
              inputs.asProvMode === 'auto'
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.modeAuto}
          </button>
          <button
            type="button"
            onClick={() => {
              onChange('mainBarCount', result.flexure.barCount);
              onChange('compBarCount', result.flexure.compBarCount);
              onChange('asProvMode', 'manual');
            }}
            className={`rounded-md py-1 text-[11px] font-semibold border transition-colors ${
              inputs.asProvMode === 'manual'
                ? 'bg-violet-600 border-violet-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.modeManual}
          </button>
        </div>

        {inputs.asProvMode === 'manual' && (
          <div className="space-y-2.5 rounded-lg border border-violet-500/30 bg-violet-950/20 p-2">
            <NumericParamField
              label={t.lblMainBarCount}
              value={inputs.mainBarCount}
              min={2}
              max={inputs.isTransferBeam ? 24 : 12}
              step={1}
              integerOnly
              unit="bars"
              onChange={(v) => onChange('mainBarCount', v)}
            />
            <NumericParamField
              label={t.lblCompBarCount}
              value={inputs.compBarCount}
              min={2}
              max={12}
              step={1}
              integerOnly
              unit="bars"
              onChange={(v) => onChange('compBarCount', v)}
            />
          </div>
        )}

        {/* Live As,req vs As,prov Summary Card (including Sagging & Hogging demands) */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-[11px] font-mono space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-400">
              {t.lblAsReq} / {t.lblAsMin}:
            </span>
            <span className="text-slate-200">
              {result.flexure.As_req_mm2.toFixed(1)} / {result.flexure.As_min_mm2.toFixed(1)} mm²
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sky-300 font-semibold">
              {t.lblAsProv} ({result.flexure.mainBarLabel}):
            </span>
            <span
              className={`font-bold ${
                result.flexure.asProvOk ? 'text-emerald-300' : 'text-red-400'
              }`}
            >
              {result.flexure.As_prov_mm2.toFixed(1)} mm² (
              {(result.flexure.asProvRatio * 100).toFixed(0)}%)
            </span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-slate-400">
              {t.lblAsPrime} ({result.flexure.compBarLabel}):
            </span>
            <span className="text-slate-300">
              {result.flexure.As_prime_prov_mm2.toFixed(1)} mm² (req{' '}
              {result.flexure.As_prime_req_mm2.toFixed(1)})
            </span>
          </div>
          <div className="flex justify-between text-[10px] pt-1 border-t border-slate-800 text-slate-400">
            <span>正彎 M+ As,req: {result.saggingFlexure.As_req_mm2.toFixed(0)}</span>
            <span>負彎 M- As,req: {result.hoggingFlexure.As_req_mm2.toFixed(0)}</span>
          </div>
        </div>
      </section>

      {/* 5. Loads (UDL + TDL + Point Load + Axial/Redist) */}
      <section className="space-y-3 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            {t.secLoads}
          </span>
          <label className="flex items-center gap-1 text-[10.5px] text-slate-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={inputs.includeSelfWeight}
              onChange={(e) => onChange('includeSelfWeight', e.target.checked)}
              className="accent-sky-500"
            />
            {t.chkSelfWeight}
          </label>
        </div>

        {sectionType !== 'rectangular' && <SelfWeightWidthEditor inputs={inputs} result={result} onChange={onChange} />}

        {/* UDL Group */}
        <div className="rounded-lg border border-amber-500/25 bg-amber-950/10 p-2 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-amber-300">{t.subUdl}</span>
            <span className="font-mono text-[10px] text-amber-200/80">
              sw={result.selfWeight_kNm.toFixed(2)} kN/m
            </span>
          </div>
          <NumericParamField
            label={t.lblUdlGk}
            value={inputs.gkExtra}
            min={0}
            max={120}
            step={0.5}
            unit="kN/m"
            onChange={(v) => onChange('gkExtra', v)}
          />
          <NumericParamField
            label={t.lblUdlQk}
            value={inputs.qk}
            min={0}
            max={120}
            step={0.5}
            unit="kN/m"
            onChange={(v) => onChange('qk', v)}
          />
        </div>

        {/* TDL Group */}
        <div className="rounded-lg border border-purple-500/25 bg-purple-950/10 p-2 space-y-2.5">
          <div className="text-[11px] font-semibold text-purple-300">{t.subTdl}</div>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-400 text-[11px]">{t.lblTdlShape}</span>
            <select
              value={inputs.tdlShape}
              onChange={(e) => onChange('tdlShape', e.target.value as TdlShape)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1 text-slate-100 text-xs"
            >
              {tdlShapes.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.label}
                </option>
              ))}
            </select>
          </label>
          <NumericParamField
            label={t.lblTdlGkPeak}
            value={inputs.tdlGkPeak}
            min={0}
            max={120}
            step={0.5}
            unit="kN/m"
            onChange={(v) => onChange('tdlGkPeak', v)}
          />
          <NumericParamField
            label={t.lblTdlQkPeak}
            value={inputs.tdlQkPeak}
            min={0}
            max={120}
            step={0.5}
            unit="kN/m"
            onChange={(v) => onChange('tdlQkPeak', v)}
          />
        </div>

        {/* Movable Point Load Group */}
        <div className="rounded-lg border border-rose-500/25 bg-rose-950/10 p-2 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-rose-300">{t.subPointLoad}</span>
            {inputs.supportType === 'continuous' && (
              <span className="font-mono text-[10px] text-rose-200/80">
                Span {activePointSpanIdx}/{result.spanCount}
              </span>
            )}
          </div>
          <NumericParamField
            label={inputs.isTransferBeam ? '轉換柱恆載 Col Gk' : t.lblPointGk}
            value={inputs.pointLoadGk}
            min={0}
            max={inputs.isTransferBeam ? 15000 : 500}
            step={inputs.isTransferBeam ? 50 : 1}
            unit="kN"
            onChange={(v) => onChange('pointLoadGk', v)}
          />
          <NumericParamField
            label={inputs.isTransferBeam ? '轉換柱活載 Col Qk' : t.lblPointQk}
            value={inputs.pointLoadQk}
            min={0}
            max={inputs.isTransferBeam ? 6000 : 500}
            step={inputs.isTransferBeam ? 25 : 1}
            unit="kN"
            onChange={(v) => onChange('pointLoadQk', v)}
          />
          <NumericParamField
            label={t.lblPointPos}
            value={result.pointLoadPosClampedM}
            min={0}
            max={result.totalLengthM}
            step={0.05}
            unit="m"
            onChange={(v) => onChange('pointLoadPosM', v)}
          />
        </div>

        {/* Axial & Redistribution */}
        <div className="space-y-2.5 pt-1">
          <div className="text-[11px] font-semibold text-slate-400">{t.subAxialRedist}</div>
          <NumericParamField
            label={t.lblAxial}
            value={inputs.axialNk}
            min={-500}
            max={1500}
            step={5}
            unit="kN"
            onChange={(v) => onChange('axialNk', v)}
          />
          {(inputs.supportType === 'continuous' ||
            leftSupport === 'fixed' ||
            rightSupport === 'fixed') && (
            <NumericParamField
              label={t.lblRedist}
              value={inputs.redistributionPct}
              min={0}
              max={30}
              step={1}
              unit="%"
              onChange={(v) => onChange('redistributionPct', v)}
            />
          )}
        </div>
      </section>

      {/* 6. Multi-Load-Case Envelope Editor */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
            <ListChecks className="h-3.5 w-3.5 text-emerald-400" /> 多工況包絡 Load Cases
          </span>
          <button
            type="button"
            onClick={onAddLoadCase}
            className="inline-flex items-center gap-1 rounded bg-emerald-600/20 border border-emerald-500/40 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-300 hover:bg-emerald-600/35"
          >
            <Plus className="h-3 w-3" /> 新增 Add
          </button>
        </div>

        <div className="space-y-1.5">
          {loadCases.map((lc) => {
            const summary = result.loadCaseResults.find((r) => r.id === lc.id);
            const isSelected = result.activeLoadCaseId === lc.id;
            return (
              <div
                key={lc.id}
                className={`rounded-lg border p-2 space-y-1.5 transition-colors ${
                  isSelected
                    ? 'border-sky-500 bg-sky-950/25'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lc.enabled}
                      onChange={(e) => onUpdateLoadCase(lc.id, { enabled: e.target.checked })}
                      className="accent-emerald-500 shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => onSelectLoadCase(isSelected ? 'envelope' : lc.id)}
                      className="text-left truncate hover:text-sky-300"
                      title={lc.name}
                    >
                      {lc.name}
                    </button>
                  </label>
                  {loadCases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveLoadCase(lc.id)}
                      className="text-slate-500 hover:text-red-400 p-0.5"
                      title="Delete Load Case"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Compact Inline Factors */}
                <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                  <label className="flex flex-col gap-0.5">
                    <span className="text-slate-500">γG</span>
                    <input
                      type="number"
                      step={0.1}
                      value={lc.gammaG}
                      onChange={(e) =>
                        onUpdateLoadCase(lc.id, { gammaG: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-slate-900 border border-slate-700 px-1 py-0.5 text-sky-300"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-slate-500">γQ</span>
                    <input
                      type="number"
                      step={0.1}
                      value={lc.gammaQ}
                      onChange={(e) =>
                        onUpdateLoadCase(lc.id, { gammaQ: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-slate-900 border border-slate-700 px-1 py-0.5 text-sky-300"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-slate-500">+UDL</span>
                    <input
                      type="number"
                      step={5}
                      value={lc.extraUdl_kNm}
                      onChange={(e) =>
                        onUpdateLoadCase(lc.id, { extraUdl_kNm: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-slate-900 border border-slate-700 px-1 py-0.5 text-amber-300"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-slate-500">Pattern</span>
                    <select
                      value={lc.patternMode}
                      onChange={(e) =>
                        onUpdateLoadCase(lc.id, {
                          patternMode: e.target.value as BeamLoadPattern,
                        })
                      }
                      className="w-full rounded bg-slate-900 border border-slate-700 px-0.5 py-0.5 text-slate-200"
                    >
                      <option value="all-spans">All</option>
                      <option value="odd-spans">Odd</option>
                      <option value="even-spans">Even</option>
                      <option value="adj-pair-12">1-2</option>
                    </select>
                  </label>
                </div>

                {summary && (
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-0.5">
                    <span>M+: {summary.maxSagging_kNm.toFixed(1)}</span>
                    <span>M-: {summary.maxHogging_kNm.toFixed(1)}</span>
                    <span>V: {summary.maxShear_kN.toFixed(1)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
