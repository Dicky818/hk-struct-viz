import { useMemo, useState, type ReactNode } from 'react';
import { analyzeWall, wallStation, type WallInputs, type WallResult, type WallStation } from '../engine/wallSolver';
import { useWallStore, WALL_FIELDS, type WallField } from '../store/useWallStore';
import { WallVisuals } from './WallVisuals';
import { WallDetailing } from './WallDetailing';
import './wallWorkspace.css';

const official = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/';
const code = official + 'CoP_SUC2013e.pdf#page=';
const manual = 'https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=';
const f = (n: number, digits = 3) => Number(n.toFixed(digits)).toLocaleString('en-GB',{useGrouping:false,maximumFractionDigits:digits});
const signed = (n: number) => n > 0 ? '+' + f(n) : f(n).replace('-', '−');
const SectionTitle = ({num,children}:{num:string;children:ReactNode}) => <h3 className="wall-label"><span>{num}</span>{children}</h3>;
const Cite = ({href, children}:{href:string;children:ReactNode}) => <a href={href} target="_blank" rel="noreferrer" className="text-sky-300 underline underline-offset-2 print:text-black">{children}</a>;

function Field({k,value,change}:{k:WallField;value:number;change:(n:number)=>void}) {
  const {label,min,max,step,unit}=WALL_FIELDS[k];
  const [draft,setDraft]=useState<string|null>(null);
  const apply=(raw:string,commit=false)=>{
    // A blank is an unfinished edit, not an explicit zero. Do not replace it by 0.
    if (raw.trim()==='' || !/^-?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw)) return;
    const n=Number(raw); if (Number.isFinite(n) && n>=min && n<=max) change(n);
    else if(commit && Number.isFinite(n)) change(Math.min(max,Math.max(min,n)));
  };
  return <div className="wall-param"><label htmlFor={'wall-'+k}>{label} <small>{unit}</small></label>
    <input id={'wall-'+k} data-testid={'wall-input-'+k} type="text" inputMode="decimal" value={draft ?? (Number.isFinite(value) ? value.toFixed(2) : '')} onFocus={e=>{setDraft(Number.isFinite(value) ? value.toFixed(2) : '');e.currentTarget.select();}} onChange={e=>{setDraft(e.target.value);apply(e.target.value);}} onBlur={()=>{if(draft!==null)apply(draft,true);setDraft(null);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} />
    <input type="range" aria-label={label+' — 滑桿 Slider'} min={min} max={max} step={step} value={Number.isFinite(value) ? value : min} disabled={!Number.isFinite(value)} onChange={e=>change(e.currentTarget.valueAsNumber)} /></div>;
}

function Sources() { return <section className="wall-card wall-sources" aria-label="Wall sources">
  <SectionTitle num="04">規範及手冊 / Sources</SectionTitle>
  <p><strong>守則 / Code.</strong> 屋宇署《Code of Practice for Structural Use of Concrete 2013 (2020 Edition)》及 2022–2024 修訂。<Cite href={code+'17'}>Cl. 1.4.4，p.3／PDF 17</Cite> 及 <Cite href={code+'50'}>Cl. 5.2.1.1(e)，p.36／PDF 50</Cite> 界定本分析的牆長厚比 L/t &gt; 4。<Cite href={code+'100'}>Cl. 6.2.2.2(d)，p.86／PDF 100</Cite> 容許單牆水平作用的面內彎矩用靜力法求取；上列 N、V、M 是平衡推導，並非守則的編號公式。</p>
  <p><Cite href={code+'57'}>Cl. 5.3–5.4，p.43／PDF 57</Cite>：實際建築的牆荷載須考慮整體分析、偏心、各牆相互作用及必要二階效應。Building load allocation and second-order stability are outside this isolated-wall model.</p>
  <p><strong>自重 / Weight.</strong> 《Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)》<Cite href={official+'DIL2011e.pdf#page=6'}>Cl. 2.2.1.1，p.2／PDF 6</Cite>、<Cite href={official+'DIL2011e.pdf#page=24'}>Appendix A，p.20／PDF 24</Cite>：普通鋼筋混凝土 24.5 kN/m³。γG 為本工況輸入，並非所有側向組合通用；正式組合須核對 <Cite href={code+'25'}>Concrete Table 2.1，p.11／PDF 25</Cite>。</p>
  <p><strong>手冊 / Worked reference.</strong> 香港房屋委員會網站收錄的 <Cite href={manual+'110'}>Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013</Cite>（September 2013），§7 Walls，p.106／PDF 110。<Cite href={manual+'112'}>§7.7.1，Worked Example 7.1，p.108／PDF 112</Cite> 示範軸力及面內彎矩的截面設計；不是本頁 6 m 算例，也不是本頁的承載力驗證。Secondary guidance; the current BD Code and amendments govern.</p>
