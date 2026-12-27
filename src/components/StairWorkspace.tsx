import { useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, BookOpen, Layers, RotateCcw, Sliders } from 'lucide-react';
import { CONCRETE_GRADES, HKCP_BAR_SIZES } from '../engine/hkcpMaterials';
import { analyzeStair, stairStation, type StairInputs, type StairResult } from '../engine/stairSolver';
import { analyzeStairDesign, DEFAULT_STAIR_DESIGN_OPTIONS, type StairSupportCondition } from '../engine/stairDesign';
import type { HkBarDia } from '../types/structural';
import { MathBlock } from './MathBlock';
import { STAIR_FIELDS, useStairStore } from '../store/useStairStore';
import { StairVisuals } from './StairVisuals';
import './stairWorkspace.css';

type NumericKey = { [K in keyof StairInputs]: StairInputs[K] extends number ? K : never }[keyof StairInputs];
type FieldKey = keyof typeof STAIR_FIELDS;
const numericKeys = Object.keys(STAIR_FIELDS) as FieldKey[];
const format = (n: number, places = 3) => (Number.isFinite(n) ? n.toFixed(places) : '—');
const signed = (n: number) => (Number.isFinite(n) ? `${n > 0 ? '+' : ''}${format(n)}`.replace('-', '−') : '—');
const integerField = (key: string) => /^(steps|stepCount|numSteps|nSteps|numberOfSteps)$/.test(key);
const groupFor = (key: string) =>
  /finish|imposed|load|gamma|gk|qk|density|weight/i.test(key)
    ? 'loads'
    : /cover|bar|spacing|fcu|steel|fy/i.test(key)
    ? 'materials'
    : 'geometry';

function Title({ number, children }: { number: string; children: ReactNode }) {
  return (
    <h3 className="stair-section-title">
      <span>{number}</span>
      {children}
    </h3>
  );
}

/** Input checks deliberately run before the analysis/graphics receive a payload. */
export function validateStairWorkspaceInputs(input: unknown): string[] {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return ['輸入資料格式無效 / Invalid input payload.'];
  const values = input as Record<string, unknown>;
  const errors: string[] = [];
  for (const key of numericKeys) {
    const field = STAIR_FIELDS[key];
    const value = values[key];
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < field.min ||
      value > field.max ||
      (integerField(key) && !Number.isInteger(value))
    ) {
      errors.push(`${field.label}: ${field.min}–${field.max} ${field.unit}${integerField(key) ? '；整數 / integer' : ''}。`);
    }
  }
  if (!(CONCRETE_GRADES as readonly number[]).includes(values.fcu as number)) {
    errors.push('混凝土級別無效 / Select a standard concrete grade C30–C100.');
  }
  if (!(HKCP_BAR_SIZES as readonly number[]).includes(values.barDiaMm as number)) {
    errors.push('鋼筋直徑無效 / Select a standard CS2 bar diameter.');
  }
  if (typeof values.includeSelfWeight !== 'boolean') {
    errors.push('自重設定無效 / Self-weight must be ON or OFF.');
  }
  return errors;
}

function StairField({
  fieldKey,
  value,
  onChange,
  onValidity,
}: {
  fieldKey: FieldKey;
  value: number;
  onChange: (value: number) => void;
  onValidity: (key: string, invalid: boolean) => void;
}) {
  const { label, min, max, step, unit } = STAIR_FIELDS[fieldKey];
  const integer = integerField(fieldKey);
  const [draft, setDraft] = useState<string | null>(null);
  const display = (n: number) => (typeof n === 'number' && Number.isFinite(n) ? (integer ? String(n) : n.toFixed(2)) : '');
  const parse = (raw: string) => {
    if (raw.trim() === '' || !(integer ? /^\d+$/ : /^-?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/).test(raw)) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)) ? n : null;
  };
  const invalid = draft !== null && parse(draft) === null;
  return (
    <div className="stair-param space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={`stair-${fieldKey}`} className="text-slate-300 leading-tight">
          {label}
        </label>
        <div className="flex items-center gap-1 shrink-0">
          <input
            id={`stair-${fieldKey}`}
            data-testid={`stair-input-${fieldKey}`}
            type="text"
            inputMode={integer ? 'numeric' : 'decimal'}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `stair-hint-${fieldKey}` : undefined}
            value={draft ?? display(value)}
            onFocus={(event) => {
              setDraft(display(value));
              event.currentTarget.select();
            }}
            onChange={(event) => {
              const raw = event.target.value;
              setDraft(raw);
              const n = parse(raw);
              onValidity(fieldKey, n === null);
              if (n !== null) onChange(n);
            }}
            onBlur={() => {
              // A blank/unfinished edit is never interpreted as zero. Restore the latest valid store value.
              if (draft !== null) {
                const n = parse(draft);
                if (n !== null) onChange(n);
              }
              setDraft(null);
              onValidity(fieldKey, false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
            }}
            className={`w-[74px] rounded border bg-slate-950 px-1.5 py-0.5 text-right font-mono text-xs focus:outline-none ${
              invalid ? 'border-amber-400 text-amber-200' : 'border-slate-700 text-sky-300 focus:border-sky-400'
            }`}
          />
          {unit && <span className="text-[10px] font-mono text-slate-400 min-w-[26px]">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        data-testid={`stair-slider-${fieldKey}`}
        aria-label={`${label} — 滑桿 Slider`}
        min={min}
        max={max}
        step={step}
        value={typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min}
        onChange={(event) => {
          setDraft(null);
          onValidity(fieldKey, false);
          onChange(event.currentTarget.valueAsNumber);
        }}
        className="w-full h-1.5 accent-sky-500 cursor-pointer"
      />
      {invalid && (
        <p id={`stair-hint-${fieldKey}`} className="stair-field-error">
          {min}–{max} {unit} · {integer ? '整數 / Integer' : '最多兩位小數 / Up to 2 decimals'}
        </p>
      )}
    </div>
  );
}

