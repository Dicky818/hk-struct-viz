import { useId } from 'react';
import type { WallInputs } from '../engine/wallSolver';
import { analyzeWallBars, type WallBars } from '../engine/wallDetailing';
import { HKCP_BAR_SIZES } from '../engine/hkcpMaterials';
import { MathBlock } from './MathBlock';

export interface WallDetailingProps {
  wall: WallInputs;
  bars: WallBars;
  onChange: (next: WallBars) => void;
  print?: boolean;
}
const fmt = (n: number | null, dp = 3) => n !== null && Number.isFinite(n) ? n.toFixed(dp) : '—';
const panel = 'rounded-lg border border-slate-700 bg-slate-950/50 p-3 space-y-2 print:bg-white print:text-black print:border-slate-300';
const field = 'min-h-11 w-full rounded border border-slate-700 bg-slate-950 px-2 font-mono text-sm text-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400';
const verdict = (ok: boolean | null) => ok === null ? '未檢查 / Not checked' : ok ? '局部符合 / Locally satisfied' : '局部不符合 / Locally not satisfied';

/** Own controls, no store/JSON/print lifecycle coupling. Identical engine results for screen and print. */
export function WallDetailing({ wall, bars, onChange, print = false }: WallDetailingProps) {
  const id = useId();
  const result = analyzeWallBars(wall, bars);
  const allowedDia = HKCP_BAR_SIZES.some(d => d === bars.verticalDiaMm);
  const emitNumber = (key: keyof WallBars, raw: string) => {
    // A genuinely blank field is invalid, never an implicit zero/default.
    onChange({ ...bars, [key]: raw === '' ? NaN : Number(raw) });
  };
  const workings = <div className="space-y-3">
    <p className="text-xs leading-relaxed">屋宇署 / BD: Code of Practice for Structural Use of Concrete 2013 (2020 Edition), Cl. 9.6.1 — 印刷頁 / printed p.143, PDF p.157; Cl. 9.6.2 — 印刷頁 / printed p.144, PDF p.158. 已交叉核對 2022年2月、2023年6月、2024年4月修訂，以上條文未改。 <a className="underline" target="_blank" rel="noreferrer" href="https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=158">屋宇署原文 / Official PDF</a>。/ February 2022, June 2023 and April 2024 amendments crosschecked; these clauses unchanged.</p>
    <p className="text-xs leading-relaxed">Cl. 9.6.1: L/t ≥ 4；鋼筋須計入強度分析；以平面外彎曲為主時採用樓板規則。/ Reinforcement must be included in strength analysis; predominantly out-of-plane bending follows slab rules. 本模型未確認強度適用性。/ This model does not establish strength applicability.</p>
    <p className="text-xs leading-relaxed">Cl. 9.6.2: 最小 0.4%；最小配筋控制設計時各面一半；非搭接區最大 4%；間距 ≤ min(3t, 400 mm)。/ Minimum 0.4%, half each face when minimum controls, maximum 4% away from laps. 本模型固定兩面相等，不判斷強度需求是否由最小配筋控制。/ Equal faces imposed; minimum-control in strength design is not established.</p>
    <p className="text-xs">輸入 / Inputs: L = {fmt(wall.lengthM)} m × 1000 mm/m; t = {fmt(wall.thicknessMm)} mm; dᵥ = {fmt(bars.verticalDiaMm)} mm; sᵥ = {fmt(bars.verticalSpacingMm)} mm. 條帶寬度 / Strip width = 1000 mm. 香港標稱尺寸 / HK nominal sizes: {HKCP_BAR_SIZES.join(', ')} mm (CS2:2012 / CoP Cl. 3.2.1).</p>
    {result.steps.map(step => <section key={step.stepId} className="border-t border-slate-800 pt-2 print:border-slate-300" data-testid={step.stepId}>
      <h5 className="font-semibold">{step.title} / {step.titleEn}</h5>
      <MathBlock latex={step.formulaLatex} className="block max-w-full overflow-x-auto py-1" />
      <p className="font-mono text-xs">{fmt(typeof step.value === 'number' ? step.value : null, 6)} {step.unit}</p>
      <MathBlock latex={step.substitutionLatex} className="block max-w-full overflow-x-auto py-1" />
      <p className="text-xs text-slate-400 print:text-black">{step.noteEn} {step.copSource.clause}; printed p.{step.sourcePages?.[0]} / PDF p.{step.copSource.pdfPage}. {step.formulaKind ? '幾何推導 / Derived geometry' : '規範規則 / Code rule'}</p>
    </section>)}
    {!result.available && <p className="text-xs">輸入／幾何不適用，不輸出配筋數值或局部判定。/ Invalid or unavailable input: no reinforcement values or local verdicts.</p>}
  </div>;

  return <article data-testid="wall-detailing" data-local-status={result.localStatus} className="wall-detailing min-w-0 space-y-3 text-sm text-slate-200 print:text-black">
    <header><h3 className="text-base font-bold text-sky-300 print:text-black">牆垂直配筋 / Wall vertical reinforcement</h3>
      <p className="mt-1 text-xs text-slate-400 print:text-black">1.0 m 均勻牆帶 · 兩面各相同鋼筋 · 非搭接區 / Uniform 1 m strip · identical bars each face · away from laps</p></header>
    {!print && <fieldset className={`${panel} print:hidden`}>
      <legend className="px-1 font-semibold">實配垂直筋（每面）/ Provided vertical bars (each face)</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1"><label htmlFor={`${id}-dia`} className="text-xs">垂直筋直徑 dᵥ / Vertical bar diameter (mm)</label>
          <select id={`${id}-dia`} data-testid="wall-bar-dia-select" className={field} value={allowedDia ? bars.verticalDiaMm : ''} onChange={e => emitNumber('verticalDiaMm', e.target.value)}>
            {!allowedDia && <option value="" disabled>無效直徑 / Invalid diameter</option>}
            {HKCP_BAR_SIZES.map(d => <option key={d} value={d}>{d} mm</option>)}
          </select>
        </div>
        <div className="space-y-1"><label htmlFor={`${id}-spacing`} className="text-xs">每面中心間距 sᵥ / Each-face centre spacing (mm)</label>
          <input id={`${id}-spacing`} data-testid="wall-bar-spacing-number" type="number" min="0" step="any" className={field} value={Number.isFinite(bars.verticalSpacingMm) ? bars.verticalSpacingMm : ''} onChange={e => emitNumber('verticalSpacingMm', e.target.value)} />
        </div>
        <div className="space-y-1"><label htmlFor={`${id}-dia-range`} className="text-xs">香港鋼筋尺寸滑桿 / HK bar-size slider</label>
          <input id={`${id}-dia-range`} data-testid="wall-bar-dia-slider" type="range" min="0" max={HKCP_BAR_SIZES.length - 1} step="1" className="min-h-11 w-full accent-sky-400" value={Math.max(0, HKCP_BAR_SIZES.findIndex(d => d === bars.verticalDiaMm))} onChange={e => onChange({ ...bars, verticalDiaMm: HKCP_BAR_SIZES[Number(e.target.value)] })} />
        </div>
        <div className="space-y-1"><label htmlFor={`${id}-spacing-range`} className="text-xs">間距滑桿 / Spacing slider (25–600 mm)</label>
          <input id={`${id}-spacing-range`} data-testid="wall-bar-spacing-slider" type="range" min="25" max="600" step="1" className="min-h-11 w-full accent-sky-400" value={Number.isFinite(bars.verticalSpacingMm) ? Math.min(600, Math.max(25, bars.verticalSpacingMm)) : 200} onChange={e => emitNumber('verticalSpacingMm', e.target.value)} />
          <p className="text-xs text-slate-400">手輸值不受滑桿範圍限制，不自動修正。/ Direct input is not clamped to slider limits or automatically corrected.</p>
        </div>
      </div>
    </fieldset>}
    <section className={panel}>
      <h4 className="font-semibold">① 主公式 / Main formula</h4>
      <MathBlock latex={'A_{s,v}=2\\frac{\\pi d_v^2}{4}\\frac{1000}{s_v}\\quad [\\mathrm{mm^2/m}]'} />
      <p className="text-xs">兩面合計的均勻鋼筋面積密度，幾何推導而非規範編號公式。/ Geometric steel density for both faces, not a numbered CoP equation.</p>
    </section>
    {result.errors.length > 0 && <div role="alert" className="rounded-lg border border-amber-700 p-3 text-amber-300 print:text-black"><strong>局部檢查不可用 / Local check unavailable</strong><ul className="mt-2 list-disc pl-5">{result.errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
    <section className={panel}>
      <h4 className="font-semibold">② 當前數值 / Current values</h4>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[
          ['L/t', result.lengthThicknessRatio, '—'], ['Ac 混凝土 / Concrete', result.concreteAreaMm2PerM, 'mm²/m'],
          ['As,v 兩面合計 / Both faces', result.providedMm2PerM, 'mm²/m'], ['As,face 每面 / Each face', result.providedEachFaceMm2PerM, 'mm²/m'],
          ['As,min 最小 / Minimum', result.minimumMm2PerM, 'mm²/m'], ['As,min,face 每面最小 / Face minimum', result.minimumEachFaceMm2PerM, 'mm²/m'],
          ['As,max 非搭接最大 / Away-lap maximum', result.maximumMm2PerM, 'mm²/m'], ['ρv 配筋比 / Steel ratio', result.rhoPct, '%'],
          ['smax 最大間距 / Maximum spacing', result.spacingLimitMm, 'mm'],
        ].map(([label, value, unit]) => <div key={String(label)} className="min-w-0"><dt className="text-xs text-slate-400 print:text-black">{label}</dt><dd className="break-words font-mono">{fmt(value as number | null)} {unit}</dd></div>)}
      </dl>
      <p className="font-mono">每面實配 / Provided each face: {fmt(bars.verticalDiaMm)} mm @ {fmt(bars.verticalSpacingMm)} mm</p>
      <div className="space-y-1 border-t border-slate-700 pt-2" aria-live="polite">
        {([['最小配筋 / Minimum steel', result.checks.minimum], ['最大配筋 / Maximum steel', result.checks.maximum], ['最大間距 / Maximum spacing', result.checks.spacing]] as const).map(([label, ok]) => <p key={label} className={ok === false ? 'font-semibold text-rose-300 print:text-black' : ''}>{label}: {verdict(ok)}</p>)}
        <p>兩面相等 / Equal faces: {result.available ? '模型固定 / Imposed by model' : '未檢查 / Not checked'}</p>
      </div>
    </section>
    <section className={panel}><h4 className="font-semibold">③ 代入及來源 / Workings and sources</h4>
      {print ? workings : <><div className="hidden print:block" data-testid="wall-bar-print-workings">{workings}</div><details className="print:hidden"><summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline focus-visible:outline-sky-400">展開逐項驗算 / Expand step-by-step calculations</summary>{workings}</details></>}
    </section>
    <aside className="rounded-lg border border-amber-800 bg-amber-950/20 p-3 text-xs leading-relaxed text-amber-200 print:bg-white print:text-black print:border-slate-300">
      <h4 className="font-semibold">限制及未驗證項目 / Limits and unverified items</h4>
      <ul className="mt-2 list-disc space-y-1 pl-5">{result.warnings.map(w => <li key={w}>{w}</li>)}</ul>
    </aside>
  </article>;
}