</section>; }

export function WallWorkings({i,r,s}:{i:WallInputs;r:WallResult;s:WallStation}) {
  const a=i.heightM-s.zM, sw=i.includeSelfWeight;
  return <section className="wall-card wall-workings" data-testid="wall-workings">
    <SectionTitle num="02">同一截面的內力 / Section actions</SectionTitle>
    <p className="wall-caption">工況 LC-1 · z = {f(s.zM)} m 自固定底起 / above fixed base · 全牆截面 / full section</p>
    <div className="wall-method" aria-label="Equilibrium method">V = P + qa<br/>M = Pa + qa²/2<br/>N = Nₜ + w<sub>d</sub>a</div>
    <p className="wall-caption">a = H − z；w<sub>d</sub> 只包含已選取的牆身自重。Actions on the cut from the loads above; +N = compression.</p>
    <dl className="wall-outputs" data-testid="wall-actions">{([['N',s.nKN,'kN'],['V',s.vKN,'kN'],['M',s.mKNm,'kN·m']] as const).map(([k,v,u])=><div key={k}><dt>{k} <small>{u}</small></dt><dd data-testid={'wall-action-'+k}>{signed(v)}</dd></div>)}</dl>
    <h4>逐步代入 / Substitution</h4>
    <ol className="wall-steps">
      <li>幾何 / Geometry：A = {f(i.lengthM)} × ({f(i.thicknessMm)}/1000) = <b>{f(r.areaM2)} m²</b>；a = {f(i.heightM)} − {f(s.zM)} = <b>{f(a)} m</b>。</li>
      <li>每米牆高的自重 / Weight per height：g<sub>k</sub> = 24.5 × {f(r.areaM2)} = <b>{f(r.weightKNm)} kN/m</b>；w<sub>d</sub> = {sw ? `${f(i.gammaG)} × ${f(r.weightKNm)}` : '0（不計 / OFF）'} = <b>{f(sw ? i.gammaG*r.weightKNm : 0)} kN/m</b>。</li>
      <li>軸力 / Axial：N = ({f(i.topNkN)}) + ({sw ? `${f(i.gammaG)} × ${f(r.weightKNm)}` : '0'}) × {f(a)} = <b>{signed(s.nKN)} kN</b>。</li>
      <li>剪力 / Shear：V = ({f(i.topHkN)}) + ({f(i.udlKNm)}) × {f(a)} = <b>{signed(s.vKN)} kN</b>。</li>
      <li>彎矩 / Moment：M = ({f(i.topHkN)}) × {f(a)} + ({f(i.udlKNm)}) × {f(a)}²/2 = <b>{signed(s.mKNm)} kN·m</b>。</li>
    </ol>
    <p>q 為沿牆高的水平線荷載（kN/m），不是風壓（kN/m²）或每米牆長的作用。P、q、Nₜ 均已分項，不再乘 γG。At the free end, forces are reported just below the applied tip loads.</p>
  </section>;
}

