import type { ColumnActionSet, ColumnAnalysisResult, ColumnInputs, ColumnLoadCaseResult } from '../types/structural';

const CODE = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';
const signed = (v: number | null | undefined) => typeof v === 'number' && Number.isFinite(v)
  ? `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 6, useGrouping: false })}`
  : '未提供 / Unknown';
const number = (v: number) => Number.isFinite(v) ? v.toFixed(4) : 'Unavailable';

function ActionValues({ action: a }: { action: ColumnActionSet }) {
  return <div data-case-id={a.caseId} data-section-id={a.sectionId} data-action-state={a.state} className={`mt-2 rounded-lg border border-slate-700 p-2 ${a.caseEnabled ? '' : 'opacity-60'}`}>
    <div className="flex flex-wrap items-baseline justify-between gap-1">
      <strong>{a.sectionId || '缺少截面 ID / Missing station ID'} — {a.sectionLabel}</strong>
      <span className="rounded bg-slate-800 px-1.5 text-[10px] font-bold print:bg-white">{a.state}</span>
    </div>
    <div className="grid grid-cols-3 gap-2 mt-2 font-mono">
      {([['N', a.N_kN, 'kN'], ['Mx', a.Mx_kNm, 'kNm'], ['My', a.My_kNm, 'kNm']] as const).map(([symbol, value, unit]) => <div key={symbol} className="min-w-0 break-words"><span className="block text-[10px] text-slate-400 print:text-black">{symbol} ({unit})</span><strong className="text-sm">{signed(value)}</strong></div>)}
    </div>
    {a.missing.length > 0 && <p className="mt-1 text-amber-300 print:text-black">缺少 / Missing: {a.missing.join(', ')}</p>}
    <p className="mt-1 text-[11px] text-slate-400 print:text-black">{a.state === 'VERIFIED' ? '工程師確認，非獨立認證 / Engineer-attested, not independently validated.' : a.state === 'MODELLED' ? '端部配對＋均勻 N 模型，未核實真實同時性 / Paired end inputs + uniform N, not verified coincidence.' : a.state === 'DISABLED' ? '停用，不參與啟用包絡 / Disabled, excluded from enabled envelope.' : '未核實／不完整；空白不是零 / Unverified or incomplete; blank is not zero.'}</p>
  </div>;
}

