import { useMemo, useState, type ReactNode } from 'react';
import { CONCRETE_GRADES, HKCP_BAR_SIZES } from '../engine/hkcpMaterials';
import { analyzeStair, stairStation, type StairInputs, type StairResult } from '../engine/stairSolver';
import { STAIR_FIELDS, useStairStore } from '../store/useStairStore';
import { StairVisuals } from './StairVisuals';
import './stairWorkspace.css';

type NumericKey = { [K in keyof StairInputs]: StairInputs[K] extends number ? K : never }[keyof StairInputs];
type FieldKey = keyof typeof STAIR_FIELDS;
const numericKeys = Object.keys(STAIR_FIELDS) as FieldKey[];
const format = (n: number, places = 3) => Number.isFinite(n) ? n.toFixed(places) : '—';
const signed = (n: number) => Number.isFinite(n) ? `${n > 0 ? '+' : ''}${format(n)}`.replace('-', '−') : '—';
const integerField = (key: string) => /^(steps|stepCount|numSteps|nSteps|numberOfSteps)$/.test(key);
const groupFor = (key: string) => /finish|imposed|load|gamma|gk|qk|density|weight/i.test(key) ? 'loads' : /cover|bar|spacing|fcu|steel|fy/i.test(key) ? 'materials' : 'geometry';

function Title({ number, children }: { number: string; children: ReactNode }) {
  return <h3 className="stair-section-title"><span>{number}</span>{children}</h3>;
}

/** Input checks deliberately run before the analysis/graphics receive a payload. */
export function validateStairWorkspaceInputs(input: unknown): string[] {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return ['輸入資料格式無效 / Invalid input payload.'];
  const values = input as Record<string, unknown>;
  const errors: string[] = [];
  for (const key of numericKeys) {
    const field = STAIR_FIELDS[key];
    const value = values[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < field.min || value > field.max || (integerField(key) && !Number.isInteger(value))) {
      errors.push(`${field.label}: ${field.min}–${field.max} ${field.unit}${integerField(key) ? '；整數 / integer' : ''}。`);
    }
  }
  if (!(CONCRETE_GRADES as readonly number[]).includes(values.fcu as number)) errors.push('混凝土級別無效 / Select a standard concrete grade C30–C100.');
  if (!(HKCP_BAR_SIZES as readonly number[]).includes(values.barDiaMm as number)) errors.push('鋼筋直徑無效 / Select a standard CS2 bar diameter.');
  if (typeof values.includeSelfWeight !== 'boolean') errors.push('自重設定無效 / Self-weight must be ON or OFF.');
  return errors;
}

function StairField({ fieldKey, value, onChange, onValidity }: {
  fieldKey: FieldKey; value: number; onChange: (value: number) => void; onValidity: (key: string, invalid: boolean) => void;
}) {
  const { label, min, max, step, unit } = STAIR_FIELDS[fieldKey];
  const integer = integerField(fieldKey);
  const [draft, setDraft] = useState<string | null>(null);
  const display = (n: number) => typeof n === 'number' && Number.isFinite(n) ? (integer ? String(n) : n.toFixed(2)) : '';
  const parse = (raw: string) => {
    if (raw.trim() === '' || !(integer ? /^\d+$/ : /^-?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/).test(raw)) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)) ? n : null;
  };
  const invalid = draft !== null && parse(draft) === null;
  return <div className="stair-param">
    <label htmlFor={`stair-${fieldKey}`}>{label}<small>{unit}</small></label>
    <input id={`stair-${fieldKey}`} data-testid={`stair-input-${fieldKey}`} type="text" inputMode={integer ? 'numeric' : 'decimal'}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? `stair-hint-${fieldKey}` : undefined}
      value={draft ?? display(value)}
      onFocus={event => { setDraft(display(value)); event.currentTarget.select(); }}
      onChange={event => {
        const raw = event.target.value;
        setDraft(raw);
        const n = parse(raw);
        onValidity(fieldKey, n === null);
        if (n !== null) onChange(n);
      }}
      onBlur={() => {
        // A blank/unfinished edit is never interpreted as zero. Restore the latest valid store value.
        if (draft !== null) { const n = parse(draft); if (n !== null) onChange(n); }
        setDraft(null); onValidity(fieldKey, false);
      }}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur(); }} />
    <input type="range" data-testid={`stair-slider-${fieldKey}`} aria-label={`${label} — 滑桿 Slider`} min={min} max={max} step={step}
      value={typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min}
      onChange={event => { setDraft(null); onValidity(fieldKey, false); onChange(event.currentTarget.valueAsNumber); }} />
    {invalid && <p id={`stair-hint-${fieldKey}`} className="stair-field-error">{min}–{max} {unit} · {integer ? '整數 / Integer' : '最多兩位小數 / Up to 2 decimals'}</p>}
  </div>;
}

