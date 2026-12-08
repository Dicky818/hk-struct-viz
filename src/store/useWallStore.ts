import { create } from 'zustand';
import { DEFAULT_WALL, type WallInputs } from '../engine/wallSolver';
import { DEFAULT_WALL_BARS, type WallBars } from '../engine/wallDetailing';
import {
  DEFAULT_WALL_DESIGN_OPTIONS,
  type WallDesignOptions,
  type WallLoadCase,
} from '../engine/wallCapacity';

const KEY = 'hkstructviz_wall_v060';
export type WallSnapshot = { inputs: WallInputs; bars: WallBars; stationM: number };
export const makeWallExample = (): WallSnapshot => ({ inputs: { ...DEFAULT_WALL }, bars: { ...DEFAULT_WALL_BARS }, stationM: 0 });
/** Editing ranges of this demonstrator, not code limits. Units are shown on the input controls. */
export const WALL_FIELDS = {
  heightM: { label: '牆高 H / Height', min: 0.5, max: 60, step: 0.05, unit: 'm' },
  lengthM: { label: '牆長 L / Length', min: 0.4, max: 20, step: 0.05, unit: 'm' },
  thicknessMm: { label: '牆厚 t / Thickness', min: 100, max: 1500, step: 5, unit: 'mm' },
  topHkN: { label: '頂部水平力 P / Lateral tip force', min: -5000, max: 5000, step: 1, unit: 'kN' },
  udlKNm: { label: '水平線荷載 q / Lateral load per height', min: -500, max: 500, step: 0.5, unit: 'kN/m' },
  topNkN: { label: '頂部軸力 Nₜ / Tip axial force', min: -50000, max: 50000, step: 5, unit: 'kN' },
  gammaG: { label: '自重分項系數 γG / Self-weight factor', min: 0, max: 2, step: 0.05, unit: '—' },
} as const;
export type WallField = keyof typeof WALL_FIELDS;
const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function parseWallProject(raw: unknown): WallSnapshot | null {
  if (!obj(raw) || raw.element !== 'wall' || !obj(raw.inputs) || !obj(raw.bars)) return null;
  const values = raw.inputs, bars = raw.bars;
  const inputs = { ...DEFAULT_WALL };
  for (const key of Object.keys(WALL_FIELDS) as WallField[]) {
    const v = values[key], field = WALL_FIELDS[key];
    if (!finite(v) || v < field.min || v > field.max) return null;
    inputs[key] = v;
  }
  if (typeof values.includeSelfWeight !== 'boolean') return null;
  inputs.includeSelfWeight = values.includeSelfWeight;
  if (!finite(bars.verticalDiaMm) || ![6,8,10,12,16,20,25,32,40,50].includes(bars.verticalDiaMm) || !finite(bars.verticalSpacingMm) || bars.verticalSpacingMm <= 0) return null;
  const stationM = raw.stationM === undefined ? 0 : raw.stationM;
  if (!finite(stationM) || stationM < 0 || stationM > inputs.heightM) return null;
  return { inputs, bars: { verticalDiaMm: bars.verticalDiaMm, verticalSpacingMm: bars.verticalSpacingMm }, stationM };
}
export function wallPayload(s: WallSnapshot) { return { element: 'wall' as const, inputs: s.inputs, bars: s.bars, stationM: s.stationM }; }
export function wallShareUrl(s: WallSnapshot, base: string) { return `${base.split(/[?#]/)[0]}#state=${btoa(encodeURIComponent(JSON.stringify(wallPayload(s))))}`; }
const rejected = '牆檔案有缺漏、數字超出本版輸入範圍或截面位置無效，沒有計算此狀態。 / Invalid or unsupported wall project; no results shown.';
function initial(): WallSnapshot & { error: string | null } {
  const fallback = { ...makeWallExample(), error: null };
  if (typeof window === 'undefined') return fallback;
  try {
    if (window.location.hash.startsWith('#state=')) {
      const raw = JSON.parse(decodeURIComponent(atob(window.location.hash.slice(7))));
      if (raw?.element === 'wall') { const p = parseWallProject(raw); return p ? { ...p, error: null } : { ...fallback, error: rejected }; }
    }
    if (new URLSearchParams(window.location.search).get('example') === 'wall-cantilever') return fallback;
    const stored = window.localStorage.getItem(KEY);
    if (stored) { const p = parseWallProject(JSON.parse(stored)); return p ? { ...p, error: null } : { ...fallback, error: rejected }; }
  } catch { /* Other elements' malformed shares do not mutate wall inputs. */ }
  return fallback;
}
function persist(s: WallSnapshot) { if (!parseWallProject(wallPayload(s))) return; try { if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(wallPayload(s))); } catch { /* Static app remains usable without storage. */ } }
interface WallStore extends WallSnapshot {
  error: string | null;
  designOptions: WallDesignOptions;
  update: <K extends keyof WallInputs>(k: K, value: WallInputs[K]) => void;
  updateDesignOption: <K extends keyof WallDesignOptions>(k: K, value: WallDesignOptions[K]) => void;
  setLoadCases: (cases: WallLoadCase[] | undefined) => void;
  setBars: (b: WallBars) => void; setStation: (z: number) => void;
  importProject: (raw: unknown) => void; reset: () => void;
}
export const useWallStore = create<WallStore>((set, get) => ({
  ...initial(),
  designOptions: { ...DEFAULT_WALL_DESIGN_OPTIONS },
  update: (k, value) => { if (get().error) return; const inputs = { ...get().inputs, [k]: value }; const s = { inputs, bars: get().bars, stationM: Math.min(get().stationM, inputs.heightM) }; persist(s); set(s); },
  updateDesignOption: (k, value) => {
    if (get().error) return;
    set({ designOptions: { ...get().designOptions, [k]: value } });
  },
  setLoadCases: (cases) => {
    if (get().error) return;
    set({ designOptions: { ...get().designOptions, loadCases: cases } });
  },
  setBars: bars => { if (get().error) return; const s = { inputs: get().inputs, stationM: get().stationM, bars: { ...bars } }; persist(s); set(s); },
  setStation: z => { if (Number.isFinite(z) && !get().error) set({ stationM: Math.max(0, Math.min(get().inputs.heightM, z)) }); },
  importProject: raw => { const s = parseWallProject(raw); if (!s) { set({error: rejected}); return; } persist(s); set({...s,error:null}); },
  reset: () => { const s = makeWallExample(); persist(s); set({...s, error:null, designOptions: { ...DEFAULT_WALL_DESIGN_OPTIONS }}); },
}));
