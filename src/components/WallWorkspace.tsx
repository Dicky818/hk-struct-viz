import { useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, BookOpen, Layers, RotateCcw, Sliders } from 'lucide-react';
import { analyzeWall, wallStation, type WallInputs, type WallResult, type WallStation } from '../engine/wallSolver';
import { analyzeWallBars } from '../engine/wallDetailing';
import { analyzeWallDesign, DEFAULT_WALL_DESIGN_OPTIONS } from '../engine/wallCapacity';
import { CONCRETE_GRADES, HKCP_BAR_SIZES } from '../engine/hkcpMaterials';
import type { ConcreteGrade, HkBarDia, SteelGrade } from '../types/structural';
import { MathBlock } from './MathBlock';
import { useWallStore, WALL_FIELDS, type WallField } from '../store/useWallStore';
import { WallVisuals } from './WallVisuals';
import { WallDetailing } from './WallDetailing';
import './wallWorkspace.css';

const official = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/';
const code = official + 'CoP_SUC2013e.pdf#page=';
const manual = 'https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=';
const f = (n: number, digits = 3) => Number(n.toFixed(digits)).toLocaleString('en-GB', { useGrouping: false, maximumFractionDigits: digits });
const signed = (n: number) => (n > 0 ? '+' + f(n) : f(n).replace('-', '−'));
const SectionTitle = ({ num, children }: { num: string; children: ReactNode }) => (
  <h3 className="wall-label">
    <span>{num}</span>
    {children}
  </h3>
);
const Cite = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-sky-300 underline underline-offset-2 print:text-black">
    {children}
  </a>
);

