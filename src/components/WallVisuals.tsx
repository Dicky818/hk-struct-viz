import { Component, useEffect, useId, useMemo, useState } from 'react';
import { useLayoutEffect, useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Edges, OrbitControls } from '@react-three/drei';
import { DoubleSide, InstancedMesh, Object3D, PerspectiveCamera } from 'three';
import type { WallInputs, WallResult, WallStation } from '../engine/wallSolver';
import type { WallBars } from '../engine/wallDetailing';
import type { WallDesignOptions } from '../engine/wallCapacity';

export interface WallVisualsProps {
  inputs: WallInputs;
  result: WallResult;
  station: WallStation;
  onStation: (zM: number) => void;
  bars?: WallBars;
  designOptions?: WallDesignOptions;
}

const CUT = '#38BDF8';
const PLOT = { width: 260, height: 320, top: 42, bottom: 270, axis: 130, radius: 92 };
const format = (value: number, digits = 2) => Number.isFinite(value) ? value.toFixed(digits) : '—';
const signed = (value: number) => Number.isFinite(value) ? `${value > 0 ? '+' : ''}${format(value)}` : '—';
const clamp = (z: number, h: number) => Math.max(0, Math.min(h, z));

class WallCanvasBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Fit the existing camera rather than creating a WebGL context for each slider tick. */
function FitCamera({size,h}:{size:number;h:number}) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.position.set(size*1.1, h/2+size*.6, size*2.2);
    camera.near=size/1000; camera.far=size*20; camera.lookAt(0,h/2,0);
    camera.updateProjectionMatrix(); invalidate();
  },[size,h,camera,invalidate]);
  return null;
}
function svgY(e:PointerEvent<SVGSVGElement>,fallbackHeight:number) {
  const el=e.currentTarget, matrix=el.getScreenCTM();
  if(matrix) return new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).y;
  const r=el.getBoundingClientRect();return (e.clientY-r.top)/r.height*fallbackHeight;
}