/** Shared drawer/print component. Every action number comes from an engine snapshot. */
export function ColumnActionWorkings({ inputs, result, print = false }: { inputs: ColumnInputs; result: ColumnAnalysisResult; print?: boolean }) {
  const active = result.activeCaseResult;
  const enabled = result.caseResults.filter(c => c.enabled);
  const governing = enabled.length ? result.governingCaseResult : undefined;
  const actionCards = (cr: ColumnLoadCaseResult) => cr.actionSets?.length
    ? [...cr.actionSets].sort((a, b) => Number(b.origin === 'engineer-section-input') - Number(a.origin === 'engineer-section-input')).map((a, i) => <ActionValues key={i} action={a} />)
    : <p>無作用快照 / No signed-action snapshot; do not infer real section actions from design extrema.</p>;
  const designValues = (cr: ColumnLoadCaseResult) => <div className="mt-2 space-y-1">
    <div className="grid grid-cols-3 gap-2 font-mono">
      {([['N', cr.N_kN, 'kN'], ['Mdx', cr.Mdx_kNm, 'kNm'], ['Mdy', cr.Mdy_kNm, 'kNm']] as const).map(([s, v, u]) => <div key={s} className="min-w-0 break-words"><span className="block text-[10px] text-slate-400 print:text-black">{s} ({u})</span><strong>{signed(v)}</strong></div>)}
    </div>
    <p>引擎輸出 / Actual engine outputs: Mi,x/y={number(cr.MiX_kNm)} / {number(cr.MiY_kNm)} kNm; Madd,x/y={number(cr.MaddX_kNm)} / {number(cr.MaddY_kNm)} kNm; emin,x/y={number(cr.eminX_mm)} / {number(cr.eminY_mm)} mm。</p>
    <p>模型容量 / Model resistance at case N and design-demand ray: Mux={signed(cr.MuxCapAtN_kNm)}, Muy={signed(cr.MuyCapAtN_kNm)} kNm; |Md|={number(cr.Mres_kNm)}, |Mu|={number(cr.MresCapAtN_kNm)} kNm; numerical DCR={number(cr.dcrExact)}。</p>
    <p>附加同截面抗剪 / Additional same-section shear: {inputs.shape !== 'rectangular' ? 'NOT IMPLEMENTED for circular optional inputs / 圓形附加抗剪未支援' : cr.sameSectionShear ? `${cr.sameSectionShear.status}: ${cr.sameSectionShear.validationError ?? 'Shear only; envelope checks retained / 只屬抗剪，包絡檢核保留'}` : 'NOT REQUESTED / 未啟用'}。</p>
  </div>;
  return <section data-testid="column-action-workings" data-step-id="col.exact.biaxial" aria-label="Column signed action workings / 柱帶符號作用驗算" className="min-w-0 space-y-4 rounded-xl border border-sky-500/30 bg-slate-950/40 p-3 text-xs leading-relaxed text-slate-200 print:bg-white print:text-black">
    <header>
      <h3 className="text-sm font-bold text-sky-300 print:text-black">柱 N–Mx–My / Column signed actions</h3>
      <p>目前 / Active: <strong>{active.caseId} — {active.caseName}</strong>{!active.enabled && '（停用 / DISABLED）'}</p>
      <p>啟用工況數值 DCR 控制 / Enabled model-DCR controlling case: <strong>{governing ? `${governing.caseId} — ${governing.caseName}` : '無啟用工況 / NONE'}</strong></p>
    </header>
    <div>
      <h4 className="font-semibold">① 同截面需求 / Same-section demand</h4>
      {actionCards(active)}
      <p className="mt-2 text-amber-300 print:text-black">同截面抗彎容量：未檢核 / Same-section flexural capacity: NOT CHECKED. 已確認三元組或抗剪 PASS ≠ 抗彎／整柱 PASS。/ Attested demand or shear PASS is not flexural acceptance.</p>
      {result.caseResults.filter(cr => cr.caseId !== active.caseId).map(cr => <details key={cr.caseId} open={print || undefined} className="mt-2"><summary className="cursor-pointer font-semibold">其他工況 / Other case: {cr.caseId} — {cr.caseName} {cr.enabled ? 'ENABLED' : 'DISABLED'}</summary>{actionCards(cr)}</details>)}
    </div>
    <div>
      <h4 className="font-semibold">② 現有求解器設計需求 / Existing solver design demand</h4>
      <p className="text-amber-300 print:text-black">Mdx/Mdy 每軸獨立取端部／二階候選及最小偏心距控制，可能在不同位置；不是 REAL 已核實同截面作用組。/ Independent axis-wise end/second-order design maxima may be noncoincident; NOT a verified real section tuple.</p>
      <strong>{active.caseId} — {active.caseName} {active.enabled ? 'ENABLED' : 'DISABLED'}</strong>
      {designValues(active)}
      {result.caseResults.filter(cr => cr.caseId !== active.caseId).map(cr => <details key={cr.caseId} open={print || undefined} className="mt-2"><summary className="cursor-pointer font-semibold">{cr.caseId} — {cr.caseName} {cr.enabled ? 'ENABLED' : 'DISABLED'} · DCR={number(cr.dcrExact)}</summary>{designValues(cr)}</details>)}
      <p className="mt-2">切換目前工況不更改啟用工況包絡；控制工況依數值 DCR，不代表抗剪／配筋的控制工況。超出軸力模型端點時 DCR 為超載旗標，並非一般彎矩比。/ Selection retains the enabled-case envelope. Model-DCR control is not shear/detailing control. Outside model axial endpoints DCR is an overload flag, not an ordinary moment ratio.</p>
    </div>
    <details open>
      <summary className="cursor-pointer font-semibold">③ 單位、軸與輸入來源 / Units, axes & input evidence</summary>
      <p>局部軸 / Local axes: x ↔ b={inputs.shape === 'rectangular' ? inputs.widthMm : inputs.diameterMm} mm; y ↔ h={inputs.shape === 'rectangular' ? inputs.depthMm : inputs.diameterMm} mm。N：正壓／負拉 / + compression, − tension; Mx=ΣFy，My=ΣFx（截面合力約定，不是所有外部軟件的約定 / section-force convention, not universal）。Mx ↔ Vy；My ↔ Vx。</p>
      <p>工況／截面身份、尺寸、配筋、材料級別與帶符號作用均為工程師輸入，不是 CoP 容量式。作用已分項，不再次乘荷載係數。kN → N ×1000；kNm → Nmm ×10⁶；mm → m ÷1000。/ Engineer inputs, already-factored ULS actions; no repeated load factor.</p>
      <p>TOP/BOTTOM 是固定物理端部 ID；N 假設均勻。端部配對不證明全域極值匯入的同時性。真實截面請在工況編輯器填寫持久截面 ID、N/Mx/My 並確認來源。/ Fixed end station IDs and uniform N are model assumptions, not evidence of coincident imported global extrema. Attest a durable identified real section separately.</p>
      <p>完整已確認的 N/Mx/My 是需求紀錄；Vx/Vy 可以留白，但附加抗剪須五個有限作用值，空白不作零。圓形可記錄同截面需求，附加抗剪只支援矩形。/ A verified triple is demand evidence only; incomplete shear inputs cannot produce shear PASS. Circular demand records are supported, optional shear is rectangular-only.</p>
    </details>
    <details open={print || undefined}>
      <summary className="cursor-pointer font-semibold">獨立教學合力算例 / Independent teaching example</summary>
      <p>不是從目前編輯輸入反推，也不是現場／容量認證。400×600 mm 柱，LC-A/S1：已分項壓力 600、400 kN，位置 (x,y)=(+0.05,−0.12)、(+0.08,+0.04) m。N=600+400=+1000 kN；Mx=600(−0.12)+400(+0.04)=−56 kNm；My=600(+0.05)+400(+0.08)=+62 kNm。只鏡像 x 偏心，My→−62，N/Mx 不變。不再施加荷載係數。/ Illustrative resultant arithmetic only, not a reconstruction of edited inputs or a capacity prediction.</p>
    </details>
    <details open={print || undefined}>
      <summary className="cursor-pointer font-semibold">④ CoP 原始來源 vs 數值模型 / Code sources vs numerical model</summary>
      <p><strong>CoP:</strong> <a className="underline" href={`${CODE}#page=97`} target="_blank" rel="noreferrer">Cl.6.2.1.4(a), printed p.83 / PDF p.97</a> 引用 <a className="underline" href={`${CODE}#page=59`} target="_blank" rel="noreferrer">Cl.6.1.2.4(a)(i)–(iv), pp.45–46 / PDF pp.59–60</a> 的平截面、忽略混凝土拉力及可選 Fig.6.1 應力塊；<a className="underline" href={`${CODE}#page=35`} target="_blank" rel="noreferrer">Cl.3.2.4 / Fig.3.9, p.21 / PDF p.35</a>：Es=200000 MPa，鋼筋 γm=1.15。Fig.6.1：fcd=0.67fcu/1.5={number(0.67 * inputs.fcu / 1.5)} MPa，λ={result.stressBlockFactor}，εcu={result.eps_cu}；fy/1.15={number(result.effectiveFy / 1.15)} MPa。</p>
      <p><a className="underline" href={`${CODE}#page=92`} target="_blank" rel="noreferrer">Cl.6.2.1.2(d), p.78 / PDF p.92</a> 最小偏心距；<a className="underline" href={`${CODE}#page=93`} target="_blank" rel="noreferrer">Eq.6.48–6.53, pp.78–79 / PDF pp.92–93</a> 長細附加彎矩。<a className="underline" href={`${CODE}#page=97`} target="_blank" rel="noreferrer">Eq.6.57–6.58 / Table6.14, pp.83–84 / PDF pp.97–98</a> 是對稱配筋矩形柱的簡化選項，不是數值互制方程，不適用圓形；程式簡化法之單軸容量亦取自數值模型。</p>
      <p><strong>數值演算法 / Numerical algorithm:</strong> N=fcd Ablock+Σ(fs−fcd I)As；(Mx,My)=ΣF(y,x)。多邊形裁切、鋼筋點應變相容與置換混凝土扣除；固定 N 深度二分法，再沿需求射線取樣／局部角度細化。這不是 p.83 的 CoP 原式，也不是 Fig.3.8 非線性纖維分析。</p>
      <p><strong>模型限制 / Model limits:</strong> 圓形等面積48邊形；曲面20軸力環×32角；活動設計工況72角／其他工況36角。鋼筋中心穿越應力塊邊界會有離散跳變；沒有全面收斂／唯一性證明、圍束增強或獨立非線性二階整柱分析。此輪未新增同截面抗彎容量，不推造容量。/ No general convergence or uniqueness proof, confinement enhancement or independent nonlinear member analysis; no fabricated section capacity.</p>
      <p>Concrete CoP 2013 (2020 Edition)；既有審核確認 2022/2023/2024 修訂未更改上述互制材料模型。/ Existing model audit verified these constitutive clauses remain unchanged by the amendments.</p>
    </details>
  </section>;
}