function StationPosition({ xM, spanM, onChange }: { xM: number; spanM: number; onChange: (xM: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const parse = (raw: string) =>
    raw.trim() !== '' && /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw) && Number(raw) >= 0 && Number(raw) <= spanM ? Number(raw) : null;
  const invalid = draft !== null && parse(draft) === null;
  return (
    <div className="stair-station-number">
      <label htmlFor="stair-station-position">
        x <small>m</small>
      </label>
      <input
        id="stair-station-position"
        data-testid="stair-station-input"
        type="text"
        inputMode="decimal"
        value={draft ?? xM.toFixed(2)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'stair-station-hint' : undefined}
        onFocus={(event) => {
          setDraft(xM.toFixed(2));
          event.currentTarget.select();
        }}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          const x = parse(raw);
          if (x !== null) onChange(x);
        }}
        onBlur={() => {
          if (draft !== null) {
            const x = parse(draft);
            if (x !== null) onChange(x);
          }
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
      />
      {invalid && (
        <span id="stair-station-hint">0–{format(spanM)} m；無效編輯不改截面 / Invalid edit does not change the selected cut.</span>
      )}
    </div>
  );
}

function StairWorkings({ result }: { result: StairResult }) {
  return (
    <section
      id="stair-workings"
      className="stair-card stair-workings"
      aria-label="樓梯計算步驟 / Stair workings"
      data-testid="stair-workings"
    >
      <Title number="04">公式、數值及來源 / Traceable workings</Title>
      <p className="stair-caption">
        同一筆未取整分析結果；先公式，再當前數值，再推導及原始來源。Same analysis on screen and in print; displayed rounding does not govern checks.
      </p>
      <ol className="stair-step-list">
        {result.steps.map((step, index) => (
          <li className="stair-step" key={step.id} data-testid={`stair-step-${step.id}`} data-status={step.status}>
            <h4>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {step.title}
              <b className="stair-step-status" data-testid={`stair-step-status-${step.id}`}>
                {({ INFO: '資料 / INFO', WARN: '注意 / WARN', PASS: '本項滿足 / LOCAL PASS', FAIL: '本項不足 / FAIL' })[step.status]}
              </b>
            </h4>
            <div className="stair-formula" data-testid={`stair-formula-${step.id}`}>
              {step.formula}
            </div>
            <div className="stair-current-value" data-testid={`stair-value-${step.id}`}>
              <span>當前數值 / Current values</span>
              <strong>{step.value}</strong>
            </div>
            <div className="stair-derivation">
              <span>推導及代入 / Derivation</span>
              <p>{step.derivation}</p>
            </div>
            <p className="stair-source" data-testid={`stair-source-${step.id}`}>
              <b>來源 / Source: </b>
              {step.url ? (
                <a href={step.url} target="_blank" rel="noreferrer">
                  {step.source}
                </a>
              ) : (
                step.source
              )}
              {step.url && <span className="stair-print-url">{step.url}</span>}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PrintInputs({
  inputs,
  result,
  designOptions,
  extResult,
}: {
  inputs: StairInputs;
  result: StairResult;
  designOptions: typeof DEFAULT_STAIR_DESIGN_OPTIONS;
  extResult: ReturnType<typeof analyzeStairDesign> | null;
}) {
  return (
    <section className="stair-print-only stair-card" data-testid="stair-print-inputs" aria-label="列印輸入快照 / Printed input snapshot">
      <h3>輸入與幾何 / Inputs &amp; geometry</h3>
      <dl className="stair-input-snapshot">
        {numericKeys.map((key) => (
          <div key={key}>
            <dt>{STAIR_FIELDS[key].label}</dt>
            <dd>
              {integerField(key) ? String(inputs[key]) : format(inputs[key] as number, 2)} {STAIR_FIELDS[key].unit}
            </dd>
          </div>
        ))}
        <div>
          <dt>自重 / Self-weight</dt>
          <dd>{inputs.includeSelfWeight ? 'ON' : 'OFF'}</dd>
        </div>
        <div>
          <dt>支承型式 / Support (Cl. 6.6.1)</dt>
          <dd>{designOptions.supportCondition === 'monolithic' ? 'Monolithic Eq. 6.70' : 'Simply supported Cl. 6.6.1.3'}</dd>
        </div>
        <div>
          <dt>上下平台 / Landings l_b1, l_b2</dt>
          <dd>
            {format(designOptions.lowerLandingM, 2)} / {format(designOptions.upperLandingM, 2)} m
          </dd>
        </div>
        <div>
          <dt>橫向分布筋 / Transverse steel</dt>
          <dd>
            T{designOptions.transverseDiaMm}@{designOptions.transverseSpacingMm}
          </dd>
        </div>
      </dl>
      <p>
        水平有效跨度 / Horizontal effective span = {format(result.spanM)} m
        {extResult?.valid && extResult.hasLandings ? ` (incl. landings l_eff = ${format(extResult.effectiveSpanM)} m)` : ''} · 水平梯段長 / Run ={' '}
        {format(result.runM)} m · 高差 / Rise = {format(result.riseM)} m · 支承偏移 / Support offset = {format(result.offsetM)} m
      </p>
    </section>
  );
}

export function StairWorkspace({ version, sha }: { version: string; sha: string }) {
  const store = useStairStore();
  const inputs = store.inputs;
  const designOptions = store.designOptions ?? DEFAULT_STAIR_DESIGN_OPTIONS;
  const [invalidDrafts, setInvalidDrafts] = useState<Record<string, boolean>>({});
  const payloadErrors = useMemo(() => validateStairWorkspaceInputs(inputs), [inputs]);
  const stationRatioValid =
    typeof store.stationRatio === 'number' && Number.isFinite(store.stationRatio) && store.stationRatio >= 0 && store.stationRatio <= 1;
  const draftInvalid = Object.values(invalidDrafts).some(Boolean);
  const blockedBeforeSolver = Boolean(store.error) || payloadErrors.length > 0 || !stationRatioValid || draftInvalid;
  const analysis = useMemo(() => {
    if (blockedBeforeSolver) return { result: null, error: null };
    try {
      return { result: analyzeStair(inputs), error: null };
    } catch {
      return { result: null, error: '分析無法完成，請重設或修正輸入 / Analysis could not complete; reset or correct inputs.' };
    }
  }, [inputs, blockedBeforeSolver]);
  const result = analysis.result;
  const extResult = useMemo(() => {
    if (blockedBeforeSolver || !result?.valid) return null;
    return analyzeStairDesign(inputs, designOptions);
  }, [inputs, designOptions, blockedBeforeSolver, result?.valid]);
  const station = useMemo(() => {
    if (!result?.valid || blockedBeforeSolver) return null;
    try {
      return stairStation(result, store.stationRatio * result.spanM);
    } catch {
      return null;
    }
  }, [inputs, result, store.stationRatio, blockedBeforeSolver]);
  const resultReady = Boolean(
    result?.valid && station && [station.xM, station.mKNm, station.vKN, station.nKN, station.verticalKN].every(Number.isFinite)
  );
  const errors = [
    store.error,
    ...payloadErrors,
    !stationRatioValid ? '截面位置無效 / Invalid station ratio.' : null,
    draftInvalid ? '請完成有效輸入；暫不顯示舊有結果 / Complete the input edit; previous results are hidden.' : null,
    analysis.error,
    ...(result && !result.valid ? result.errors : []),
    result?.valid && !resultReady ? '截面內力不可用 / Section actions unavailable.' : null,
  ].filter((error): error is string => Boolean(error));
  const reset = () => {
    setInvalidDrafts({});
    store.reset();
  };
  const markValidity = (key: string, invalid: boolean) =>
    setInvalidDrafts((previous) => (previous[key] === invalid ? previous : { ...previous, [key]: invalid }));
  const changeNumber = (key: FieldKey, value: number) => store.update(key as NumericKey, value as StairInputs[NumericKey]);
  const onStation = (x: number) => {
    if (resultReady && result && Number.isFinite(x)) store.setStationRatio(Math.min(1, Math.max(0, x / result.spanM)));
  };
  const canShowInputs = !store.error && inputs && typeof inputs === 'object';
  const inputGroup = (group: string) =>
    numericKeys
      .filter((key) => key !== 'fcu' && key !== 'barDiaMm' && groupFor(key) === group)
      .map((key) => (
        <StairField
          key={key}
          fieldKey={key}
          value={inputs[key] as number}
          onChange={(value) => changeNumber(key, value)}
          onValidity={markValidity}
        />
      ));

  const badgeStatus = !resultReady
    ? { label: 'BLOCKED', cls: 'bg-red-500/20 text-red-300 border-red-500/40' }
    : result?.flexureStatus === 'FAIL' || extResult?.overallStatus === 'FAIL'
    ? { label: 'LOCAL FAIL', cls: 'bg-red-500/20 text-red-300 border-red-500/40' }
    : result?.flexureStatus === 'NOT_ASSESSED'
    ? { label: 'NOT ASSESSED', cls: 'bg-slate-700/60 text-slate-200 border-slate-600' }
    : result?.flexureStatus === 'CONDITIONAL_PASS'
    ? { label: 'LOCAL PASS', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' }
    : { label: 'NOT ASSESSED', cls: 'bg-slate-700/60 text-slate-200 border-slate-600' };

  return (
    <main
      className="stair-workspace flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
      data-testid="stair-workspace"
      aria-label="樓梯工作區 / Stair workspace"
      data-analysis-valid={resultReady}
    >
      {/* Left Pane: Stair Parametric Sidebar (identical shell to Beam/Column/Slab) */}
      {canShowInputs && (
        <div className="lg:h-full lg:min-h-0 lg:overflow-hidden stair-no-print">
          <aside
            id="stair-inputs"
            className="stair-inputs flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4"
            data-testid="stair-inputs"
            aria-label="樓梯輸入 / Stair inputs"
          >
            {/* Header & Reset */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Layers className="h-3.5 w-3.5 text-sky-400" />
                  樓梯梯段 · RC Stair S–01
                </div>
                <button
                  type="button"
                  data-testid="stair-reset"
                  onClick={reset}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10.5px] font-medium text-slate-300 hover:border-sky-500 hover:text-sky-200"
                >
                  <RotateCcw className="h-3 w-3" /> 重設算例 / Reset
                </button>
              </div>
              <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-2 text-[11px] text-slate-200 space-y-0.5">
                <div className="font-semibold text-sky-200">直線等級踏步梯段 · Straight Stair Flight</div>
                <div className="text-[10px] text-slate-400 leading-snug">
                  兩端簡支 · 單向梯板 · 單一 ULS 工況 (LC-1) · Simply supported one-way waist slab
                </div>
              </div>
            </section>

            {/* Geometry */}
            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                梯段幾何 · Flight Geometry
              </div>
              {inputGroup('geometry')}
              <p className="text-[10px] leading-relaxed text-slate-400">
                每個模組含一個踏高及踏面；不自動扣減一級。Each module contains one rise and one going; no implicit n−1 convention.
              </p>
            </section>

            {/* Materials & Rebar */}
            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                材料與配筋 · Materials &amp; Rebar
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label htmlFor="stair-fcu" className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">混凝土 / Concrete (MPa)</span>
                  <select
                    id="stair-fcu"
                    data-testid="stair-input-fcu"
                    value={inputs.fcu}
                    onChange={(event) => store.update('fcu', Number(event.target.value) as StairInputs['fcu'])}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                  >
                    {CONCRETE_GRADES.map((grade) => (
                      <option key={grade} value={grade}>
                        C{grade}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="stair-barDiaMm" className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">主筋 / Main bar (mm)</span>
                  <select
                    id="stair-barDiaMm"
                    data-testid="stair-input-barDiaMm"
                    value={inputs.barDiaMm}
                    onChange={(event) => store.update('barDiaMm', Number(event.target.value) as StairInputs['barDiaMm'])}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                  >
                    {HKCP_BAR_SIZES.map((dia) => (
                      <option key={dia} value={dia}>
                        T{dia}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {inputGroup('materials')}
            </section>

            {/* Loads */}
            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                荷載與自重 · Loads &amp; Self-Weight
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="stair-self-weight"
                  checked={inputs.includeSelfWeight === true}
                  onChange={(event) => store.update('includeSelfWeight', event.target.checked)}
                  className="accent-sky-500 h-4 w-4"
                />
                計入梯板及踏步自重 / Include waist &amp; step self-weight
              </label>
              {inputGroup('loads')}
              <p className="text-[10px] leading-relaxed text-slate-400">
                面荷載按水平投影面積。Q = 4 是算例輸入，不自動代表 DIL 用途分類；須按實際用途確認活荷載。Area loads use horizontal projection. Q = 4 is an input, not an automatically selected DIL occupancy class.
              </p>
            </section>

            {/* Phase 2: Optional Landings, Support Condition & Transverse Steel */}
            {typeof store.updateDesignOption === 'function' && (
              <section className="space-y-2.5 border-t border-slate-800 pt-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sliders className="h-3.5 w-3.5" />
                  上下平台與完整檢核 · Landings &amp; SLS/Shear
                </div>
                <label className="block space-y-0.5 text-xs">
                  <span className="text-[10px] text-slate-400">支承型式 Support Condition (Cl. 6.6.1)</span>
                  <select
                    value={designOptions.supportCondition}
                    onChange={(e) => store.updateDesignOption('supportCondition', e.target.value as StairSupportCondition)}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-sky-200"
                  >
                    <option value="simply_supported">簡支 Simply Supported (Cl. 6.6.1.3)</option>
                    <option value="monolithic">整體現澆含平台 Monolithic Eq. 6.70</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">下平台長 l_b1 (m)</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={3.5}
                      value={designOptions.lowerLandingM}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0 && v <= 4) store.updateDesignOption('lowerLandingM', v);
                      }}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-300"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">上平台長 l_b2 (m)</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={3.5}
                      value={designOptions.upperLandingM}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0 && v <= 4) store.updateDesignOption('upperLandingM', v);
                      }}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-300"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">橫向分布筋 φ</span>
                    <select
                      value={designOptions.transverseDiaMm}
                      onChange={(e) => store.updateDesignOption('transverseDiaMm', Number(e.target.value) as HkBarDia)}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                    >
                      {HKCP_BAR_SIZES.filter((d) => d >= 8 && d <= 20).map((d) => (
                        <option key={d} value={d}>T{d}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">分布筋間距 (mm)</span>
                    <input
                      type="number"
                      step={25}
                      min={75}
                      max={350}
                      value={designOptions.transverseSpacingMm}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 50 && v <= 400) store.updateDesignOption('transverseSpacingMm', v);
                      }}
                      className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-300"
                    />
                  </label>
                </div>
              </section>
            )}
          </aside>
        </div>
      )}

      {/* Center Pane: KPI Strip + Same-Station Controls + 3D/SVG Visuals + Full-Span Summary */}
      <section
        className={`stair-center flex flex-col gap-2.5 p-3 lg:h-full lg:min-h-0 lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0 ${
          !canShowInputs ? 'lg:col-span-2' : ''
        }`}
      >
        {/* Print-only A4 Header */}
        <header className="stair-head stair-print-only">
          <div>
            <div className="stair-kicker">RC STAIR / S–01</div>
            <h2>
              樓梯 <span>Stair flight</span>
            </h2>
            <p>等級踏步・兩端簡支・單向梯板 / Identical step modules · simply supported · one-way waist slab</p>
          </div>
          <div className="stair-head-actions">
            <span className="stair-tag">單一 ULS 工況 / One ULS case</span>
            <span>
              HKStructViz v{version} · {sha}
            </span>
          </div>
        </header>

        {/* Mobile Quick-Jump Nav (hash-safe scroll) */}
        <nav
          className="stair-jumps stair-no-print"
          aria-label="樓梯工作區導覽 / Stair workspace navigation"
          onClick={(event) => {
            const link = event.target instanceof Element ? event.target.closest('a[href^="#stair-"]') : null;
            const panel = link && document.getElementById(link.getAttribute('href')!.slice(1));
            if (!panel) return;
            // Do not replace a shared project hash with a navigation anchor on mobile.
            event.preventDefault();
            const headerHeight = document.querySelector('header.sticky')?.getBoundingClientRect().height ?? 0;
            window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - headerHeight - 8 });
            panel.setAttribute('tabindex', '-1');
            panel.focus({ preventScroll: true });
          }}
        >
          <a href="#stair-inputs">01 輸入 / Inputs</a>
          {resultReady && (
            <>
              <a href="#stair-station">02 截面 / Section</a>
              <a href="#stair-visuals">03 模型 / Model</a>
              <a href="#stair-workings">04 步驟 / Workings</a>
            </>
          )}
        </nav>

        {!resultReady ? (
          <section className="stair-card stair-blocked" role="alert" data-testid="stair-blocked">
            <h3>分析已停止 / Analysis blocked</h3>
            <p>未顯示模型、內力或承載力；請修正輸入或載入標準算例。No stale model, actions or capacity results are shown.</p>
            <ul>
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
            <button className="stair-no-print" type="button" data-testid="stair-error-reset" onClick={reset}>
              載入標準算例 / Load default example
            </button>
            <p className="stair-print-only">
              此報告無有效分析結果 / This report contains no valid analysis results. · v{version} · {sha}
            </p>
          </section>
        ) : (
          result &&
          station && (
            <>
              <PrintInputs inputs={inputs} result={result} designOptions={designOptions} extResult={extResult} />

              {/* 4-Card KPI Strip (matching Beam / Column / Slab) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 stair-no-print">
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="stair-kpi-span">
                  <div className="text-[10px] text-slate-400">
                    {extResult?.valid && extResult.hasLandings ? '含平台有效跨 Eff. Span l_eff' : '水平有效跨度 Eff. Span L'}
                  </div>
                  <div className="font-mono text-sm font-bold text-sky-300">
                    {format(extResult?.valid && extResult.hasLandings ? extResult.effectiveSpanM : result.spanM, 3)} m
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {extResult?.valid && extResult.hasLandings
                      ? `Flight ${format(result.spanM, 2)} m · ${designOptions.supportCondition === 'monolithic' ? 'Eq. 6.70' : 'Cl. 6.6.1.3'}`
                      : `θ = ${((Math.atan2(result.riseM, result.runM) * 180) / Math.PI).toFixed(1)}° · ${inputs.steps} steps`}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="stair-kpi-moment">
                  <div className="text-[10px] text-slate-400">跨中最大彎矩 Max MEd (1 m)</div>
                  <div className="font-mono text-sm font-bold text-rose-300">
                    {format(extResult?.valid && extResult.hasLandings ? extResult.maxMomentKNmPerM : result.maxMoment, 2)} kN·m/m
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {extResult?.valid && extResult.hasLandings
                      ? `Flight ${format(result.maxMoment, 2)} · wᵤ = ${format(result.wULS, 2)} kN/m`
                      : `wᵤ = ${format(result.wULS, 2)} kN/m`}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                  <div className="text-[10px] text-slate-400">切面內力 Cut x={format(station.xM, 2)}m</div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-emerald-300">
                    M {signed(station.mKNm)} · V {signed(station.vKN)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">N {signed(station.nKN)} kN/m (+壓)</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2" data-testid="stair-kpi-checks">
                  <div className="text-[10px] text-slate-400">局部檢核 Local Checks</div>
                  <div
                    className={`font-mono text-xs sm:text-sm font-bold ${
                      result.flexureStatus === 'FAIL' || extResult?.overallStatus === 'FAIL'
                        ? 'text-red-400'
                        : result.flexureStatus === 'CONDITIONAL_PASS'
                        ? 'text-amber-300'
                        : 'text-slate-300'
                    }`}
                  >
                    {result.flexureStatus === 'FAIL' || (result.flexureStatus === 'CONDITIONAL_PASS' && extResult?.overallStatus === 'FAIL')
                      ? 'LOCAL FAIL'
                      : ({
                          CONDITIONAL_PASS: 'CONDITIONAL PASS',
                          FAIL: 'LOCAL FAIL',
                          NOT_ASSESSED: 'NOT ASSESSED',
                        })[result.flexureStatus]}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {extResult?.valid
                      ? `V:${extResult.shearStatus} · l/d:${extResult.deflectionStatus} · T${inputs.barDiaMm}@${inputs.barSpacingMm}`
                      : `T${inputs.barDiaMm}@${inputs.barSpacingMm} · C${inputs.fcu}`}
                  </div>
                </div>
              </div>

              {/* 3D / SVG Visual Model & Synchronized Force Diagrams (directly under KPI strip, matching Beam/Column/Slab/Wall) */}
              <div id="stair-visuals" data-testid="stair-visuals-container">
                <StairVisuals inputs={inputs} result={result} xM={station.xM} onStation={onStation} designOptions={designOptions} />
              </div>

              {/* Phase 2: Extended HKCP-2020 Shear, Deflection & Re-entrant Corner Panel */}
              {extResult?.valid && (
                <section className="stair-card stair-extended-design space-y-2" data-testid="stair-extended-design">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-100">
                      進階樓梯設計檢核 · HKCP-2020 Shear (Table 6.3), Deflection (Table 7.3–7.4) &amp; Landings
                    </h3>
                    <span
                      data-testid="stair-extended-status"
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                        extResult.overallStatus === 'FAIL'
                          ? 'bg-red-500/20 text-red-300 border-red-500/40'
                          : extResult.overallStatus === 'WARN'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      LOCAL CHECKS: {extResult.overallStatus}
                      {result.flexureStatus === 'NOT_ASSESSED' ? ' (1 m strip · B < 1 m)' : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="text-[10px] text-slate-400">有效跨 l_eff (Cl. 6.6.1)</div>
                      <div className="font-mono font-bold text-sky-300">{extResult.effectiveSpanM.toFixed(3)} m</div>
                      <div className="text-[10px] text-slate-400">Mmax={extResult.maxMomentKNmPerM.toFixed(1)} kN·m/m</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="text-[10px] text-slate-400">無箍筋抗剪 v / vc</div>
                      <div className={`font-mono font-bold ${extResult.shearStatus === 'FAIL' ? 'text-red-400' : 'text-emerald-300'}`}>
                        {extResult.vShearMPa.toFixed(3)} / {extResult.vcMPa.toFixed(3)} MPa
                      </div>
                      <div className="text-[10px] text-slate-400">{extResult.shearStatus} (Table 6.3)</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="text-[10px] text-slate-400">撓度跨厚比 l/d (含+15%)</div>
                      <div className={`font-mono font-bold ${extResult.deflectionStatus === 'FAIL' ? 'text-red-400' : 'text-emerald-300'}`}>
                        {extResult.actualLD.toFixed(1)} / {extResult.allowableLD.toFixed(1)}
                      </div>
                      <div className="text-[10px] text-slate-400">{extResult.deflectionStatus} (×{extResult.flightBonusFactor.toFixed(2)})</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="text-[10px] text-slate-400">分布筋與陰角錨固</div>
                      <div className={`font-mono font-bold ${extResult.transverseStatus === 'FAIL' ? 'text-red-400' : 'text-sky-300'}`}>
                        {extResult.transverseStatus} · L_anc={extResult.anchorageLengthMm}mm
                      </div>
                      <div className="text-[10px] text-slate-400">{extResult.reentrantCornerActive ? '含陰角交叉筋' : '直梯段'}</div>
                    </div>
                  </div>
                  {extResult.reentrantCornerActive && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-2 text-[11px] text-amber-200">
                      <strong>陰角防拉脫配筋提示 / Re-entrant Corner Detailing：</strong> {extResult.reentrantNote}
                    </div>
                  )}
                  <div className="space-y-1.5 pt-1">
                    {extResult.steps.map((st) => (
                      <div key={st.stepId} className="stair-ext-step rounded border border-slate-800 bg-slate-950/70 p-2 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-100">{st.title}</span>
                          <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${st.status === 'FAIL' ? 'bg-red-500/20 text-red-300' : st.status === 'WARN' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                            {st.status}
                          </span>
                        </div>
                        <div className="overflow-x-auto text-[11px]"><MathBlock latex={st.formulaLatex} /></div>
                        <div className="overflow-x-auto text-[10.5px] text-sky-300"><MathBlock latex={st.substitutionLatex} /></div>
                        <p className="text-[10px] text-slate-400">{st.copSource.clause} (p.{st.sourcePages?.join(', ') ?? '—'} / PDF p.{st.copSource.pdfPage}) — {st.note}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Same-Station Actions */}
              <section
                id="stair-station"
                className="stair-card stair-station"
                data-testid="stair-same-station"
                data-x-m={station.xM}
                aria-label="同截面內力 / Same-station actions"
              >
                <Title number="02">同一截面的內力 / Same-station actions</Title>
                <p className="stair-caption">
                  LC-1 · 每米梯板帶 / 1 m strip · x = <b data-testid="stair-station-x">{format(station.xM)} m</b> · x 沿水平由下端有效支承起量 / Horizontal x from lower effective support.
                </p>
                <div className="stair-station-control stair-no-print">
                  <label htmlFor="stair-station-ratio">截面位置 / Section position</label>
                  <input
                    id="stair-station-ratio"
                    data-testid="stair-station-slider"
                    type="range"
                    min="0"
                    max="1"
                    step="0.001"
                    value={store.stationRatio}
                    onChange={(event) => store.setStationRatio(event.currentTarget.valueAsNumber)}
                  />
                  <div className="stair-station-shortcuts">
                    <button type="button" onClick={() => store.setStationRatio(0)}>
                      下端 / Lower
                    </button>
                    <button type="button" onClick={() => store.setStationRatio(0.5)}>
                      跨中 / Midspan
                    </button>
                    <button type="button" onClick={() => store.setStationRatio(1)}>
                      上端 / Upper
                    </button>
                  </div>
                </div>
                <div className="stair-no-print">
                  <StationPosition xM={station.xM} spanM={result.spanM} onChange={onStation} />
                </div>
                <div className="stair-formula" data-testid="stair-station-formula">
                  M = Rₗx − wᵤx²/2; Fᵥ = Rₗ − wᵤx; V = Fᵥ cos θ; N = +Fᵥ sin θ
                </div>
                <dl className="stair-actions" data-testid="stair-actions">
                  {(
                    [
                      ['M', station.mKNm, 'kN·m/m'],
                      ['V', station.vKN, 'kN/m'],
                      ['N', station.nKN, 'kN/m'],
                    ] as const
                  ).map(([symbol, value, unit]) => (
                    <div key={symbol}>
                      <dt>
                        {symbol} <small>{unit}</small>
                      </dt>
                      <dd data-testid={`stair-action-${symbol}`} data-value={value}>
                        {signed(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p>
                  同一工況、同一切面；M 正為下緣受拉，N 正為壓力。M/V/N share one load case and cut face; +M = sagging, +N = compression. V/N 為梯板局部方向，並非豎向反力 / V/N are local waist-slab actions, not vertical reactions.
                </p>
                <div className="stair-station-method" data-testid="stair-station-workings">
                  <h4>代入與切面方向 / Substitution &amp; cut face</h4>
                  <p>
                    每米梯板帶 / Per 1 m strip: Rₗ = {format(result.reactionKN)} kN/m · wᵤ = {format(result.wULS)} kN/m · x = {format(station.xM)} m · cos θ ={' '}
                    {format(result.cos, 6)} · sin θ = {format(result.sin, 6)}
                  </p>
                  <p>
                    Fᵥ = {signed(station.verticalKN)} kN/m → M = {signed(station.mKNm)} kN·m/m; V = {signed(station.vKN)} kN/m; N = {signed(station.nKN)} kN/m.
                  </p>
                  <p>
                    下端自由體：正壓力沿切面下坡方向，抵抗向上反力。Lower-end free body: positive cut compression acts down the tangent, opposing the upward reaction.
                  </p>
                  <p className="stair-source">
                    來源 / Source: 同一切面靜力平衡及局部軸投影推導；非守則編號公式。Same-face equilibrium and local-axis projection; a mechanics derivation, not a numbered CoP equation.
                  </p>
                </div>
              </section>

              {/* Full-Span Summary */}
              <section className="stair-card stair-summary" data-testid="stair-global-summary" aria-label="全跨分析摘要 / Full-span summary">
                <Title number="03">全跨摘要 / Full-span summary</Title>
                <dl>
                  <div>
                    <dt>水平有效跨度 / Effective horizontal span</dt>
                    <dd>{format(result.spanM)} m</dd>
                  </div>
                  <div>
                    <dt>ULS 水平線荷載 / ULS load per horizontal metre, 1 m strip</dt>
                    <dd>{format(result.wULS)} kN/m</dd>
                  </div>
                  <div>
                    <dt>每端豎向反力 / Vertical reaction, each end per metre strip</dt>
                    <dd>{format(result.reactionKN)} kN/m</dd>
                  </div>
                  <div>
                    <dt>跨中最大彎矩 / Midspan maximum moment per metre strip</dt>
                    <dd>{format(result.maxMoment)} kN·m/m</dd>
                  </div>
                </dl>
                <p className="stair-caption">
                  此摘要不把跨中 M 與支承 V/N 拼成同截面作用組。The maximum moment is a separate global summary, not combined with support V/N.
                </p>
              </section>
            </>
          )
        )}
      </section>

      {/* Right Pane: HK BD CoP Provenance, Limitations, Traceable Steps & Primary Sources */}
      <div className="lg:h-full lg:min-h-0 lg:overflow-hidden print:block print:h-auto print:overflow-visible">
        <div className="stair-drawer flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0">
          {/* Drawer Header (matches CopDrawer.tsx) */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2 stair-no-print">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-100 leading-tight truncate">
                  屋宇署 CoP 公式溯源 · Stair Provenance
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  HKCP-2020 Cl. 6.6.1 · Table 6.3 · Table 7.3–7.4 · Cl. 8.4.4
                </p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shrink-0 border ${badgeStatus.cls}`}>
              {badgeStatus.label}
            </span>
          </div>

          {/* Model Boundary Banner */}
          <div className="stair-scope p-2.5 border-b border-slate-800 bg-amber-950/30" data-testid="stair-model-boundary">
            <div className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5 stair-no-print" />
              <div className="min-w-0 break-words">
                <b>模型界線 / Model boundary：</b>
                3D／切面圖僅繪製直線等級踏步梯段（Cl. 6.6.1.3）；進階檢核面板涵蓋可選平台（Eq. 6.70）、Table 6.3 無箍筋抗剪、Table 7.3–7.4＋Cl. 6.6.2.1 撓度跨厚比、橫向分布筋及 Cl. 8.4.4 陰角錨固。4.5 kN 集中活荷載、直接裂縫寬度 wk、平台梁扭轉及完整截斷詳圖屬 NOT ASSESSED — 無整體合格結論 / No global PASS.
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 print:overflow-visible print:p-0">
            {resultReady && result && station && (
              <>
                <section
                  className="stair-card stair-limitations"
                  data-testid="stair-warnings"
                  aria-label="適用範圍及警告 / Applicability and warnings"
                >
                  <h3>局部檢核及限制 / Local check &amp; limitations</h3>
                  <p className="stair-flexure-status" data-testid="stair-flexure-status" data-status={result.flexureStatus}>
                    <b>
                      {({
                        CONDITIONAL_PASS: '條件式局部滿足 / CONDITIONAL LOCAL PASS',
                        FAIL: '局部縱筋不足 / LOCAL FAIL',
                        NOT_ASSESSED: '彎曲未評估 / FLEXURE NOT ASSESSED',
                      })[result.flexureStatus]}
                    </b>
                  </p>
                  <p>{result.flexureNote}</p>
                  <ul>
                    {result.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </section>

                <StairWorkings result={result} />

                <section
                  className="stair-card stair-source-catalogue"
                  data-testid="stair-sources"
                  aria-label="樓梯原始規範來源 / Stair primary sources"
                >
                  <Title number="05">原始規範來源 / Primary source index</Title>
                  <p className="stair-caption">
                    以下是引擎採用的來源及適用條件；幾何、支承定位及靜力推導不是守則編號公式。Engine references and applicability guards; geometry, support positioning and equilibrium derivations are not numbered code equations.
                  </p>
                  <ol>
                    {result.sources.map((source, index) => (
                      <li key={`${source.codeId}-${source.clause}-${index}`}>
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.codeTitle} · Cl. {source.clause}
                          {source.equationNo ? ` · Eq. ${source.equationNo}` : ''}
                          {source.tableOrFigure ? ` · ${source.tableOrFigure}` : ''} · 印刷 / printed p.{source.printedPage} · PDF p.{source.pdfPage}
                        </a>
                        <p>{source.applicabilityGuard}</p>
                        <span className="stair-print-url">{source.url}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            )}

            <footer className="stair-footer">
              HKStructViz v{version} · {sha} · 梯段分析及有限設計檢核；不取代工程師設計／詳圖覆核。Stair-flight analysis and limited checks; not a substitute for engineering design and detailing review.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