/** Geometry only: actual dimensions, no inferred reinforcement or deformed shape. */
function WallRebarCage({
  l,
  h,
  t,
  bars,
  designOptions,
}: {
  l: number;
  h: number;
  t: number;
  bars?: WallBars;
  designOptions?: WallDesignOptions;
}) {
  const vertRef = useRef<InstancedMesh>(null);
  const horizRef = useRef<InstancedMesh>(null);
  const sv = Math.max(0.1, (bars?.verticalSpacingMm ?? 200) / 1000);
  const dv = Math.max(0.008, (bars?.verticalDiaMm ?? 12) / 1000);
  const sh = Math.max(0.12, (designOptions?.horizontalSpacingMm ?? 200) / 1000);
  const dh = Math.max(0.006, (designOptions?.horizontalDiaMm ?? 10) / 1000);
  const cov = Math.min(t * 0.25, (designOptions?.coverMm ?? 35) / 1000);

  const vertCountPerFace = Math.min(60, Math.max(2, Math.floor((l - 2 * cov) / sv) + 1));
  const horizCountPerFace = Math.min(60, Math.max(2, Math.floor((h - 2 * cov) / sh) + 1));

  useLayoutEffect(() => {
    const dummy = new Object3D();
    if (vertRef.current) {
      let idx = 0;
      for (const faceSign of [-1, 1]) {
        const zPos = faceSign * Math.max(0.01, t / 2 - cov - dv / 2);
        for (let i = 0; i < vertCountPerFace; i++) {
          const frac = vertCountPerFace > 1 ? i / (vertCountPerFace - 1) : 0.5;
          const xPos = -(l / 2 - cov) + frac * (l - 2 * cov);
          dummy.position.set(xPos, h / 2, zPos);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          vertRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      vertRef.current.instanceMatrix.needsUpdate = true;
    }
    if (horizRef.current) {
      let idx = 0;
      for (const faceSign of [-1, 1]) {
        const zPos = faceSign * Math.max(0.005, t / 2 - cov - dv - dh / 2);
        for (let j = 0; j < horizCountPerFace; j++) {
          const frac = horizCountPerFace > 1 ? j / (horizCountPerFace - 1) : 0.5;
          const yPos = cov + frac * (h - 2 * cov);
          dummy.position.set(0, yPos, zPos);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          horizRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      horizRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [l, h, t, cov, dv, dh, vertCountPerFace, horizCountPerFace]);

  return (
    <>
      <instancedMesh ref={vertRef} args={[undefined, undefined, vertCountPerFace * 2]} raycast={() => {}}>
        <cylinderGeometry args={[dv * 0.55, dv * 0.55, Math.max(0.1, h - 2 * cov), 8]} />
        <meshStandardMaterial color="#EF4444" metalness={0.45} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={horizRef} args={[undefined, undefined, horizCountPerFace * 2]} raycast={() => {}}>
        <cylinderGeometry args={[dh * 0.55, dh * 0.55, Math.max(0.1, l - 2 * cov), 8]} />
        <meshStandardMaterial color="#10B981" metalness={0.45} roughness={0.35} />
      </instancedMesh>
    </>
  );
}

function WallScene({
  inputs,
  zM,
  onStation,
  bars,
  designOptions,
}: {
  inputs: WallInputs;
  zM: number;
  onStation: (zM: number) => void;
  bars?: WallBars;
  designOptions?: WallDesignOptions;
}) {
  const { heightM: h, lengthM: l, thicknessMm } = inputs;
  const t = thicknessMm / 1000;
  const size = Math.max(h, l, t);
  return <>
    <FitCamera size={size} h={h} />
    <ambientLight intensity={0.85} />
    <directionalLight position={[size, size * 2, size]} intensity={1.4} />
    <WallRebarCage l={l} h={h} t={t} bars={bars} designOptions={designOptions} />
    <mesh position={[0, h / 2, 0]}
      onPointerMove={e => { if (e.pointerType === 'mouse' && e.buttons === 0) onStation(clamp(e.point.y, h)); }}
      onClick={e => onStation(clamp(e.point.y, h))}>
      <boxGeometry args={[l, h, t]} />
      <meshStandardMaterial color="#94A3B8" transparent opacity={0.28} roughness={0.65} depthWrite={false} />
      <Edges color="#64748B" />
    </mesh>
    {/* Fixed support is a symbol, not a foundation design. */}
    <mesh position={[0, -size * 0.025, 0]}>
      <boxGeometry args={[l * 1.12, size * 0.05, Math.max(t * 1.5, size * 0.12)]} />
      <meshStandardMaterial color="#475569" />
      <Edges color="#94A3B8" />
    </mesh>
    <mesh position={[0, zM, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
      <planeGeometry args={[l + size * 0.08, t + size * 0.16]} />
      <meshBasicMaterial color={CUT} transparent opacity={0.35} depthWrite={false} side={DoubleSide} />
      <Edges color={CUT} />
    </mesh>
    <OrbitControls makeDefault target={[0, h / 2, 0]} enableDamping dampingFactor={0.08} minDistance={size * 0.35} maxDistance={size * 6} />
  </>;
}

/** Vector elevation and plan remain available without WebGL, and always in print. */
function WallSchematic({ inputs, zM, onStation }: { inputs: WallInputs; zM: number; onStation: (zM: number) => void }) {
  const id = useId().replace(/:/g, '');
  const h = inputs.heightM;
  const scale = Math.min(210 / h, 210 / inputs.lengthM);
  const wallW = inputs.lengthM * scale;
  const wallH = h * scale;
  const left = 160 - wallW / 2;
  const top = 264 - wallH;
  const cutY = 264 - zM * scale;
  const select = (e: PointerEvent<SVGSVGElement>) => {
    const y = svgY(e,360);
    onStation(clamp((264 - y) / scale, h));
  };
  return <svg data-testid="wall-schematic" data-z-m={zM} viewBox="0 0 340 360" role="img"
    aria-label="牆立面及平面 Wall elevation and plan; X length, Y elevation, Z thickness"
    className="wall-schematic w-full h-full" onPointerMove={e => { if (e.pointerType === 'mouse' && e.buttons === 0) select(e); }} onPointerDown={select}>
    <defs><pattern id={`wall-hatch-${id}`} width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#64748B" strokeWidth="1" /></pattern></defs>
    <text x="16" y="22" fill="#94A3B8" fontSize="12">立面 Elevation · +Y ↑</text>
    <rect x={left} y={top} width={wallW} height={wallH} fill="#94A3B8" fillOpacity="0.2" stroke="#64748B" strokeWidth="1.5" />
    <rect x={left - 8} y="264" width={wallW + 16} height="12" fill={`url(#wall-hatch-${id})`} />
    <line x1={left - 8} x2={left + wallW + 8} y1="264" y2="264" stroke="#64748B" strokeWidth="2" />
    <line data-testid="wall-schematic-cut" x1={left - 10} x2={left + wallW + 10} y1={cutY} y2={cutY} stroke={CUT} strokeWidth="2" />
    <text x="12" y="294" fill={CUT} fontSize="12">截面 Section z = {format(zM)} m</text>
    <text x={left + wallW + 6} y={top + 12} fill="#94A3B8" fontSize="11">頂 Top</text>
    <text x={left + wallW + 6} y="262" fill="#94A3B8" fontSize="11">固定 Fixed</text>
    <text x="16" y="314" fill="#94A3B8" fontSize="11">平面 Plan · X → · Z ↑</text>
    <rect x={left} y="322" width={wallW} height={inputs.thicknessMm / 1000 * scale} fill="#94A3B8" fillOpacity="0.2" stroke="#64748B" />
    <text x="16" y="353" fill="#94A3B8" fontSize="11">L = {format(inputs.lengthM)} m · t = {format(inputs.thicknessMm, 0)} mm</text>
  </svg>;
}

type ForceKey = 'mKNm' | 'vKN' | 'nKN';
function WallForceDiagram({ force, title, unit, color, inputs, stations, station, onStation }: {
  force: ForceKey; title: string; unit: string; color: string; inputs: WallInputs;
  stations: WallStation[]; station: WallStation; onStation: (zM: number) => void;
}) {
  const { width, height, top, bottom, axis, radius } = PLOT;
  const max = Math.max(...stations.map(s => Math.abs(s[force])), 0);
  const zToY = (z: number) => bottom - z / inputs.heightM * (bottom - top);
  const valueToX = (value: number) => axis + (max > 0 ? value / max * radius : 0);
  const path = stations.map((s, i) => `${i ? 'L' : 'M'}${valueToX(s[force])},${zToY(s.zM)}`).join(' ');
  const first = stations[0];
  const last = stations[stations.length - 1];
  const area = first && last ? `${path} L${axis},${zToY(last.zM)} L${axis},${zToY(first.zM)} Z` : '';
  const select = (e: PointerEvent<SVGSVGElement>) => {
    const y = svgY(e,height);
    onStation(clamp((bottom - y) / (bottom - top) * inputs.heightM, inputs.heightM));
  };
  const selectedY = zToY(station.zM);
  return <figure className="wall-force-card min-w-0 rounded-lg border border-slate-800 bg-slate-900/70 p-2 m-0">
    <figcaption className="flex flex-wrap justify-between gap-1 text-xs font-semibold" style={{ color }}>
      <span>{title}</span>
      <span className="font-mono" data-testid={`wall-header-${force}`}>
        {signed(station[force])} {unit}
        <span className="text-slate-400 font-normal"> · |max| {format(max, 1)}</span>
      </span>
    </figcaption>
    <svg viewBox={`0 0 ${width} ${height}`} data-testid={`wall-diagram-${force}`} data-z-m={station.zM}
      data-positive-direction="right" role="img" aria-label={`${title}, ${unit}; 正值向右 Positive right; z upward`}
      className="wall-force-svg w-full h-auto cursor-crosshair select-none"
      onPointerMove={e => { if (e.pointerType === 'mouse' && e.buttons === 0) select(e); }} onPointerDown={select}>
      <text x="10" y="20" fontSize="11" fill="#94A3B8">z (m) ↑</text>
      <text x="92" y="20" fontSize="11" fill="#94A3B8">− ← 0 → +</text>
      {[0, 0.5, 1].map(f => <g key={f}>
        <line x1="36" x2="244" y1={zToY(f * inputs.heightM)} y2={zToY(f * inputs.heightM)} stroke="#334155" strokeDasharray="3 4" />
        <text x="4" y={zToY(f * inputs.heightM) + 4} fontSize="11" fill="#94A3B8">{format(f * inputs.heightM, 1)}</text>
      </g>)}
      <line x1={axis} x2={axis} y1={top} y2={bottom} stroke="#64748B" />
      <path d={area} fill={color} fillOpacity="0.16" />
      <path data-testid={`wall-curve-${force}`} d={path} fill="none" stroke={color} strokeWidth="2" />
      <line data-testid={`wall-cut-${force}`} x1="36" x2="244" y1={selectedY} y2={selectedY} stroke={CUT} strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx={valueToX(station[force])} cy={selectedY} r="3.5" fill={CUT} />
      <text x="38" y="291" fontSize="11" fill="#94A3B8">−{format(max, 1)}</text>
      <text x="130" y="291" fontSize="11" textAnchor="middle" fill="#94A3B8">0</text>
      <text x="242" y="291" fontSize="11" textAnchor="end" fill="#94A3B8">+{format(max, 1)}</text>
      <text x="130" y="311" fontSize="11" textAnchor="middle" fill="#94A3B8">{unit} · 各圖獨立比例 / own scale</text>
    </svg>
  </figure>;
}

export function WallVisuals({ inputs, result, station, onStation, bars, designOptions }: WallVisualsProps) {
  const controlId = useId();
  const [webgl, setWebgl] = useState(false);
  const [schematicOnly, setSchematicOnly] = useState(false);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setWebgl(Boolean(gl));
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { setWebgl(false); }
  }, []);
  const stations = useMemo(() => result.stations.filter(s =>
    [s.zM, s.mKNm, s.vKN, s.nKN].every(Number.isFinite)).slice().sort((a, b) => a.zM - b.zM), [result.stations]);
  const geometryValid = [inputs.heightM, inputs.lengthM, inputs.thicknessMm].every(v => Number.isFinite(v) && v > 0);
  const valid = result.valid && geometryValid && stations.length > 0 &&
    [station.zM, station.nKN, station.vKN, station.mKNm].every(Number.isFinite);
  const active3D = webgl && !schematicOnly && valid;
  const select = (z: number) => { if (Number.isFinite(z) && valid) onStation(clamp(z, inputs.heightM)); };
  const size = Math.max(inputs.heightM, inputs.lengthM, inputs.thicknessMm / 1000);

  return <section data-testid="wall-visuals" data-z-m={station.zM} className="wall-visuals min-w-0 flex flex-col gap-3 text-slate-200">
    <style>{`
      .wall-visuals .wall-viewport { height: 350px; }
      .wall-visuals .wall-vector-hidden { display: none; }
      .wall-visuals .wall-section-input { min-height: 44px; }
      .wall-visuals .wall-section-input:focus-visible, .wall-visuals button:focus-visible { outline: 2px solid ${CUT}; outline-offset: 3px; }
      @media (min-width: 640px) { .wall-visuals .wall-diagram-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
      @media print {
        .wall-visuals { color: #0f172a !important; break-inside: avoid; }
        .wall-visuals .wall-screen-only { display: none !important; }
        .wall-visuals .wall-vector-hidden { display: block !important; }
        .wall-visuals .wall-viewport { height: 80mm; background: white !important; }
        .wall-visuals .wall-force-card, .wall-visuals .wall-readings { background: white !important; border-color: #94a3b8 !important; }
        .wall-visuals .wall-diagram-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .wall-visuals svg text { fill: #334155 !important; }
      }
    `}</style>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">牆模型及內力 Wall model & actions</h3>
      <span className="text-xs text-slate-400">全牆截面 Whole wall · 固定底 / 自由頂 Fixed base / free top</span>
    </div>
    {!valid ? <div role="alert" data-testid="wall-visuals-invalid" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-300">
      無效模型 — 不顯示內力 Invalid model — actions hidden.
      {result.errors.length > 0 && <ul className="mt-2 list-disc pl-5">{result.errors.map((error, i) => <li key={i}>{String(error)}</li>)}</ul>}
    </div> : <>
      <div className="wall-viewport relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950" data-testid="wall-viewport" data-renderer={active3D ? 'webgl' : 'svg'}>
        {active3D && <div className="wall-screen-only h-full" aria-label="可旋轉牆模型 Rotatable wall model">
          <WallCanvasBoundary onFailure={() => setWebgl(false)}>
            <Canvas camera={{ position: [size * 1.1, inputs.heightM / 2 + size * 0.6, size * 2.2], fov: 40, near: size / 1000, far: size * 20 }}
              dpr={[1, 1.5]} frameloop="demand" onCreated={({ gl, camera }) => {
                camera.lookAt(0, inputs.heightM / 2, 0);
                gl.domElement.addEventListener('webglcontextlost', () => setWebgl(false), { once: true });
              }}>
              <color attach="background" args={['#020617']} />
              <WallScene inputs={inputs} zM={station.zM} onStation={select} bars={bars} designOptions={designOptions} />
            </Canvas>
          </WallCanvasBoundary>
        </div>}
        <div className={active3D ? 'wall-vector-hidden h-full' : 'h-full'}>
          <WallSchematic inputs={inputs} zM={station.zM} onStation={select} />
        </div>
        <div className="wall-screen-only absolute top-2 right-2">
          {webgl && <button type="button" data-testid="wall-toggle-schematic" aria-pressed={schematicOnly} onClick={() => setSchematicOnly(v => !v)} className="min-h-11 rounded border border-slate-700 bg-slate-900/90 px-3 text-xs hover:bg-slate-800">
            {schematicOnly ? '3D 模型 Model' : '2D 示意 Schematic'}
          </button>}
        </div>
        {active3D && <p className="wall-screen-only pointer-events-none absolute bottom-2 left-3 right-3 text-xs text-slate-400">X 長度 Length · Y 高度 Elevation · Z 厚度 Thickness · 拖曳旋轉 Drag to orbit</p>}
      </div>
      <div className="wall-readings rounded-lg border border-slate-800 bg-slate-900/70 p-3">
        <div className="wall-screen-only grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
          <label htmlFor={controlId} className="text-xs text-sky-300">共同截面 Common section · z 自底起 / above base (m)</label>
          <input id={`${controlId}-number`} aria-label="截面高度 Section elevation (m)" data-testid="wall-station-number" type="number" min="0" max={inputs.heightM} step="any" value={station.zM} onChange={e => { if (e.target.value !== '') select(e.target.valueAsNumber); }} className="wall-section-input w-24 rounded border border-slate-700 bg-slate-950 px-2 text-sm font-mono" />
          <input id={controlId} data-testid="wall-station-slider" type="range" min="0" max={inputs.heightM} step={inputs.heightM / 1000} value={station.zM} onChange={e => select(e.target.valueAsNumber)} className="wall-section-input col-span-2 w-full accent-sky-400" />
        </div>
        <dl data-testid="wall-station-readings" className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div><dt className="text-sky-300">z 高度 Elevation</dt><dd data-testid="wall-reading-z">{format(station.zM, 3)} m</dd></div>
          <div><dt className="text-rose-400">M 彎矩 Moment</dt><dd data-testid="wall-reading-m">{signed(station.mKNm)} kN·m</dd></div>
          <div><dt className="text-emerald-400">V 剪力 Shear</dt><dd data-testid="wall-reading-v">{signed(station.vKN)} kN</dd></div>
          <div><dt className="text-amber-400">N 軸力 Axial</dt><dd data-testid="wall-reading-n">{signed(station.nKN)} kN</dd></div>
        </dl>
      </div>
      <div className="wall-diagram-grid grid grid-cols-1 gap-2">
        <WallForceDiagram force="mKNm" title="BMD 彎矩圖" unit="kN·m" color="#EF4444" inputs={inputs} stations={stations} station={station} onStation={select} />
        <WallForceDiagram force="vKN" title="SFD 剪力圖" unit="kN" color="#10B981" inputs={inputs} stations={stations} station={station} onStation={select} />
        <WallForceDiagram force="nKN" title="AFD 軸力圖" unit="kN" color="#F59E0B" inputs={inputs} stations={stations} station={station} onStation={select} />
      </div>
      <p className="text-xs leading-relaxed text-slate-400">符號 Signs: +H / +q → +V, +M; −dM/dz = V. +N 壓力 Compression / −N 拉力 Tension. 正值向右 Positive right. 曲線取自引擎截面資料 Curves from solver stations; 此圖只表示幾何與內力；不繪製鋼筋、變形或抗力。Geometry and demands only; no bar layout, deformation or capacity plotted.</p>
    </>}
  </section>;
}

export default WallVisuals;
