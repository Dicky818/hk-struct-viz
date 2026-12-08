import type { ReactNode } from 'react';
import { CONCRETE_UNIT_WEIGHT_KN_M3 } from '../engine/beamSolver';
import type { BeamAnalysisResult, BeamUlsSpanTrace } from '../types/structural';

// Keep solver precision for the workings, suppress only machine roundoff for display.
const show = (n: number) => Number.isFinite(n) ? Number(n.toPrecision(10)).toString() : '—';
const gravityUdl = (s: BeamUlsSpanTrace) => s.gammaG * s.characteristicGk_kNm + s.gammaQ * s.characteristicQk_kNm;
const selectedCases = (result: BeamAnalysisResult) => result.loadCaseResults.filter(c =>
  (result.activeLoadCaseId === 'envelope' || c.id === result.activeLoadCaseId) && c.ulsTrace?.spans.length);
const sectionStyle = 'rounded-md border border-sky-700/50 bg-slate-950/70 p-2 text-slate-200 print:border-slate-400 print:bg-white print:text-black';
const th = 'px-1 py-1.5 text-right align-bottom font-semibold';
const td = 'px-1 py-1.5 text-right font-mono tabular-nums';

function ValueHeading({ symbol, label, unit = 'kN/m' }: { symbol: ReactNode; label: string; unit?: string }) {
  return <th scope="col" className={th} title={label}>{symbol}<br/><span className="text-[9px] font-normal">{label}</span><br/><span className="text-[9px] font-normal">{unit}</span></th>;
}

/** An envelope is not a loading state: never join factors from different cases or spans. */
export function BeamUlsFactors({ result }: { result: BeamAnalysisResult }) {
  const cases = selectedCases(result);
  if (!cases.length) return null;
  return <section data-testid="beam-uls-factors" aria-label="顯示選擇與設計包絡 Display selector vs design envelope" className={sectionStyle}>
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
      <h4 className="text-xs font-semibold">顯示選擇與設計包絡 · Display selector vs design envelope</h4>
      <span className="text-[10px] text-sky-300 print:text-black">{result.activeLoadCaseId === 'envelope' ? '全部啟用工況 · All enabled cases' : `所選工況 · Selected case: ${result.activeLoadCaseId}`}</span>
    </div>
    {cases.map(c => {
      const spans = c.ulsTrace!.spans;
      const hasExtra = spans.some(s => s.extraFactoredUdl_kNm !== 0);
      return <div key={c.id} className="mt-2">
        <h5 className="break-words text-[11px] font-semibold" title={c.name}>工況 · Case {c.id}</h5>
        <div className="mt-1 overflow-x-auto print:overflow-visible">
          <table className="w-full border-collapse text-[11px] leading-snug" aria-label={`${c.id}: 每跨數值 Values by span`}>
            <thead className="border-b border-slate-700 text-slate-300 print:text-black"><tr>
              <th scope="col" className="px-1 py-1.5 text-left font-medium">工況 / 跨<br/><span className="text-[9px]">Case / span</span></th>
              <ValueHeading symbol={<>g<sub>k</sub></>} label="特徵恆載 · Permanent"/>
              <ValueHeading symbol={<>q<sub>k</sub></>} label="特徵活載 · Imposed"/>
              <ValueHeading symbol={<>γ<sub>g</sub></>} label="恆載系數 · G factor" unit="—"/>
              <ValueHeading symbol={<>γ<sub>q</sub></>} label="活載系數 · Q factor" unit="—"/>
              <ValueHeading symbol={<>w<sub>d</sub></>} label="重力設計 UDL · Gravity"/>
              {hasExtra && <>
                <ValueHeading symbol={<>w<sub>extra,d</sub></>} label="額外設計 UDL · Extra"/>
                <ValueHeading symbol={<>w<sub>applied</sub></>} label="求解器總 UDL · Actual solver total"/>
              </>}
            </tr></thead>
            <tbody>{spans.map(s => <tr key={s.spanIndex} data-case-id={c.id} data-span={s.spanIndex + 1}
              className="border-b border-slate-800/80 last:border-b-0 print:border-slate-300">
              <th scope="row" className="px-1 py-1 text-left font-normal">{c.id} / {s.spanIndex + 1}</th>
              <td data-symbol="gk" className={td}>{show(s.characteristicGk_kNm)}</td>
              <td data-symbol="Qk" className={td}>{show(s.characteristicQk_kNm)}</td>
              <td data-symbol="gammaG" className={td}>{show(s.gammaG)}</td>
              <td data-symbol="gammaQ" className={td}>{show(s.gammaQ)}</td>
              <td data-symbol="wd" className={`${td} font-bold text-sky-300 print:text-black`}>{show(gravityUdl(s))}</td>
              {hasExtra && <>
                <td data-symbol="extra" className={td}>{show(s.extraFactoredUdl_kNm)}</td>
                <td data-symbol="applied" className={td}>{show(s.totalUdl_kNm)}</td>
              </>}
            </tr>)}</tbody>
          </table>
        </div>
      </div>;
    })}
  </section>;
}

