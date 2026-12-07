import { useEffect, useState } from 'react';
import { Sliders, Layers, CheckCircle2, XCircle } from 'lucide-react';
import type {
  BeamAnalysisResult,
  BeamInputs,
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
  onApplyPreset: (key: string) => void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Dual Slider + Direct Numeric Input (rounded to up to 2 decimal places).
 * Allows smooth typing (e.g. "6.25", "-40.50") while clamping on blur / Enter.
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
              // Live update if valid finite number inside bounds & max 2 decimals
              if (/^-?\d*\.?\d{0,2}$/.test(txt) && txt !== '' && txt !== '-' && txt !== '.' && !txt.endsWith('.')) {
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
            className="w-[74px] rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-sky-300 focus:border-sky-400 focus:outline-none"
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

export function ParamSidebar({
  lang,
  inputs,
  result,
  activePreset,
  onChange,
  onApplyPreset,
}: ParamSidebarProps) {
  const t = UI_STRINGS[lang];
  const mainPrefix = gradeToPrefix(inputs.mainSteelGrade);
  const linkPrefix = gradeToPrefix(inputs.linkSteelGrade);

  const supportOptions: { id: BeamSupportType; label: string }[] = [
    { id: 'simply-supported', label: t.supSimply },
    { id: 'cantilever', label: t.supCantilever },
    { id: 'continuous', label: t.supContinuous },
  ];

  const spanCounts: SpanCount[] = [2, 3, 4, 5];

  const tdlShapes: { id: TdlShape; label: string }[] = [
    { id: 'symmetric', label: t.tdlSymmetric },
    { id: 'ascending', label: t.tdlAscending },
    { id: 'descending', label: t.tdlDescending },
  ];

  const activePointSpanIdx = Math.min(
    result.spanCount,
    Math.floor(result.pointLoadPosClampedM / Math.max(inputs.spanM, 0.1)) + 1
  );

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
                <div className="text-xs font-semibold">{pText?.label ?? key}</div>
                <div className="text-[10px] text-slate-400 line-clamp-1">{pText?.desc ?? ''}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Support System & Geometry */}
      <section className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Sliders className="h-3.5 w-3.5 text-sky-400" /> {t.secSupportGeom}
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

        {/* Continuous Span Count Selector (2 to 5 spans) */}
        {inputs.supportType === 'continuous' && (
          <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 p-2 space-y-1.5">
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
                  {cnt}{t.spanSuffix}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3 pt-1">
          <NumericParamField
            label={inputs.supportType === 'continuous' ? t.lblSpanEach : t.lblSpanSingle}
            value={inputs.spanM}
            min={inputs.supportType === 'cantilever' ? 0.5 : 1.5}
            max={inputs.supportType === 'cantilever' ? 6.0 : 15.0}
            step={0.05}
            unit="m"
            onChange={(v) => onChange('spanM', v)}
          />
          <NumericParamField
            label={t.lblWidth}
            value={inputs.widthMm}
            min={150}
            max={1200}
            step={25}
            unit="mm"
            onChange={(v) => onChange('widthMm', v)}
          />
          <NumericParamField
            label={t.lblDepth}
            value={inputs.depthMm}
            min={250}
            max={1800}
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

          {/* All 10 HKCP-2020 / CS2:2012 nominal bar diameters */}
          <label className="space-y-1">
            <span className="text-slate-400">{t.lblMainBarDia}</span>
            <select
              value={inputs.mainBarDia}
              onChange={(e) => onChange('mainBarDia', Number(e.target.value) as HkBarDia)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 font-mono text-xs"
            >
              {HKCP_BAR_SIZES.map((d) => (
                <option key={d} value={d}>
                  {mainPrefix}{d} ({d} mm · {barAreaMm2(d).toFixed(2)} mm²)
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
                    {mainPrefix}{d} ({barAreaMm2(d).toFixed(1)})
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
                    {linkPrefix}{d} ({barAreaMm2(d).toFixed(1)})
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
              max={16}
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

        {/* Live As,req vs As,prov Summary Card */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-[11px] font-mono space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-400">{t.lblAsReq} / {t.lblAsMin}:</span>
            <span className="text-slate-200">
              {result.flexure.As_req_mm2.toFixed(2)} / {result.flexure.As_min_mm2.toFixed(2)} mm²
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sky-300 font-semibold">{t.lblAsProv} ({result.flexure.mainBarLabel}):</span>
            <span
              className={`font-bold ${
                result.flexure.asProvOk ? 'text-emerald-300' : 'text-red-400'
              }`}
            >
              {result.flexure.As_prov_mm2.toFixed(2)} mm² ({(result.flexure.asProvRatio * 100).toFixed(0)}%)
            </span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-slate-400">{t.lblAsPrime} ({result.flexure.compBarLabel}):</span>
            <span className="text-slate-300">{result.flexure.As_prime_prov_mm2.toFixed(2)} mm²</span>
          </div>
        </div>
      </section>

      {/* 5. Loads (UDL + TDL + Movable Point Load + Axial/Redist) */}
      <section className="space-y-3 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            {t.secLoads}
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.includeSelfWeight}
              onChange={(e) => onChange('includeSelfWeight', e.target.checked)}
              className="accent-sky-500"
            />
            {t.chkSelfWeight}
          </label>
        </div>

        {/* UDL Group */}
        <div className="rounded-lg border border-amber-500/25 bg-amber-950/10 p-2 space-y-2.5">
          <div className="text-[11px] font-semibold text-amber-300">{t.subUdl}</div>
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
            label={t.lblPointGk}
            value={inputs.pointLoadGk}
            min={0}
            max={500}
            step={1}
            unit="kN"
            onChange={(v) => onChange('pointLoadGk', v)}
          />
          <NumericParamField
            label={t.lblPointQk}
            value={inputs.pointLoadQk}
            min={0}
            max={500}
            step={1}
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
          {inputs.supportType === 'continuous' && (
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
    </aside>
  );
}
