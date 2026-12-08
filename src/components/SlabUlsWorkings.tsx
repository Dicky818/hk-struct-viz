import type { SlabAnalysisResult, SlabInputs, SlabLoadState } from '../types/slab';

const fmt = (n: number, dp = 3) => n.toFixed(dp);
const areaUnit = 'kN/m² (kPa)';

/** Shared drawer/print rendering: all unrounded quantities come from the engine result. */
export function SlabUlsWorkings({ inputs, result }: { inputs: SlabInputs; result: SlabAnalysisResult }) {
  const loads = result.loadWorkings;
  const { current, selfWeightOn: on, selfWeightOff: off, geometry: g } = loads;
  const waffle = inputs.slabType === 'waffle';
  const simple = current.simpleStripMomentKNm !== undefined;
  const rows: { label: string; unit: string; get: (s: SlabLoadState) => number }[] = [
    { label: '計入自重 Included self-weight', unit: areaUnit, get: s => s.selfWeightKPa },
    { label: '特徵恆載 Gk Characteristic dead', unit: areaUnit, get: s => s.gkTotalKPa },
    { label: '特徵活載 Qk Characteristic imposed', unit: areaUnit, get: s => s.qkKPa },
    { label: 'ULS 面荷載 nd Area load', unit: areaUnit, get: s => s.nUlsKPa },
    { label: '1.0 m 分析板帶 wstrip Line load', unit: 'kN/m', get: s => s.stripLineLoadKNPerM },
    { label: 'SLS 面荷載 Gk + Qk Area load', unit: areaUnit, get: s => s.nSlsKPa },
    ...(simple ? [{ label: '簡支跨中 Mstrip Midspan moment', unit: 'kN·m / 1.0 m strip', get: (s: SlabLoadState) => s.simpleStripMomentKNm! }] : []),
  ];
  const sectionClass = 'rounded-lg border border-slate-700 bg-slate-950/50 p-3 space-y-2 print:bg-white print:text-black print:border-slate-300';
  return (
    <article data-testid="slab-uls-workings" className="min-w-0 space-y-3 text-sm text-slate-200 print:text-black">
      <header>
        <h3 className="text-base font-bold text-sky-300 print:text-black">樓板 ULS：面荷載 → 板帶 / Slab ULS: area → strip</h3>
        <p className="mt-1 text-xs text-slate-400 print:text-black">當前輸入 Current inputs · {inputs.slabType} · 自重 Self-weight {inputs.includeSelfWeight ? 'ON' : 'OFF'}</p>
      </header>
      <section className={sectionClass}>
        <h4 className="font-semibold">① 主公式 / Governing formula</h4>
        <p className="font-mono text-base break-words">n<sub>d</sub> = γ<sub>g</sub> G<sub>k</sub> + γ<sub>q</sub> Q<sub>k</sub></p>
        <p className="text-xs text-slate-400 print:text-black">此處 nd 為每平方米面荷載，不是梁的線荷載。 / nd is an area load, not a beam line load.</p>
      </section>
      <section className={sectionClass}>
        <h4 className="font-semibold">② 當前數值 / Current quantities</h4>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[
            ['Gk', current.gkTotalKPa, areaUnit], ['Qk', current.qkKPa, areaUnit],
            ['γg', loads.gammaG, '—'], ['γq', loads.gammaQ, '—'],
            ['nd', current.nUlsKPa, areaUnit], ['bstrip', loads.analyticalStripWidthM, 'm'],
            ['wstrip', current.stripLineLoadKNPerM, 'kN/m'],
          ].map(([name, value, unit]) => <div key={name} className="min-w-0"><dt className="text-xs text-slate-400 print:text-black">{name}</dt><dd className="font-mono break-words">{fmt(Number(value))} {unit}</dd></div>)}
        </dl>
      </section>
      <section className={sectionClass}>
        <h4 className="font-semibold">③ 逐項來源 / Sources and substitution</h4>
        <div className="space-y-2 leading-relaxed break-words">
          <p><strong>輸入 / Inputs:</strong> h = {fmt(inputs.thicknessMm, 0)} mm; SDL = {fmt(inputs.gkFinishesKPa)} {areaUnit}; Qk = {fmt(inputs.qkImposedKPa)} {areaUnit}. 飾面與活載是本案例設定，並非通用樓面預設。 / SDL and Qk are case inputs, not universal floor-use values.</p>
          <p><strong>規範單位重 / Code unit weight:</strong> ρc = {fmt(loads.unitWeightKNPerM3)} kN/m³ — CoP for Dead and Imposed Loads 2011 (2021 Edition), Appendix A, reinforced concrete row, printed p.20 / PDF p.24.</p>
          {waffle ? <>
            <p><strong>幾何推導 / Geometry derivation:</strong> φ = {inputs.waffleDirection === 'two-way' ? '(2 sr bw − bw²) / sr²' : 'bw / sr'} = {fmt(g.ribVolumeFraction, 6)} (—). 雙向相交肋扣除重疊一次。 / Two-way rib overlap is counted once.</p>
            <p>hf = {fmt(g.toppingMm)} mm; hr = {fmt(g.ribDepthMm)} mm; sr = {fmt(g.ribSpacingMm)} mm; bw = {fmt(g.ribWidthMm)} mm.</p>
            <p>teq = [hf + (h − hf) φ] / 1000 = [{fmt(g.toppingMm)} + {fmt(g.ribDepthMm)} × {fmt(g.ribVolumeFraction, 6)}] / 1000 = {fmt(loads.equivalentThicknessM, 6)} m.</p>
            <p className="text-xs">引擎幾何正規化 / Solver normalization: hf = min(h − 20, input hf), hr = max(0, h − hf), sr = max(input bw + 50, input sr), bw = min(sr − 20, input bw). 這是現有模型規則，不是規範原式。 / These are existing model rules, not a numbered code equation.</p>
          </> : <p><strong>量綱換算 / Dimensional conversion:</strong> teq = h / 1000 = {fmt(inputs.thicknessMm, 0)} / 1000 = {fmt(loads.equivalentThicknessM, 6)} m.</p>}
          <p>gSW,geometry = teq × ρc = {fmt(loads.equivalentThicknessM, 6)} m × {fmt(loads.unitWeightKNPerM3)} kN/m³ = {fmt(on.selfWeightKPa)} {areaUnit}.</p>
          <p>gSW,included = {inputs.includeSelfWeight ? `ON → ${fmt(on.selfWeightKPa)}` : 'OFF → 0.000'} {areaUnit}. 關閉只移除荷載，不移除混凝土或改變有效深度。 / OFF removes only the load, not the concrete geometry or effective depth.</p>
          <p>Gk = gSW,included + SDL = {fmt(current.selfWeightKPa)} + {fmt(inputs.gkFinishesKPa)} = {fmt(current.gkTotalKPa)} {areaUnit}.</p>
          <p><strong>荷載係數 / Code factors:</strong> Concrete CoP 2013 (2020 Edition), Cl. 2.3.2.1, Table 2.1, combination 1, adverse dead/imposed: γg = 1.4, γq = 1.6; printed p.11 / PDF p.25. 與 DIL 單位重及以下量綱換算分開。 / Separate from DIL unit weight and dimensional conversion.</p>
          <p>nd = {fmt(loads.gammaG, 1)} × {fmt(current.gkTotalKPa)} + {fmt(loads.gammaQ, 1)} × {fmt(current.qkKPa)} = {fmt(current.nUlsKPa)} {areaUnit}.</p>
          <p className="text-xs"><strong>次級 SLS 組合 / Secondary SLS combination:</strong> nSLS = 1.0 Gk + 1.0 Qk = {fmt(current.gkTotalKPa)} + {fmt(current.qkKPa)} = {fmt(current.nSlsKPa)} {areaUnit}. 此為現有 service gravity 組合，與 ULS 分開。 / Existing service gravity combination, kept separate from ULS.</p>
          <p><strong>分析板帶 / Analytical strip:</strong> wstrip = nd × bstrip = {fmt(current.nUlsKPa)} kN/m² × {fmt(loads.analyticalStripWidthM, 1)} m = {fmt(current.stripLineLoadKNPerM)} kN/m. 數字相同、單位不同；1 kPa = 1 kN/m²。 / Same numeral, different dimensions.</p>
          <p className="text-xs text-amber-300 print:text-black">此 1.0 m 板帶不是整塊板、柱帶／跨中帶的總荷載，亦不是每肋荷載。雙向荷載分配、柱帶寬度及每肋轉換仍須用各自模型。 / This is not a whole-panel, total column/middle-strip or per-rib action; directional distribution and actual strip/rib widths require their own model.</p>
          {simple ? <p>Mstrip = wstrip L² / 8 = {fmt(current.stripLineLoadKNPerM)} × {fmt(Math.max(0.5, inputs.lxM))}² / 8 = {fmt(current.simpleStripMomentKNm!)} kN·m for the 1.0 m strip, i.e. {fmt(current.simpleStripMomentKNm!)} kN·m/m 板寬 / per width. 此為單向純簡支、全跨均布的力學解，不是 Table 6.4 查值。 / Mechanics solution for one-way simple support with full-span UDL, not Table 6.4.</p> : <p className="text-xs">本板型／支承不適用 wL²/8；不在此以簡支式反推或比較彎矩。 / wL²/8 is not applicable to this slab/support; no simple-span moment comparison is made here.</p>}
        </div>
      </section>
      <section className={sectionClass}>
        <h4 className="font-semibold">④ 只切換自重 / Self-weight ON vs OFF only</h4>
        <p className="text-xs text-slate-400 print:text-black">兩欄沿用當前全部輸入；不是固定算例數字，亦不改變啟用工況。Δ = OFF − ON。 / Both columns use live inputs; Δ = OFF − ON. This comparison does not change the active case.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <caption className="sr-only">當前輸入自重開關比較 / Live self-weight comparison</caption>
            <thead><tr>{['量 / Quantity', 'ON', 'OFF', 'Δ / Change', '單位 / Unit'].map(t => <th key={t} scope="col" className="text-left py-2 px-2 border-b border-slate-700 print:border-slate-300">{t}</th>)}</tr></thead>
            <tbody>{rows.map(row => {
              const a = row.get(on), b = row.get(off), delta = b - a;
              return <tr key={row.label}><th scope="row" className="text-left font-normal py-2 px-2 border-b border-slate-800 print:border-slate-200">{row.label}</th><td className="font-mono px-2">{fmt(a)}</td><td className="font-mono px-2">{fmt(b)}</td><td className="font-mono px-2 whitespace-nowrap">{fmt(delta)} {delta === 0 ? '不變 / unchanged' : '改變 / changed'}</td><td className="px-2">{row.unit}</td></tr>;
            })}</tbody>
          </table>
        </div>
        <p>不變 / Unchanged: h = {fmt(inputs.thicknessMm, 0)} mm; dx = {fmt(result.dxMm)} mm; dy = {fmt(result.dyMm)} mm; bstrip = 1.0 m; γg = 1.4; γq = 1.6. 跨度、支承、配筋及材料亦保留。 / Spans, supports, provided steel and materials are retained.</p>
        <p className="text-xs text-amber-300 print:text-black">範圍限制 / Limits: 僅檢查既有重力均布組合 1.4G + 1.6Q，並非所有 ULS 工況包絡。保留帶符號輸入；負荷載不會自動改用有利係數。未另計托板、柱帽或井字板實心頭附加體積。此荷載比較不能宣告整板 PASS；配筋、剪力、沖切及 SLS 仍須獨立檢核。 / Existing gravity UDL combination only, not a full ULS envelope. Signed inputs retain fixed factors, not an automatic beneficial-load envelope. Extra drop, column-head and solid-head volumes are excluded. This load check is not an overall design PASS.</p>
      </section>
    </article>
  );
}
