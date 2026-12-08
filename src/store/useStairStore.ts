import { create } from 'zustand';
import { analyzeStair, DEFAULT_STAIR, type StairInputs } from '../engine/stairSolver';
import { CONCRETE_GRADES, HKCP_BAR_SIZES } from '../engine/hkcpMaterials';
import { DEFAULT_STAIR_DESIGN_OPTIONS, type StairDesignOptions } from '../engine/stairDesign';

export type StairNumericKey = Exclude<keyof StairInputs, 'includeSelfWeight'>;
type Field = {label:string; min:number; max:number; step:number; unit:string};
/** Editable model ranges, not statutory bounds on accessibility or means of escape. */
export const STAIR_FIELDS = {
  steps:{label:'重複踏級數 / Step modules',min:2,max:40,step:1,unit:'—'},
  riseMm:{label:'每級高度 r / Rise',min:50,max:300,step:1,unit:'mm'},
  goingMm:{label:'每級踏面 g / Going',min:150,max:600,step:1,unit:'mm'},
  widthM:{label:'梯寬 B / Flight width',min:0.5,max:6,step:0.05,unit:'m'},
  waistMm:{label:'垂直梯底的腰板厚度 t / Normal waist',min:80,max:500,step:1,unit:'mm'},
  supportLeftMm:{label:'下端支承闊 / Lower bearing width',min:50,max:1500,step:5,unit:'mm'},
  supportRightMm:{label:'上端支承闊 / Upper bearing width',min:50,max:1500,step:5,unit:'mm'},
  coverMm:{label:'底部主筋保護層 / Cover to main bar',min:10,max:100,step:1,unit:'mm'},
  barDiaMm:{label:'主筋直徑 φ / Main bar diameter',min:6,max:50,step:1,unit:'mm'},
  barSpacingMm:{label:'主筋間距 s / Main bar spacing',min:40,max:500,step:5,unit:'mm'},
  fcu:{label:'混凝土強度 fcu / Cube strength',min:30,max:100,step:5,unit:'MPa'},
  finishesKPa:{label:'面層恆載 / Finishes on plan',min:0,max:10,step:0.1,unit:'kN/m²'},
  imposedKPa:{label:'外加均布荷載 / Imposed UDL on plan',min:0,max:20,step:0.1,unit:'kN/m²'},
} as const satisfies Record<StairNumericKey, Field>;
export type StairSnapshot = { inputs:StairInputs; stationRatio:number };
export const makeStairExample = ():StairSnapshot => ({inputs:{...DEFAULT_STAIR},stationRatio:.25});
export const stairPayload = (s:StairSnapshot) => ({element:'staircase' as const, inputs:s.inputs,stationRatio:s.stationRatio});
const KEY = 'hkstructviz_staircase_v070';
const rejected = '樓梯檔案缺少輸入、超出本版範圍或幾何不成立；沒有計算。 / Invalid or unsupported stair project; no results shown.';
const obj = (v:unknown):v is Record<string,unknown> => typeof v==='object' && v!==null && !Array.isArray(v);
const finite = (v:unknown):v is number => typeof v==='number' && Number.isFinite(v);
export function parseStairProject(raw:unknown):StairSnapshot|null {
  if (!obj(raw) || raw.element!=='staircase' || !obj(raw.inputs)) return null;
  const i = raw.inputs, out = {...DEFAULT_STAIR};
  for (const key of Object.keys(STAIR_FIELDS) as StairNumericKey[]) {
    const v=i[key], f=STAIR_FIELDS[key]; if(!finite(v)||v<f.min||v>f.max) return null;
    out[key]=v;
  }
  if(typeof i.includeSelfWeight!=='boolean' || !Number.isInteger(out.steps) || !(HKCP_BAR_SIZES as number[]).includes(out.barDiaMm) || !(CONCRETE_GRADES as number[]).includes(out.fcu)) return null;
  out.includeSelfWeight=i.includeSelfWeight;
  const r=raw.stationRatio === undefined ? 0.25 : raw.stationRatio;
  if(!finite(r)||r<0||r>1||!analyzeStair(out).valid) return null;
  return {inputs:out,stationRatio:r};
}
export const stairShareUrl=(s:StairSnapshot,base:string) => `${base.split(/[?#]/)[0]}#state=${btoa(encodeURIComponent(JSON.stringify(stairPayload(s))))}`;
function initial() {
  const fallback={...makeStairExample(),error:null as string|null};
  if(typeof window==='undefined') return fallback;
  try {
    if(window.location.hash.startsWith('#state=')) {
      const raw=JSON.parse(decodeURIComponent(atob(window.location.hash.slice(7))));
      if(raw?.element==='staircase') { const s=parseStairProject(raw);return s?{...s,error:null}:{...fallback,error:rejected}; }
    }
    if(new URLSearchParams(window.location.search).get('example')==='stair-flight') return fallback;
    const stored=window.localStorage.getItem(KEY);
    if(stored){ const s=parseStairProject(JSON.parse(stored));return s?{...s,error:null}:{...fallback,error:rejected}; }
  } catch { /* denied storage, or a malformed share belonging to another workspace */ }
  return fallback;
}
function persist(s:StairSnapshot) {
  if(typeof window==='undefined'||!parseStairProject(stairPayload(s)))return;
  try{window.localStorage.setItem(KEY,JSON.stringify(stairPayload(s)));}catch{/* storage optional */}
}
interface StairStore extends StairSnapshot {
  error:string|null;
  designOptions: StairDesignOptions;
  update:<K extends keyof StairInputs>(k:K,v:StairInputs[K])=>void;
  updateDesignOption:<K extends keyof StairDesignOptions>(k:K,v:StairDesignOptions[K])=>void;
  setStationRatio:(r:number)=>void; reset:()=>void; importProject:(raw:unknown)=>void;
}
export const useStairStore=create<StairStore>((set,get)=>({
  ...initial(),
  designOptions: { ...DEFAULT_STAIR_DESIGN_OPTIONS },
  update:(k,v)=>{ if(get().error)return;const s={inputs:{...get().inputs,[k]:v},stationRatio:get().stationRatio};persist(s);set(s); },
  updateDesignOption:(k,v)=>{ if(get().error)return;set({designOptions:{...get().designOptions,[k]:v}}); },
  setStationRatio:r=>{if(finite(r)&&!get().error)set({stationRatio:Math.max(0,Math.min(1,r))});},
  reset:()=>{const s=makeStairExample();persist(s);set({...s,error:null,designOptions:{...DEFAULT_STAIR_DESIGN_OPTIONS}});},
  importProject:raw=>{const s=parseStairProject(raw);if(!s){set({error:rejected});return;}persist(s);set({...s,error:null});},
}));
