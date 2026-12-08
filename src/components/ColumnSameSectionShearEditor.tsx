import type { ColumnLoadCase, ColumnLoadCaseResult, ColumnSameSectionShearInput, Language } from '../types/structural';

interface Props {
  lang: Language;
  loadCase: ColumnLoadCase;
  result?: ColumnLoadCaseResult['sameSectionShear'];
  onChange: (value: ColumnSameSectionShearInput) => void;
}

/** No defaults for engineering actions: blank differs from an explicit zero. */
export function ColumnSameSectionShearEditor({ loadCase, result, onChange }: Props) {
  const ss = loadCase.sameSectionShear;
  const update = (patch: Partial<ColumnSameSectionShearInput>) => onChange({ enabled: false, ...ss, ...patch });
  const fields = [
    ['N_kN', 'N', 'kN'], ['Mx_kNm', 'Mx', 'kNm'], ['My_kNm', 'My', 'kNm'],
    ['Vx_kN', 'Vx', 'kN'], ['Vy_kN', 'Vy', 'kN'],
  ] as const;
  return (
    <section className="space-y-2 border-t border-slate-800 pt-2 text-[11px] text-slate-300" aria-label="Additional same-section shear / 附加同截面抗剪">
      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" className="accent-sky-500 mt-0.5" checked={ss?.enabled === true}
          onChange={e => update({ enabled: e.target.checked })} />
        <span>附加同截面抗剪（可選）<br />Additional same-section shear (optional)</span>
      </label>
      {ss?.enabled === true && <>
        <p className="font-semibold">同截面 N–Mx–My 需求紀錄 / Same-section demand record（不計抗彎容量 / flexural capacity NOT CHECKED）</p>
        <p>工況 ID / Case ID: <strong>{loadCase.id}</strong> — {loadCase.name}{!loadCase.enabled && '（停用 / DISABLED）'}</p>
        <div className="grid grid-cols-2 gap-2">
          {(['sectionId', 'sectionLabel'] as const).map(key => <label key={key} className="space-y-1 min-w-0">
            <span>{key === 'sectionId' ? '截面 ID / Section ID' : '截面標籤 / Section label'}</span>
            <input type="text" aria-label={key === 'sectionId' ? 'Section ID / 截面 ID' : 'Section label / 截面標籤'}
              value={ss[key] ?? ''} onChange={e => update({ [key]: e.target.value, verified: false })}
              className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-slate-200" />
          </label>)}
        </div>
        <p>完整及已確認的 N、Mx、My 可作需求紀錄；Vx/Vy 留白不作零，附加抗剪將拒絕不完整五元組。矩形及圓形各用其專用抗剪分支；圓形非共線 V/M 不取受壓增益。 / A complete attested triple is demand evidence only; blank shear inputs cannot produce shear PASS. Rectangular and circular shapes use their own shear branches; circular nonparallel V/M receives no compression credit.</p>
        <p className="text-slate-400 leading-relaxed">輸入此荷載組合於同一截面之已分項 ULS 作用力，不可使用包絡／端部數值。N：正受壓、負受拉。M/V 可有正負號；Vh/M 使用幅值。Mx ↔ Vy（h/Y 平面），My ↔ Vx（b/X 平面）。空白不作零值。包絡檢核仍保留。</p>
        <p className="text-slate-400 leading-relaxed">Enter verified factored ULS actions at ONE section in this load combination, not envelope/end values. N: + compression, − tension. Signed M/V accepted; magnitudes enter Vh/M. Mx ↔ Vy (h/Y plane), My ↔ Vx (b/X plane). No missing value is zero. Envelope checks remain mandatory.</p>
        <label className="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" className="accent-sky-500 mt-0.5" checked={ss.reuseCaseN === true}
            onChange={e => update({ reuseCaseN: e.target.checked, verified: false })} />
          <span>明確選用工況 N 作此截面軸力<br />Explicitly reuse case N at this section: {loadCase.N_kN} kN</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {fields.map(([key, symbol, unit]) => <label key={key} className="space-y-1 min-w-0">
            <span>同截面 / Section {symbol} ({unit})</span>
            <input type="number" step="any" required disabled={key === 'N_kN' && ss.reuseCaseN === true}
              aria-label={`Same-section ${symbol} (${unit}) / 同截面 ${symbol}`}
              value={key === 'N_kN' && ss.reuseCaseN === true ? loadCase.N_kN : ss[key] ?? ''}
              onChange={e => update({ [key]: e.target.value === '' ? null : e.target.valueAsNumber, verified: false })}
              className="w-full rounded bg-slate-900 border border-slate-700 px-1.5 py-1 font-mono text-slate-200 focus:border-sky-400 focus:outline-none disabled:opacity-50" />
          </label>)}
        </div>
        <label className="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" className="accent-sky-500 mt-0.5" checked={ss.verified === true}
            onChange={e => update({ verified: e.target.checked })} />
          <span>我確認全部作用力中已填寫的 N、Mx、My 及任何 V 均屬所列 ID 的同一截面及同一已分項 ULS 組合（按需要包括二階效應）；留白值仍未提供。<br />I verify N, Mx, My, Vx, Vy where supplied belong to the SAME identified section and factored ULS combination (including second-order effects where required). Blank values remain unknown.</span>
        </label>
        {result && <div role={result.status === 'FAIL' ? 'alert' : 'status'} className={`rounded border p-2 ${result.status === 'FAIL' ? 'border-red-500/50 text-red-300' : result.status === 'WARN' ? 'border-amber-500/50 text-amber-300' : 'border-emerald-500/40 text-emerald-300'}`}>
          <strong>附加檢核 / Additional check: {result.status}</strong>
          <p className="mt-1 break-words">{result.validationError ?? '請查看構件專用附加來源卡；本檢核不能覆蓋包絡不合格結果。 / See shape-specific additional provenance cards. This cannot override envelope failure.'}</p>
        </div>}
      </>}
    </section>
  );
}