function Field({ k, value, change }: { k: WallField; value: number; change: (n: number) => void }) {
  const { label, min, max, step, unit } = WALL_FIELDS[k];
  const [draft, setDraft] = useState<string | null>(null);
  const apply = (raw: string, commit = false) => {
    // A blank is an unfinished edit, not an explicit zero. Do not replace it by 0.
    if (raw.trim() === '' || !/^-?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw)) return;
    const n = Number(raw);
    if (Number.isFinite(n) && n >= min && n <= max) change(n);
    else if (commit && Number.isFinite(n)) change(Math.min(max, Math.max(min, n)));
  };
  return (
    <div className="wall-param space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={'wall-' + k} className="text-slate-300 leading-tight">
          {label}
        </label>
        <div className="flex items-center gap-1 shrink-0">
          <input
            id={'wall-' + k}
            data-testid={'wall-input-' + k}
            type="text"
            inputMode="decimal"
            value={draft ?? (Number.isFinite(value) ? value.toFixed(2) : '')}
            onFocus={(e) => {
              setDraft(Number.isFinite(value) ? value.toFixed(2) : '');
              e.currentTarget.select();
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              apply(e.target.value);
            }}
            onBlur={() => {
              if (draft !== null) apply(draft, true);
              setDraft(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="w-[74px] rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-right font-mono text-xs text-sky-300 focus:border-sky-400 focus:outline-none"
          />
          {unit && <span className="text-[10px] font-mono text-slate-400 min-w-[26px]">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        aria-label={label + ' — 滑桿 Slider'}
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : min}
        disabled={!Number.isFinite(value)}
        onChange={(e) => change(e.currentTarget.valueAsNumber)}
        className="w-full h-1.5 accent-sky-500 cursor-pointer"
      />
    </div>
  );
}

function Sources() {
  return (
    <section className="wall-card wall-sources" aria-label="Wall sources">
      <SectionTitle num="04">規範及手冊 / Sources</SectionTitle>
      <p>
        <strong>守則 / Code.</strong> 屋宇署《Code of Practice for Structural Use of Concrete 2013 (2020 Edition)》及 2022–2024 修訂。
        <Cite href={code + '17'}>Cl. 1.4.4，p.3／PDF 17</Cite> 及 <Cite href={code + '50'}>Cl. 5.2.1.1(e)，p.36／PDF 50</Cite>{' '}
        界定本分析的牆長厚比 L/t &gt; 4。<Cite href={code + '100'}>Cl. 6.2.2.2(d)，p.86／PDF 100</Cite>{' '}
        容許單牆水平作用的面內彎矩用靜力法求取；上列 N、V、M 是平衡推導，並非守則的編號公式。
      </p>
      <p>
        <Cite href={code + '57'}>Cl. 5.3–5.4，p.43／PDF 57</Cite>：實際建築的牆荷載須考慮整體分析、偏心、各牆相互作用及必要二階效應。Building load allocation and second-order stability are outside this isolated-wall model.
      </p>
      <p>
        <strong>自重 / Weight.</strong> 《Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)》
        <Cite href={official + 'DIL2011e.pdf#page=6'}>Cl. 2.2.1.1，p.2／PDF 6</Cite>、
        <Cite href={official + 'DIL2011e.pdf#page=24'}>Appendix A，p.20／PDF 24</Cite>：普通鋼筋混凝土 24.5 kN/m³。γG 為本工況輸入，並非所有側向組合通用；正式組合須核對{' '}
        <Cite href={code + '25'}>Concrete Table 2.1，p.11／PDF 25</Cite>。
      </p>
      <p>
        <strong>手冊 / Worked reference.</strong> 香港房屋委員會網站收錄的{' '}
        <Cite href={manual + '110'}>Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013</Cite>
        （September 2013），§7 Walls，p.106／PDF 110。<Cite href={manual + '112'}>§7.7.1，Worked Example 7.1，p.108／PDF 112</Cite>{' '}
        示範軸力及面內彎矩的截面設計；不是本頁 6 m 算例，也不是本頁的承載力驗證。Secondary guidance; the current BD Code and amendments govern.
      </p>
    </section>
  );
}

export function WallWorkings({ i, r, s }: { i: WallInputs; r: WallResult; s: WallStation }) {
  const a = i.heightM - s.zM;
  const sw = i.includeSelfWeight;
  return (
    <section className="wall-card wall-workings" data-testid="wall-workings">
      <SectionTitle num="02">同一截面的內力 / Section actions</SectionTitle>
      <p className="wall-caption">工況 LC-1 · z = {f(s.zM)} m 自固定底起 / above fixed base · 全牆截面 / full section</p>
      <div className="wall-method" aria-label="Equilibrium method">
        V = P + qa
        <br />
        M = Pa + qa²/2
        <br />
        N = Nₜ + w<sub>d</sub>a
      </div>
      <p className="wall-caption">
        a = H − z；w<sub>d</sub> 只包含已選取的牆身自重。Actions on the cut from the loads above; +N = compression.
      </p>
      <dl className="wall-outputs" data-testid="wall-actions">
        {(
          [
            ['N', s.nKN, 'kN'],
            ['V', s.vKN, 'kN'],
            ['M', s.mKNm, 'kN·m'],
          ] as const
        ).map(([k, v, u]) => (
          <div key={k}>
            <dt>
              {k} <small>{u}</small>
            </dt>
            <dd data-testid={'wall-action-' + k}>{signed(v)}</dd>
          </div>
        ))}
      </dl>
      <h4>逐步代入 / Substitution</h4>
      <ol className="wall-steps">
        <li>
          幾何 / Geometry：A = {f(i.lengthM)} × ({f(i.thicknessMm)}/1000) = <b>{f(r.areaM2)} m²</b>；a = {f(i.heightM)} − {f(s.zM)} = <b>{f(a)} m</b>。
        </li>
        <li>
          每米牆高的自重 / Weight per height：g<sub>k</sub> = 24.5 × {f(r.areaM2)} = <b>{f(r.weightKNm)} kN/m</b>；w<sub>d</sub> ={' '}
          {sw ? `${f(i.gammaG)} × ${f(r.weightKNm)}` : '0（不計 / OFF）'} = <b>{f(sw ? i.gammaG * r.weightKNm : 0)} kN/m</b>。
        </li>
        <li>
          軸力 / Axial：N = ({f(i.topNkN)}) + ({sw ? `${f(i.gammaG)} × ${f(r.weightKNm)}` : '0'}) × {f(a)} = <b>{signed(s.nKN)} kN</b>。
        </li>
        <li>
          剪力 / Shear：V = ({f(i.topHkN)}) + ({f(i.udlKNm)}) × {f(a)} = <b>{signed(s.vKN)} kN</b>。
        </li>
        <li>
          彎矩 / Moment：M = ({f(i.topHkN)}) × {f(a)} + ({f(i.udlKNm)}) × {f(a)}²/2 = <b>{signed(s.mKNm)} kN·m</b>。
        </li>
      </ol>
      <p>
        q 為沿牆高的水平線荷載（kN/m），不是風壓（kN/m²）或每米牆長的作用。P、q、Nₜ 均已分項，不再乘 γG。At the free end, forces are reported just below the applied tip loads.
      </p>
    </section>
  );
}

/** The same engine candidate rows are visible on screen and in the public print report. */
export function WallCheckStations({ r, onStation }: { r: WallResult; onStation: (z: number) => void }) {
  const envelope = r.momentEnvelope;
  if (!r.valid || !envelope) return null;
  const name = { BASE: '底 Base', TOP: '頂下 Top⁻', INTERIOR_V_ZERO: '內部 V=0 / Interior' };
  return (
    <section className="wall-card wall-example" data-testid="wall-moment-candidates">
      <h3>覆核點及控制彎矩 / Candidates and governing moment</h3>
      <div className="wall-method">
        dM/dz = −V；z* = H + P/q (q ≠ 0, 0 &lt; z* &lt; H)
        <br />
        |M|max = max(|Mbase|, |Mtop|, |Minterior|)
      </div>
      <p>
        LC-1：比較底、頂下及有效內部 V=0 截面；並非跨工況包絡或承載力檢查。Analytic candidates, not merely endpoint or plot-grid maxima. Each row uses coexistent full-section N/V/M.
      </p>
      <div className="max-w-full overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>工況／截面 / Case &amp; cut</th>
              <th>N (kN)</th>
              <th>V (kN)</th>
              <th>M (kN·m)</th>
              <th>|M| (kN·m)</th>
            </tr>
          </thead>
          <tbody>
            {envelope.candidates.map((c) => {
              const v = c.station;
              const governs = envelope.governing.includes(c);
              return (
                <tr key={c.kind} data-testid={'wall-candidate-' + c.kind} data-z-m={v.zM} data-governing={governs}>
                  <th>
                    {c.caseId} · {name[c.kind]} · {f(v.zM, 6)} m {governs && <b> · {envelope.allHeights ? '代表 / Representative' : '控制 / Governing'}</b>}
                    <br />
                    <button type="button" className="wall-link print:hidden" onClick={() => onStation(v.zM)}>
                      查看同截面 / Select cut
                    </button>
                  </th>
                  <td>{signed(v.nKN)}</td>
                  <td>{signed(v.vKN)}</td>
                  <td>{signed(v.mKNm)}</td>
                  <td>{f(Math.abs(v.mKNm), 6)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p data-testid="wall-governing-summary">
        <b>|M|max = {f(envelope.maxAbsMomentKNm, 6)} kN·m</b> · LC-1 ·{' '}
        {envelope.allHeights
          ? 'P=q=0：所有高度 M=0，並無唯一控制截面。/ All heights have M=0; no unique governing cut.'
          : envelope.governing.map((c) => `${name[c.kind]} z=${f(c.station.zM, 6)} m; signed M=${signed(c.station.mKNm)} kN·m`).join('；')}
        {!envelope.allHeights && envelope.governing.length > 1 && ' · 並列控制 / Tied governing cuts'}
      </p>
      <p className="wall-caption">
        先用幾何及同工況荷載求作用，再比較未取整候選。並列僅容許浮點捨入誤差（32ε × |M|max），不按顯示小數判定。自重只改 N，不改 V/M 或控制高度。/ Derived equilibrium under Cl. 6.2.2.2(d), not a numbered CoP equation; no whole-wall PASS.
      </p>
    </section>
  );
}

export function WallWorkspace({ store: externalStore, version, sha }: { store?: ReturnType<typeof useWallStore.getState>; version: string; sha: string }) {
  const hookedStore = useWallStore();
  const store = externalStore ?? hookedStore;
  const i = store.inputs;
  const designOptions = store.designOptions ?? DEFAULT_WALL_DESIGN_OPTIONS;
  const r = useMemo(() => analyzeWall(i), [i]);
  const s = useMemo(() => (!store.error && r.valid ? wallStation(i, store.stationM) : null), [i, r.valid, store.stationM, store.error]);
  const barsResult = useMemo(() => analyzeWallBars(i, store.bars), [i, store.bars]);
  const capResult = useMemo(() => analyzeWallDesign(i, store.bars, designOptions), [i, store.bars, designOptions]);

  if (store.error) {
    return (
      <main className="wall-workspace flex-1 p-5" data-testid="wall-workspace">
        <div role="alert" className="wall-card max-w-2xl mx-auto">
          <h2 className="text-base font-bold text-amber-300">牆分析已停止 / Wall analysis blocked</h2>
          <p className="mt-2 text-sm text-slate-300">{store.error}</p>
          <button type="button" className="wall-link mt-3 print:hidden" onClick={store.reset}>
            載入標準牆算例 / Load worked example
          </button>
        </div>
      </main>
    );
  }

  const envelope = r.momentEnvelope;
  const ltRatio = r.geometryCheck.lengthThicknessRatio;
  const governingZ = envelope?.governing[0]?.station.zM;

  return (
    <main
      className="wall-workspace flex-1 grid grid-cols-1 lg:grid-cols-[325px_1fr_360px] xl:grid-cols-[345px_1fr_400px] min-h-0 print:block"
      data-testid="wall-workspace"
    >
      {/* Left Pane: Wall Parametric Sidebar (identical shell to Beam/Column/Slab) */}
      <div className="lg:h-full lg:min-h-0 lg:overflow-hidden print:hidden">
        <aside
          id="wall-parameters"
          className="wall-inputs flex flex-col h-full bg-slate-900/60 border-r border-slate-800 overflow-y-auto p-3 space-y-4"
          aria-label="Wall inputs"
        >
          {/* Presets & Quick Actions */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                結構牆預設 · RC Wall W–01
              </div>
              <button
                type="button"
                onClick={store.reset}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10.5px] font-medium text-slate-300 hover:border-sky-500 hover:text-sky-200"
              >
                <RotateCcw className="h-3 w-3" /> 重設 Reset
              </button>
            </div>
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-2 text-[11px] text-slate-200 space-y-1">
              <div className="font-semibold text-sky-200">實心矩形懸臂剪力牆 · Solid Cantilever Wall</div>
              <div className="text-[10px] text-slate-400 leading-snug">
                底固頂自由 · 牆平面內一階靜力分析 · First-order in-plane equilibrium (LC-1)
              </div>
              <a className="wall-link inline-block pt-0.5 text-[10.5px]" href="?example=wall-cantilever">
                開啟 6 m 標準算例 / Open 6 m worked example →
              </a>
            </div>
          </section>

          {/* Geometry */}
          <section className="space-y-2.5 border-t border-slate-800 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              牆身幾何 · Wall Geometry
            </div>
            {(['heightM', 'lengthM', 'thicknessMm'] as const).map((k) => (
              <Field key={k} k={k} value={i[k]} change={(n) => store.update(k, n)} />
            ))}
            <div className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[10.5px]">
              <span className="text-slate-400">牆長厚比 L/t (Cl. 5.2.1.1(e))</span>
              <span className={`font-mono font-bold ${ltRatio !== null && ltRatio > 4 ? 'text-emerald-300' : 'text-amber-300'}`}>
                {ltRatio !== null ? ltRatio.toFixed(2) : '—'} {ltRatio !== null && ltRatio > 4 ? '> 4' : '≤ 4'}
              </span>
            </div>
          </section>

          {/* Allocated Actions */}
          <section className="space-y-2.5 border-t border-slate-800 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              設計作用 · Allocated Actions (LC-1)
            </div>
            {(['topHkN', 'udlKNm', 'topNkN'] as const).map((k) => (
              <Field key={k} k={k} value={i[k]} change={(n) => store.update(k, n)} />
            ))}
            <p className="text-[10px] leading-relaxed text-slate-400">
              正水平力沿牆長 +X，正軸力為壓。只輸入一組已分項的同工況作用。One factored case; not a wind-pressure generator or envelope.
            </p>
          </section>

          {/* Self-weight */}
          <section className="space-y-2.5 border-t border-slate-800 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Sliders className="h-3.5 w-3.5 text-sky-400" />
              牆身自重 · Self-Weight (24.5 kN/m³)
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                data-testid="wall-self-weight"
                checked={i.includeSelfWeight}
                onChange={(e) => store.update('includeSelfWeight', e.target.checked)}
                className="accent-sky-500 h-4 w-4"
              />
              計入牆身自重 / Include self-weight
            </label>
            <Field k="gammaG" value={i.gammaG} change={(n) => store.update('gammaG', n)} />
            <p className="text-[10px] leading-relaxed text-slate-400">
              頂部軸力不得重複包含此牆身自重。Do not double-count wall weight in the tip load.
            </p>
          </section>

          {/* HKCP-2020 Cl. 6.2.2 Capacity & Slenderness Parameters */}
          {typeof store.updateDesignOption === 'function' && (
            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Sliders className="h-3.5 w-3.5" />
                承載力與水平筋 · Cl. 6.2.2 &amp; 9.6.3
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">混凝土 fcu</span>
                  <select
                    value={designOptions.fcu}
                    onChange={(e) => store.updateDesignOption('fcu', Number(e.target.value) as ConcreteGrade)}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                  >
                    {CONCRETE_GRADES.map((g) => (
                      <option key={g} value={g}>C{g}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">鋼筋等級 fy</span>
                  <select
                    value={designOptions.steelGrade}
                    onChange={(e) => store.updateDesignOption('steelGrade', e.target.value as SteelGrade)}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                  >
                    <option value="500B">Grade 500B</option>
                    <option value="500C">Grade 500C</option>
                    <option value="250">Grade 250</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">側向支撐 Bracing</span>
                  <select
                    value={designOptions.braced ? 'braced' : 'unbraced'}
                    onChange={(e) => store.updateDesignOption('braced', e.target.value === 'braced')}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-sky-200"
                  >
                    <option value="braced">有支撐 Braced</option>
                    <option value="unbraced">無支撐 Unbraced</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">有效高度係數 β</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.75}
                    max={2.2}
                    value={designOptions.effectiveHeightBeta}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0.5 && v <= 2.5) store.updateDesignOption('effectiveHeightBeta', v);
                    }}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-300"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">水平筋直徑 (兩面)</span>
                  <select
                    value={designOptions.horizontalDiaMm}
                    onChange={(e) => store.updateDesignOption('horizontalDiaMm', Number(e.target.value) as HkBarDia)}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-200"
                  >
                    {HKCP_BAR_SIZES.filter((d) => d >= 8 && d <= 25).map((d) => (
                      <option key={d} value={d}>T{d}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">水平筋間距 s_h (mm)</span>
                  <input
                    type="number"
                    step={25}
                    min={75}
                    max={400}
                    value={designOptions.horizontalSpacingMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 50 && v <= 500) store.updateDesignOption('horizontalSpacingMm', v);
                    }}
                    className="w-full rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-mono text-sky-300"
                  />
                </label>
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Center Pane: KPI Strip + 3D/SVG Wall Model + Synchronized BMD/SFD/AFD + Candidates Table */}
      <section
        id="wall-body"
        className="wall-center flex flex-col gap-2.5 p-3 lg:h-full lg:min-h-0 lg:overflow-y-auto min-w-0 print:block print:h-auto print:overflow-visible print:p-0"
      >
        {/* Print-only A4 Header */}
        <header className="wall-head hidden print:flex">
          <div>
            <div className="wall-kicker">RC WALL &nbsp;/&nbsp; W–01</div>
            <h2>
              結構牆 <span>Structural wall</span>
            </h2>
            <p>實心矩形・底固頂自由・牆平面內 / Solid rectangular cantilever · in-plane</p>
          </div>
          <div className="wall-head-actions">
            <div className="wall-tag">一階分析 / First order</div>
            <span>
              HKStructViz v{version} · {sha}
            </span>
          </div>
        </header>

        {/* Mobile Quick-Jump Nav */}
        <nav
          className="wall-jumps flex flex-wrap gap-1.5 lg:hidden print:hidden"
          aria-label="牆工作區導覽 / Wall workspace navigation"
        >
          <a
            href="#wall-parameters"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('wall-parameters')?.scrollIntoView();
            }}
          >
            01 輸入 / Inputs
          </a>
          <a
            href="#wall-body"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('wall-body')?.scrollIntoView();
            }}
          >
            02 模型及內力 / Actions
          </a>
          <a
            href="#wall-provenance"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('wall-provenance')?.scrollIntoView();
            }}
          >
            03 公式及豎筋 / Provenance &amp; Bars
          </a>
        </nav>

        {!s || !r.base || !r.top ? (
          <section className="wall-card wall-stop" role="alert" data-testid="wall-blocked">
            <h3 className="text-sm font-bold text-amber-200 print:text-black">不適用 / Analysis blocked</h3>
            <p className="mt-1">
              本模組要求牆長／厚度比大於 4（等於 4 亦不作牆身分析）。請修正輸入。/ Check wall classification and inputs.
            </p>
            <p className="font-mono text-xs">L/t = {r.geometryCheck.lengthThicknessRatio ?? '—'}</p>
            {r.errors.map((e) => (
              <p key={e}>{e}</p>
            ))}
            <Cite href={code + '50'}>Cl. 5.2.1.1(e) p.36／PDF 50</Cite>
          </section>
        ) : (
          <>
            <div className="wall-print-geometry hidden print:block">
              LC-1 · H={i.heightM} m · L={i.lengthM} m · t={i.thicknessMm} mm · P={i.topHkN} kN · q={i.udlKNm} kN/m · Nₜ={i.topNkN} kN · self-weight{' '}
              {i.includeSelfWeight ? 'ON' : 'OFF'} · γG={i.gammaG}
            </div>

            {/* 4-Card KPI Strip (matching Beam / Column / Slab) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 print:hidden">
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">控制彎矩 Gov. |M|max (LC-1)</div>
                <div className="font-mono text-sm font-bold text-rose-300">
                  {envelope ? `${f(envelope.maxAbsMomentKNm, 2)} kN·m` : '—'}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  {governingZ !== undefined ? `z = ${f(governingZ, 2)} m` : 'All heights'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">切面彎矩 Cut M (z={f(s.zM, 2)}m)</div>
                <div className="font-mono text-sm font-bold text-sky-300">{signed(s.mKNm)} kN·m</div>
                <div className="text-[10px] font-mono text-slate-500">a = H−z = {f(i.heightM - s.zM, 2)} m</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">切面剪力 / 軸力 Cut V · N</div>
                <div className="font-mono text-xs sm:text-sm font-bold text-emerald-300">
                  V {signed(s.vKN)} · N {signed(s.nKN)} kN
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  自重 {i.includeSelfWeight ? `${f(i.gammaG * r.weightKNm, 1)} kN/m` : 'OFF'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">牆長厚比與豎筋 L/t · ρv</div>
                <div
                  className={`font-mono text-xs sm:text-sm font-bold ${
                    barsResult.localStatus === 'NOT_SATISFIED' ? 'text-rose-300' : 'text-sky-300'
                  }`}
                >
                  L/t {ltRatio !== null ? ltRatio.toFixed(1) : '—'} · {barsResult.rhoPct !== null ? `${barsResult.rhoPct.toFixed(2)}%` : '—'}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  {barsResult.providedMm2PerM !== null ? `As,v ${barsResult.providedMm2PerM.toFixed(0)} mm²/m` : 'Cl. 9.6.2'}
                </div>
              </div>
            </div>

            <WallVisuals inputs={i} result={r} station={s} onStation={store.setStation} />
            <WallVisuals inputs={i} result={r} station={s} onStation={store.setStation} bars={store.bars} designOptions={designOptions} />
            <WallCheckStations r={r} onStation={store.setStation} />

            {/* Phase 2: Multi-Load-Case Capacity Envelope Summary (HKCP-2020 Cl. 6.2.2) */}
            {capResult.valid && (
              <section className="wall-card space-y-2" data-testid="wall-capacity-envelope">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-100">
                    多工況牆體承載力包絡 · HKCP-2020 Cl. 6.2.2 Multi-Case Capacity Envelope
                  </h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                      capResult.overallStatus === 'FAIL'
                        ? 'bg-red-500/20 text-red-300 border-red-500/40'
                        : capResult.overallStatus === 'WARN'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    CAPACITY: {capResult.overallStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">長細比 le/t (Table 6.15)</div>
                    <div className="font-mono font-bold text-sky-300">
                      {capResult.slendernessRatio.toFixed(1)} / {capResult.slendernessLimit} ({capResult.isSlender ? 'Slender' : 'Stocky'})
                    </div>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">面內壓彎 M_Ed/Mu(N)</div>
                    <div className={`font-mono font-bold ${capResult.governingFlexureCase?.flexureStatus === 'FAIL' ? 'text-red-400' : 'text-emerald-300'}`}>
                      {capResult.governingFlexureCase ? `${(capResult.governingFlexureCase.flexureUtilization * 100).toFixed(1)}% (${capResult.governingFlexureCase.caseId})` : '—'}
                    </div>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">面內抗剪 v / v_cap</div>
                    <div className={`font-mono font-bold ${capResult.governingShearCase?.shearStatus === 'FAIL' ? 'text-red-400' : 'text-emerald-300'}`}>
                      {capResult.governingShearCase ? `${capResult.governingShearCase.shearStressMPa.toFixed(2)} / ${capResult.governingShearCase.vCapWithLinksMPa.toFixed(2)} MPa` : '—'}
                    </div>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">延性軸壓比 Ncr (Eq. 9.8)</div>
                    <div className={`font-mono font-bold ${capResult.ncrStatus === 'FAIL' ? 'text-red-400' : capResult.boundaryElementRequired ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {capResult.ncrGravityRatio.toFixed(3)} / 0.75 {capResult.boundaryElementRequired ? '(BE)' : ''}
                    </div>
                  </div>
                </div>
                <div className="max-w-full overflow-x-auto">
                  <table>
                    <thead>
                      <tr>
                        <th>工況 Case</th>
                        <th>|M|max (kNm)</th>
                        <th>Mu(N) (kNm)</th>
                        <th>v / v_cap (MPa)</th>
                        <th>OOP Util</th>
                        <th>判定 Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {capResult.cases.map((c) => (
                        <tr key={c.caseId}>
                          <td>{c.label}</td>
                          <td className="font-mono">{c.maxAbsMomentKNm.toFixed(1)}</td>
                          <td className="font-mono">{c.inPlaneMomentCapacityKNm.toFixed(1)}</td>
                          <td className="font-mono">{c.shearStressMPa.toFixed(2)} / {c.vCapWithLinksMPa.toFixed(2)}</td>
                          <td className="font-mono">{(c.oopUtilization * 100).toFixed(1)}%</td>
                          <td className="font-mono font-bold">{c.overallStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </section>

      {/* Right Pane: HK BD CoP Provenance, Workings, Unit-Strip Vertical Bars & Sources */}
      <div
        id="wall-provenance"
        className="lg:h-full lg:min-h-0 lg:overflow-hidden print:block print:h-auto print:overflow-visible"
      >
        <div className="wall-drawer flex flex-col h-full bg-slate-900/60 border-l border-slate-800 overflow-hidden print:block print:h-auto print:bg-white print:border-0">
          {/* Drawer Header (matches CopDrawer.tsx) */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-2 print:hidden">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-100 leading-tight truncate">
                  屋宇署 CoP 公式溯源 · Wall Provenance
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  HKCP-2020 Cl. 5.2.1.1(e) · 6.2.2.2(d) · 9.6
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shrink-0 border ${
                !r.valid
                  ? 'bg-red-500/20 text-red-300 border-red-500/40'
                  : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
              }`}
            >
              {r.valid ? 'FIRST ORDER' : 'BLOCKED'}
            </span>
          </div>

          {/* Scope / Model Boundary Banner (matches CopDrawer Warnings Banner) */}
          <div className="wall-scope p-2.5 border-b border-slate-800 bg-amber-950/30">
            <div className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5 print:hidden" />
              <div className="min-w-0 break-words">
                <b>分析範圍 / Scope：</b>
                已涵蓋懸臂內力包絡、Cl. 6.2.2 短／長細軸壓、24 層面內 N–M 應變相容、面內抗剪（Table 6.3）及 Cl. 9.6 / 9.9.3.1 配筋與軸壓比；牆端邊界構件約束、面外雙向彎曲及非線性二階效應仍屬 <b>NOT ASSESSED</b>（無整體放行結論 / No global PASS）。
              </div>
            </div>
          </div>

          {/* Scrollable Workings + Detailing + Sources */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 print:overflow-visible print:p-0">
            {s && r.base && r.top && <WallWorkings i={i} r={r} s={s} />}

            <div id="wall-bars" className="wall-card">
              <SectionTitle num="03">每米牆帶 / Unit strip</SectionTitle>
              {!r.valid && (
                <p data-testid="wall-independent-detailing">
                  分析不可用不等於局部配筋不可用；以下獨立採用 Cl.9.6.1 的 L/t ≥ 4 門檻及有效配筋輸入，不引用失效或凍結的 N/V/M／承載力。/ Local detailing has its own input and scope gate, not the action-analysis gate.
                </p>
              )}
              <WallDetailing wall={i} bars={store.bars} onChange={store.setBars} />
            </div>

            {capResult.valid && capResult.steps.length > 0 && (
              <section className="wall-card space-y-2" data-testid="wall-capacity-steps">
                <SectionTitle num="03B">承載力與抗剪溯源 / Cl. 6.2.2 Capacity Steps</SectionTitle>
                <div className="space-y-2">
                  {capResult.steps.map((st) => (
                    <div key={st.stepId} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-100">{st.title} · {st.titleEn}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${st.status === 'FAIL' ? 'bg-red-500/20 text-red-300' : st.status === 'WARN' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {st.status}
                        </span>
                      </div>
                      <div className="overflow-x-auto text-[11px]"><MathBlock latex={st.formulaLatex} /></div>
                      <div className="overflow-x-auto text-[10.5px] text-sky-300"><MathBlock latex={st.substitutionLatex} /></div>
                      <p className="text-[10px] text-slate-400">
                        {st.copSource.clause} (p.{st.sourcePages?.join(', ') ?? '—'} / PDF p.{st.copSource.pdfPage}) — {st.note}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <Sources />
          </div>
        </div>
      </div>
    </main>
  );
}