/** The same engine candidate rows are visible on screen and in the public print report. */
export function WallCheckStations({r,onStation}:{r:WallResult;onStation:(z:number)=>void}) {
  const envelope=r.momentEnvelope;
  if(!r.valid || !envelope) return null;
  const name={BASE:'底 Base',TOP:'頂下 Top⁻',INTERIOR_V_ZERO:'內部 V=0 / Interior'};
  return <section className="wall-card wall-example" data-testid="wall-moment-candidates">
    <h3>覆核點及控制彎矩 / Candidates and governing moment</h3>
    <div className="wall-method">dM/dz = −V；z* = H + P/q (q ≠ 0, 0 &lt; z* &lt; H)<br/>|M|max = max(|Mbase|, |Mtop|, |Minterior|)</div>
    <p>LC-1：比較底、頂下及有效內部 V=0 截面；並非跨工況包絡或承載力檢查。Analytic candidates, not merely endpoint or plot-grid maxima. Each row uses coexistent full-section N/V/M.</p>
    <div className="max-w-full overflow-x-auto"><table><thead><tr><th>工況／截面 / Case &amp; cut</th><th>N (kN)</th><th>V (kN)</th><th>M (kN·m)</th><th>|M| (kN·m)</th></tr></thead><tbody>{envelope.candidates.map(c=>{
      const v=c.station, governs=envelope.governing.includes(c);
      return <tr key={c.kind} data-testid={'wall-candidate-'+c.kind} data-z-m={v.zM} data-governing={governs}>
        <th>{c.caseId} · {name[c.kind]} · {f(v.zM,6)} m {governs && <b> · {envelope.allHeights?'代表 / Representative':'控制 / Governing'}</b>}<br/><button type="button" className="wall-link print:hidden" onClick={()=>onStation(v.zM)}>查看同截面 / Select cut</button></th>
        <td>{signed(v.nKN)}</td><td>{signed(v.vKN)}</td><td>{signed(v.mKNm)}</td><td>{f(Math.abs(v.mKNm),6)}</td>
      </tr>;
    })}</tbody></table></div>
    <p data-testid="wall-governing-summary"><b>|M|max = {f(envelope.maxAbsMomentKNm,6)} kN·m</b> · LC-1 · {envelope.allHeights?'P=q=0：所有高度 M=0，並無唯一控制截面。/ All heights have M=0; no unique governing cut.':envelope.governing.map(c=>`${name[c.kind]} z=${f(c.station.zM,6)} m; signed M=${signed(c.station.mKNm)} kN·m`).join('；')}{!envelope.allHeights && envelope.governing.length>1 && ' · 並列控制 / Tied governing cuts'}</p>
    <p className="wall-caption">先用幾何及同工況荷載求作用，再比較未取整候選。並列僅容許浮點捨入誤差（32ε × |M|max），不按顯示小數判定。自重只改 N，不改 V/M 或控制高度。/ Derived equilibrium under Cl. 6.2.2.2(d), not a numbered CoP equation; no whole-wall PASS.</p>
  </section>;
}