function StationPosition({ xM, spanM, onChange }: { xM: number; spanM: number; onChange: (xM: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const parse = (raw: string) => raw.trim() !== '' && /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw) && Number(raw) >= 0 && Number(raw) <= spanM ? Number(raw) : null;
  const invalid = draft !== null && parse(draft) === null;
  return <div className="stair-station-number"><label htmlFor="stair-station-position">x <small>m</small></label><input id="stair-station-position" data-testid="stair-station-input" type="text" inputMode="decimal" value={draft ?? xM.toFixed(2)} aria-invalid={invalid || undefined} aria-describedby={invalid ? 'stair-station-hint' : undefined}
    onFocus={event => { setDraft(xM.toFixed(2)); event.currentTarget.select(); }}
    onChange={event => { const raw = event.target.value; setDraft(raw); const x = parse(raw); if (x !== null) onChange(x); }}
    onBlur={() => { if (draft !== null) { const x = parse(draft); if (x !== null) onChange(x); } setDraft(null); }}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur(); }} />
    {invalid && <span id="stair-station-hint">0–{format(spanM)} m；無效編輯不改截面 / Invalid edit does not change the selected cut.</span>}</div>;
}

function StairWorkings({ result }: { result: StairResult }) {
  return <section id="stair-workings" className="stair-card stair-workings" aria-label="樓梯計算步驟 / Stair workings" data-testid="stair-workings">
    <Title number="04">公式、數值及來源 / Traceable workings</Title>
    <p className="stair-caption">同一筆未取整分析結果；先公式，再當前數值，再推導及原始來源。Same analysis on screen and in print; displayed rounding does not govern checks.</p>
    <ol className="stair-step-list">{result.steps.map((step, index) => <li className="stair-step" key={step.id} data-testid={`stair-step-${step.id}`} data-status={step.status}>
      <h4><span>{String(index + 1).padStart(2, '0')}</span>{step.title}<b className="stair-step-status" data-testid={`stair-step-status-${step.id}`}>{({ INFO: '資料 / INFO', WARN: '注意 / WARN', PASS: '本項滿足 / LOCAL PASS', FAIL: '本項不足 / FAIL' })[step.status]}</b></h4>
      <div className="stair-formula" data-testid={`stair-formula-${step.id}`}>{step.formula}</div>
      <div className="stair-current-value" data-testid={`stair-value-${step.id}`}><span>當前數值 / Current values</span><strong>{step.value}</strong></div>
      <div className="stair-derivation"><span>推導及代入 / Derivation</span><p>{step.derivation}</p></div>
      <p className="stair-source" data-testid={`stair-source-${step.id}`}><b>來源 / Source: </b>{step.url ? <a href={step.url} target="_blank" rel="noreferrer">{step.source}</a> : step.source}
        {step.url && <span className="stair-print-url">{step.url}</span>}</p>
    </li>)}</ol>
  </section>;
}

function PrintInputs({ inputs, result }: { inputs: StairInputs; result: StairResult }) {
  return <section className="stair-print-only stair-card" data-testid="stair-print-inputs" aria-label="列印輸入快照 / Printed input snapshot">
    <h3>輸入與幾何 / Inputs &amp; geometry</h3>
    <dl className="stair-input-snapshot">{numericKeys.map(key => <div key={key}><dt>{STAIR_FIELDS[key].label}</dt><dd>{integerField(key) ? String(inputs[key]) : format(inputs[key] as number, 2)} {STAIR_FIELDS[key].unit}</dd></div>)}
      <div><dt>自重 / Self-weight</dt><dd>{inputs.includeSelfWeight ? 'ON' : 'OFF'}</dd></div>
    </dl>
    <p>水平有效跨度 / Horizontal effective span = {format(result.spanM)} m · 水平梯段長 / Run = {format(result.runM)} m · 高差 / Rise = {format(result.riseM)} m · 支承偏移 / Support offset = {format(result.offsetM)} m</p>
  </section>;
}