function WorkingValue({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-x-3 gap-y-0.5 border-b border-slate-800/70 py-1 last:border-b-0 print:grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)] print:border-slate-300">
    <dt className="text-slate-400 print:text-black">{label}</dt>
    <dd className="min-w-0 break-words font-mono tabular-nums">{children}</dd>
  </div>;
}

/** Mount below BeamUlsFactors: the same selector, source values and workings serve screen and print. */
export function BeamUlsValueDerivation({ result }: { result: BeamAnalysisResult }) {
  const cases = selectedCases(result);
  if (!cases.length) return null;
  return <section data-testid="beam-uls-derivation" aria-label="ULS 數值來源與代入 Value sources and substitution" className={sectionStyle}>
    <h4 className="text-xs font-semibold">數值來源與代入 · Value sources and substitution</h4>
    {cases.map(c => <div key={c.id} className="mt-2">
      <h5 className="break-words text-[11px] font-semibold">工況 · Case: {c.name}</h5>
      <div className="mt-1 grid grid-cols-1 gap-2">
        {c.ulsTrace!.spans.map(s => <article key={s.spanIndex} data-case-id={c.id} data-span={s.spanIndex + 1}
          className="min-w-0 rounded border border-slate-700 p-2 text-[11px] leading-relaxed print:break-inside-avoid print:border-slate-300">
          <h6 className="font-semibold">{c.id} / 跨 · Span {s.spanIndex + 1} <span className="font-normal text-slate-400 print:text-black">({show(s.lengthM)} m)</span></h6>
          <dl className="mt-1">
            <WorkingValue label={<>自重特徵值 · Self-weight</>}>
              g<sub>k,self</sub> = {s.selfWeightIncluded ? <>{show(result.selfWeightAreaMm2 / 1e6)} m² × {show(CONCRETE_UNIT_WEIGHT_KN_M3)} kN/m³ = </> : null}{show(s.characteristicSelfWeight_kNm)} kN/m · {s.selfWeightIncluded ? '包括 · Included' : '不包括 · Excluded'}
            </WorkingValue>
            <WorkingValue label={<>額外恆載輸入 · Extra G input</>}>
              g<sub>k,extra</sub> = {show(s.characteristicExtraPermanent_kNm)} kN/m
            </WorkingValue>
            <WorkingValue label={<>特徵恆載合計 · Permanent sum</>}>
              g<sub>k</sub> = {show(s.characteristicSelfWeight_kNm)} + ({show(s.characteristicExtraPermanent_kNm)}) = {show(s.characteristicGk_kNm)} kN/m
            </WorkingValue>
            <WorkingValue label={<>特徵活載輸入 · Imposed input</>}>
              q<sub>k</sub> = {show(s.characteristicQk_kNm)} kN/m
            </WorkingValue>
            <WorkingValue label={<>恆載系數來源 · G factor origin</>}>
              {s.gammaGSource === 'gammaGMin' ? <>未選跨 · Pattern-excluded span: 工況選項 · Case option γ<sub>g,min</sub></> : <>工況選項 · Case option γ<sub>g</sub></>} = {show(s.gammaG)}
            </WorkingValue>
            <WorkingValue label={<>活載系數來源 · Q factor origin</>}>
              {s.gammaQSource === 'pattern-excluded' ? <>未選跨 · Pattern-excluded span: γ<sub>q</sub> = 0</> : <>工況選項 · Case option γ<sub>q</sub> = {show(s.gammaQ)}</>}
            </WorkingValue>
            <WorkingValue label={<>重力設計 UDL · Gravity substitution</>}>
              w<sub>d</sub> = {show(s.gammaG)} × ({show(s.characteristicGk_kNm)}) + {show(s.gammaQ)} × ({show(s.characteristicQk_kNm)}) = {show(gravityUdl(s))} kN/m
            </WorkingValue>
            {s.extraFactoredUdl_kNm !== 0 && <>
              <WorkingValue label={<>額外設計 UDL · Extra factored input</>}>
                w<sub>extra,d</sub> = {show(s.extraFactoredUdl_kNm)} kN/m
              </WorkingValue>
              <WorkingValue label={<>求解器總 UDL · Actual solver total</>}>
                w<sub>applied</sub> = {show(gravityUdl(s))} + ({show(s.extraFactoredUdl_kNm)}) = {show(s.totalUdl_kNm)} kN/m
              </WorkingValue>
            </>}
          </dl>
        </article>)}
      </div>
    </div>)}
  </section>;
}