export function WallWorkspace({store,version,sha}:{store:ReturnType<typeof useWallStore.getState>;version:string;sha:string}) {
  const i=store.inputs;
  const r=useMemo(()=>analyzeWall(i),[i]);
  const s=useMemo(()=>!store.error && r.valid ? wallStation(i,store.stationM) : null,[i,r.valid,store.stationM,store.error]);
  if(store.error) return <main className="wall-workspace p-5"><div role="alert" className="wall-card"><h2>牆分析已停止 / Wall analysis blocked</h2><p>{store.error}</p><button type="button" className="wall-link print:hidden" onClick={store.reset}>載入標準牆算例 / Load worked example</button></div></main>;
  return <main className="wall-workspace" data-testid="wall-workspace">
    <header className="wall-head"><div><div className="wall-kicker">RC WALL &nbsp;/&nbsp; W–01</div><h2>結構牆 <span>Structural wall</span></h2><p>實心矩形・底固頂自由・牆平面內 / Solid rectangular cantilever · in-plane</p></div>
      <div className="wall-head-actions"><div className="wall-tag">一階分析 / First order</div><a className="wall-link print:hidden" href="?example=wall-cantilever">開啟 6 m 算例 / Worked example</a><span className="hidden print:block">HKStructViz v{version} · {sha}</span></div></header>
    <nav className="wall-jumps print:hidden" aria-label="牆工作區導覽 / Wall workspace navigation"><a href="#wall-parameters" onClick={e=>{e.preventDefault();document.getElementById('wall-parameters')?.scrollIntoView();}}>01 輸入 / Inputs</a><a href="#wall-body" onClick={e=>{e.preventDefault();document.getElementById('wall-body')?.scrollIntoView();}}>02 模型及內力 / Actions</a><a href="#wall-bars" onClick={e=>{e.preventDefault();document.getElementById('wall-bars')?.scrollIntoView();}}>03 豎筋 / Bars</a></nav>
    <div className="wall-layout"><aside id="wall-parameters" className="wall-card wall-inputs print:hidden" aria-label="Wall inputs">
      <SectionTitle num="01">輸入 / Inputs</SectionTitle><h4>牆身幾何 / Geometry</h4>
      {(['heightM','lengthM','thicknessMm'] as const).map(k=><Field key={k} k={k} value={i[k]} change={n=>store.update(k,n)} />)}
      <h4>已分配至本牆的設計作用 / Allocated actions</h4>{(['topHkN','udlKNm','topNkN'] as const).map(k=><Field key={k} k={k} value={i[k]} change={n=>store.update(k,n)} />)}
      <p>正水平力沿牆長 +X，正軸力為壓。只輸入一組已分項的同工況作用。One factored case; not a wind-pressure generator or envelope.</p>
      <h4>自重 / Self-weight</h4><label className="wall-checkbox"><input type="checkbox" data-testid="wall-self-weight" checked={i.includeSelfWeight} onChange={e=>store.update('includeSelfWeight',e.target.checked)}/> 計入牆身自重 / Include self-weight</label>
      <Field k="gammaG" value={i.gammaG} change={n=>store.update('gammaG',n)} /><p>頂部軸力不得重複包含此牆身自重。Do not double-count wall weight in the tip load.</p>
    </aside><div id="wall-body" className="wall-content">
      <div className="wall-scope"><b>分析範圍 / Scope</b><p>下列 N、V、M 是整幅牆的需求，不是每米牆帶的承載力。未檢核抗剪、N–M 承載力、牆邊界構件、面外穩定及二階效應。Demand and limited detailing only; no whole-wall PASS.</p></div>
      {!s || !r.base || !r.top ? <section className="wall-card wall-stop" role="alert" data-testid="wall-blocked"><h3>不適用 / Analysis blocked</h3><p>本模組要求牆長／厚度比大於 4（等於 4 亦不作牆身分析）。請修正輸入。/ Check wall classification and inputs.</p><p>L/t = {r.geometryCheck.lengthThicknessRatio ?? '—'}</p>{r.errors.map(e=><p key={e}>{e}</p>)}<Cite href={code+'50'}>Cl. 5.2.1.1(e) p.36／PDF 50</Cite></section> : <>
        <div className="wall-print-geometry hidden print:block">LC-1 · H={i.heightM} m · L={i.lengthM} m · t={i.thicknessMm} mm · P={i.topHkN} kN · q={i.udlKNm} kN/m · Nₜ={i.topNkN} kN · self-weight {i.includeSelfWeight?'ON':'OFF'} · γG={i.gammaG}</div>
        <WallVisuals inputs={i} result={r} station={s} onStation={store.setStation} />
        <WallWorkings i={i} r={r} s={s}/>
        <WallCheckStations r={r} onStation={store.setStation}/>
      </>}
      <div id="wall-bars" className="wall-card"><SectionTitle num="03">每米牆帶 / Unit strip</SectionTitle>
        {!r.valid && <p data-testid="wall-independent-detailing">分析不可用不等於局部配筋不可用；以下獨立採用 Cl.9.6.1 的 L/t ≥ 4 門檻及有效配筋輸入，不引用失效或凍結的 N/V/M／承載力。/ Local detailing has its own input and scope gate, not the action-analysis gate.</p>}
        <WallDetailing wall={i} bars={store.bars} onChange={store.setBars}/>
      </div>
      <Sources/>
    </div></div>
  </main>;
}