export function StairWorkspace({ version, sha }: { version: string; sha: string }) {
  const store = useStairStore();
  const inputs = store.inputs;
  const [invalidDrafts, setInvalidDrafts] = useState<Record<string, boolean>>({});
  const payloadErrors = useMemo(() => validateStairWorkspaceInputs(inputs), [inputs]);
  const stationRatioValid = typeof store.stationRatio === 'number' && Number.isFinite(store.stationRatio) && store.stationRatio >= 0 && store.stationRatio <= 1;
  const draftInvalid = Object.values(invalidDrafts).some(Boolean);
  const blockedBeforeSolver = Boolean(store.error) || payloadErrors.length > 0 || !stationRatioValid || draftInvalid;
  const analysis = useMemo(() => {
    if (blockedBeforeSolver) return { result: null, error: null };
    try { return { result: analyzeStair(inputs), error: null }; }
    catch { return { result: null, error: '分析無法完成，請重設或修正輸入 / Analysis could not complete; reset or correct inputs.' }; }
  }, [inputs, blockedBeforeSolver]);
  const result = analysis.result;
  const station = useMemo(() => {
    if (!result?.valid || blockedBeforeSolver) return null;
    try { return stairStation(result, store.stationRatio * result.spanM); } catch { return null; }
  }, [inputs, result, store.stationRatio, blockedBeforeSolver]);
  const resultReady = Boolean(result?.valid && station && [station.xM, station.mKNm, station.vKN, station.nKN, station.verticalKN].every(Number.isFinite));
  const errors = [store.error, ...payloadErrors, !stationRatioValid ? '截面位置無效 / Invalid station ratio.' : null,
    draftInvalid ? '請完成有效輸入；暫不顯示舊有結果 / Complete the input edit; previous results are hidden.' : null,
    analysis.error, ...(result && !result.valid ? result.errors : []),
    result?.valid && !resultReady ? '截面內力不可用 / Section actions unavailable.' : null].filter((error): error is string => Boolean(error));
  const reset = () => { setInvalidDrafts({}); store.reset(); };
  const markValidity = (key: string, invalid: boolean) => setInvalidDrafts(previous => previous[key] === invalid ? previous : { ...previous, [key]: invalid });
  const changeNumber = (key: FieldKey, value: number) => store.update(key as NumericKey, value as StairInputs[NumericKey]);
  const onStation = (x: number) => { if (resultReady && result && Number.isFinite(x)) store.setStationRatio(Math.min(1, Math.max(0, x / result.spanM))); };
  const canShowInputs = !store.error && inputs && typeof inputs === 'object';
  const inputGroup = (group: string) => numericKeys.filter(key => key !== 'fcu' && key !== 'barDiaMm' && groupFor(key) === group).map(key =>
    <StairField key={key} fieldKey={key} value={inputs[key] as number} onChange={value => changeNumber(key, value)} onValidity={markValidity} />);

  return <main className="stair-workspace" data-testid="stair-workspace" aria-label="樓梯工作區 / Stair workspace" data-analysis-valid={resultReady}>
    <header className="stair-head"><div><div className="stair-kicker">RC STAIR / S–01</div><h2>樓梯 <span>Stair flight</span></h2><p>等級踏步・兩端簡支・單向梯板 / Identical step modules · simply supported · one-way waist slab</p></div>
      <div className="stair-head-actions"><span className="stair-tag">單一 ULS 工況 / One ULS case</span><div className="stair-toolbar stair-no-print"><button type="button" data-testid="stair-reset" onClick={reset}>重設算例 / Reset</button><button type="button" data-testid="stair-print" onClick={() => window.print()}>列印 A4 / Print</button></div><span className="stair-print-only">HKStructViz v{version} · {sha}</span></div>
    </header>
    <nav className="stair-jumps stair-no-print" aria-label="樓梯工作區導覽 / Stair workspace navigation" onClick={event => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#stair-"]') : null;
      const panel = link && document.getElementById(link.getAttribute('href')!.slice(1));
      if (!panel) return;
      // Do not replace a shared project hash with a navigation anchor on mobile.
      event.preventDefault();
      const headerHeight = document.querySelector('header.sticky')?.getBoundingClientRect().height ?? 0;
      window.scrollTo({top: panel.getBoundingClientRect().top + window.scrollY - headerHeight - 8});
      panel.setAttribute('tabindex', '-1'); panel.focus({preventScroll:true});
    }}><a href="#stair-inputs">01 輸入 / Inputs</a>{resultReady && <><a href="#stair-station">02 截面 / Section</a><a href="#stair-visuals">03 模型 / Model</a><a href="#stair-workings">04 步驟 / Workings</a></>}</nav>
    <div className="stair-scope" data-testid="stair-model-boundary"><b>模型界線 / Model boundary</b><p>僅直線等級踏步梯段；不包含平台、整體連續／剛接樓梯、集中荷載或 SLS 撓度及裂縫。Straight identical-step flight only. No landings, monolithic/continuous stair, point loads, or SLS deflection/crack verification. 無整體合格結論 / No global PASS.</p></div>
    <div className="stair-layout">
      {canShowInputs && <aside id="stair-inputs" className="stair-card stair-inputs stair-no-print" data-testid="stair-inputs" aria-label="樓梯輸入 / Stair inputs">
        <Title number="01">輸入 / Inputs</Title><fieldset><legend>梯段幾何 / Geometry</legend>{inputGroup('geometry')}<p className="stair-caption">每個模組含一個踏高及踏面；不自動扣減一級。Each module contains one rise and one going; no implicit n−1 convention.</p></fieldset>
        <fieldset><legend>材料與配筋 / Materials &amp; rebar</legend><div className="stair-select-row">
          <label htmlFor="stair-fcu">混凝土 / Concrete <small>MPa</small><select id="stair-fcu" data-testid="stair-input-fcu" value={inputs.fcu} onChange={event => store.update('fcu', Number(event.target.value) as StairInputs['fcu'])}>{CONCRETE_GRADES.map(grade => <option key={grade} value={grade}>C{grade}</option>)}</select></label>
          <label htmlFor="stair-barDiaMm">主筋 / Main bar <small>mm</small><select id="stair-barDiaMm" data-testid="stair-input-barDiaMm" value={inputs.barDiaMm} onChange={event => store.update('barDiaMm', Number(event.target.value) as StairInputs['barDiaMm'])}>{HKCP_BAR_SIZES.map(dia => <option key={dia} value={dia}>T{dia}</option>)}</select></label>
        </div>{inputGroup('materials')}</fieldset>
        <fieldset><legend>荷載 / Loads</legend><label className="stair-checkbox"><input type="checkbox" data-testid="stair-self-weight" checked={inputs.includeSelfWeight === true} onChange={event => store.update('includeSelfWeight', event.target.checked)} />計入梯板及踏步自重 / Include waist &amp; step self-weight</label>{inputGroup('loads')}<p className="stair-caption">面荷載按水平投影面積。Q = 4 是算例輸入，不自動代表 DIL 用途分類；須按實際用途確認活荷載。Area loads use horizontal projection. Q = 4 is an input, not an automatically selected DIL occupancy class.</p></fieldset>
      </aside>}
      <div className="stair-content">
        {!resultReady ? <section className="stair-card stair-blocked" role="alert" data-testid="stair-blocked"><h3>分析已停止 / Analysis blocked</h3><p>未顯示模型、內力或承載力；請修正輸入或載入標準算例。No stale model, actions or capacity results are shown.</p><ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul><button className="stair-no-print" type="button" data-testid="stair-error-reset" onClick={reset}>載入標準算例 / Load default example</button><p className="stair-print-only">此報告無有效分析結果 / This report contains no valid analysis results. · v{version} · {sha}</p></section> : result && station && <>
          <PrintInputs inputs={inputs} result={result} />
          <section className="stair-card stair-limitations" data-testid="stair-warnings" aria-label="適用範圍及警告 / Applicability and warnings">
            <h3>局部檢核及限制 / Local check &amp; limitations</h3><p className="stair-flexure-status" data-testid="stair-flexure-status" data-status={result.flexureStatus}><b>{({ CONDITIONAL_PASS: '條件式局部滿足 / CONDITIONAL LOCAL PASS', FAIL: '局部縱筋不足 / LOCAL FAIL', NOT_ASSESSED: '彎曲未評估 / FLEXURE NOT ASSESSED' })[result.flexureStatus]}</b></p><p>{result.flexureNote}</p>
            <ul>{result.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
          </section>
          <section id="stair-station" className="stair-card stair-station" data-testid="stair-same-station" data-x-m={station.xM} aria-label="同截面內力 / Same-station actions">
            <Title number="02">同一截面的內力 / Same-station actions</Title>
            <p className="stair-caption">LC-1 · 每米梯板帶 / 1 m strip · x = <b data-testid="stair-station-x">{format(station.xM)} m</b> · x 沿水平由下端有效支承起量 / Horizontal x from lower effective support.</p>
            <div className="stair-station-control stair-no-print"><label htmlFor="stair-station-ratio">截面位置 / Section position</label><input id="stair-station-ratio" data-testid="stair-station-slider" type="range" min="0" max="1" step="0.001" value={store.stationRatio} onChange={event => store.setStationRatio(event.currentTarget.valueAsNumber)} /><div className="stair-station-shortcuts"><button type="button" onClick={() => store.setStationRatio(0)}>下端 / Lower</button><button type="button" onClick={() => store.setStationRatio(0.5)}>跨中 / Midspan</button><button type="button" onClick={() => store.setStationRatio(1)}>上端 / Upper</button></div></div>
            <div className="stair-no-print"><StationPosition xM={station.xM} spanM={result.spanM} onChange={onStation} /></div>
            <div className="stair-formula" data-testid="stair-station-formula">M = Rₗx − wᵤx²/2; Fᵥ = Rₗ − wᵤx; V = Fᵥ cos θ; N = +Fᵥ sin θ</div>
            <dl className="stair-actions" data-testid="stair-actions">{([['M', station.mKNm, 'kN·m/m'], ['V', station.vKN, 'kN/m'], ['N', station.nKN, 'kN/m']] as const).map(([symbol, value, unit]) => <div key={symbol}><dt>{symbol} <small>{unit}</small></dt><dd data-testid={`stair-action-${symbol}`} data-value={value}>{signed(value)}</dd></div>)}</dl>
            <p>同一工況、同一切面；M 正為下緣受拉，N 正為壓力。M/V/N share one load case and cut face; +M = sagging, +N = compression. V/N 為梯板局部方向，並非豎向反力 / V/N are local waist-slab actions, not vertical reactions.</p>
            <div className="stair-station-method" data-testid="stair-station-workings"><h4>代入與切面方向 / Substitution &amp; cut face</h4><p>每米梯板帶 / Per 1 m strip: Rₗ = {format(result.reactionKN)} kN/m · wᵤ = {format(result.wULS)} kN/m · x = {format(station.xM)} m · cos θ = {format(result.cos, 6)} · sin θ = {format(result.sin, 6)}</p><p>Fᵥ = {signed(station.verticalKN)} kN/m → M = {signed(station.mKNm)} kN·m/m; V = {signed(station.vKN)} kN/m; N = {signed(station.nKN)} kN/m.</p><p>下端自由體：正壓力沿切面下坡方向，抵抗向上反力。Lower-end free body: positive cut compression acts down the tangent, opposing the upward reaction.</p><p className="stair-source">來源 / Source: 同一切面靜力平衡及局部軸投影推導；非守則編號公式。Same-face equilibrium and local-axis projection; a mechanics derivation, not a numbered CoP equation.</p></div>
          </section>
          <div id="stair-visuals" data-testid="stair-visuals-container"><StairVisuals inputs={inputs} result={result} xM={station.xM} onStation={onStation} /></div>
          <section className="stair-card stair-summary" data-testid="stair-global-summary" aria-label="全跨分析摘要 / Full-span summary"><Title number="03">全跨摘要 / Full-span summary</Title><dl><div><dt>水平有效跨度 / Effective horizontal span</dt><dd>{format(result.spanM)} m</dd></div><div><dt>ULS 水平線荷載 / ULS load per horizontal metre, 1 m strip</dt><dd>{format(result.wULS)} kN/m</dd></div><div><dt>每端豎向反力 / Vertical reaction, each end per metre strip</dt><dd>{format(result.reactionKN)} kN/m</dd></div><div><dt>跨中最大彎矩 / Midspan maximum moment per metre strip</dt><dd>{format(result.maxMoment)} kN·m/m</dd></div></dl><p className="stair-caption">此摘要不把跨中 M 與支承 V/N 拼成同截面作用組。The maximum moment is a separate global summary, not combined with support V/N.</p></section>
          <StairWorkings result={result} />
          <section className="stair-card stair-source-catalogue" data-testid="stair-sources" aria-label="樓梯原始規範來源 / Stair primary sources"><Title number="05">原始規範來源 / Primary source index</Title><p className="stair-caption">以下是引擎採用的來源及適用條件；幾何、支承定位及靜力推導不是守則編號公式。Engine references and applicability guards; geometry, support positioning and equilibrium derivations are not numbered code equations.</p><ol>{result.sources.map((source, index) => <li key={`${source.codeId}-${source.clause}-${index}`}><a href={source.url} target="_blank" rel="noreferrer">{source.codeTitle} · Cl. {source.clause}{source.equationNo ? ` · Eq. ${source.equationNo}` : ''}{source.tableOrFigure ? ` · ${source.tableOrFigure}` : ''} · 印刷 / printed p.{source.printedPage} · PDF p.{source.pdfPage}</a><p>{source.applicabilityGuard}</p><span className="stair-print-url">{source.url}</span></li>)}</ol></section>
        </>}
      </div>
    </div>
    <footer className="stair-footer">HKStructViz v{version} · {sha} · 梯段分析及有限設計檢核；不取代工程師設計／詳圖覆核。Stair-flight analysis and limited checks; not a substitute for engineering design and detailing review.</footer>
  </main>;
}
