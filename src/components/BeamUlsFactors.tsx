import type { BeamAnalysisResult } from '../types/structural';

// Keep solver precision for the workings, suppress only machine roundoff for display.
const show = (n: number) => Number.isFinite(n) ? Number(n.toPrecision(10)).toString() : '—';

/** An envelope is not a loading state: never join factors from different cases or spans. */
export function BeamUlsFactors({ result }: { result: BeamAnalysisResult }) {
  const envelope = result.activeLoadCaseId === 'envelope';
  const cases = result.loadCaseResults.filter(c => envelope || c.id === result.activeLoadCaseId);
  const rows = cases.flatMap(c => (c.ulsTrace?.spans ?? []).map(s => ({ c, s })));
  if (!rows.length) return null;
  const showPatternNote = rows.some(({ s }) => s.gammaQ === 0 && s.characteristicQk_kNm !== 0);
  const th = 'px-1 py-1.5 text-right align-bottom font-semibold';
  const td = 'px-1 py-1.5 text-right font-mono tabular-nums';
  return <section data-testid="beam-uls-factors" aria-label="逐跨 ULS 均布荷載與分項系數 ULS factors by span"
    className="rounded-md border border-sky-700/50 bg-slate-950/70 p-2 text-slate-200 print:border-slate-400 print:bg-white print:text-black">
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
      <h4 className="text-xs font-semibold">均布荷載與分項系數 · ULS factors</h4>
      <span className="text-[10px] text-sky-300 print:text-black">{envelope ? '全部工況 · All enabled cases' : `所選工況 · ${result.activeLoadCaseId}`}</span>
    </div>
    <div className="mt-1 overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse text-[11px] leading-snug" aria-label="每工況、每跨實際數值 Applied values by case and span">
        <thead className="border-b border-slate-700 text-slate-300 print:text-black"><tr>
          <th scope="col" className="px-1 py-1.5 text-left font-medium">工況 / 跨<br/><span className="text-[9px]">Case / span</span></th>
          <th scope="col" className={th} title="設計均布荷載 Factored UDL">w<sub>d</sub><br/><span className="text-[9px] font-normal">kN/m</span></th>
          <th scope="col" className={th} title="活載分項系數 Imposed-load factor">γ<sub>Q</sub><br/><span className="text-[9px] font-normal">—</span></th>
          <th scope="col" className={th} title="恆載分項系數 Dead-load factor">γ<sub>G</sub><br/><span className="text-[9px] font-normal">—</span></th>
          <th scope="col" className={th} title="特徵均布活載 Characteristic imposed UDL">Q<sub>k</sub><br/><span className="text-[9px] font-normal">kN/m</span></th>
        </tr></thead>
        <tbody>{rows.map(({ c, s }) => <tr key={JSON.stringify([c.id,s.spanIndex])} data-case-id={c.id} data-span={s.spanIndex + 1}
          className="border-b border-slate-800/80 last:border-b-0 print:border-slate-300">
          <th scope="row" title={c.name} className="max-w-20 break-words px-1 py-1 text-left font-normal">{c.id} / {s.spanIndex + 1}</th>
          <td data-symbol="wd" className={`${td} font-bold text-sky-300 print:text-black`}>{show(s.totalUdl_kNm)}</td>
          <td data-symbol="gammaQ" className={td}>{show(s.gammaQ)}</td>
          <td data-symbol="gammaG" className={td}>{show(s.gammaG)}</td>
          <td data-symbol="Qk" className={td}>{show(s.characteristicQk_kNm)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {showPatternNote && <p className="mt-1 text-[10px] leading-snug text-slate-400 print:text-black">Q<sub>k</sub> 保留特徵輸入；γ<sub>Q</sub> = 0 時本跨活載貢獻為零。 Q<sub>k</sub> is unfactored; zero γ<sub>Q</sub> means no imposed UDL is applied.</p>}
  </section>;
}
