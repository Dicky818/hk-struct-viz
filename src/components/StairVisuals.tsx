import { Component, useEffect, useId, useMemo, useState } from 'react';
import { useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Edges, OrbitControls } from '@react-three/drei';
import { DoubleSide, ExtrudeGeometry, InstancedMesh, Object3D, PerspectiveCamera, Shape } from 'three';
import { stairStation } from '../engine/stairSolver';
import type { StairInputs, StairResult } from '../engine/stairSolver';
import type { StairDesignOptions } from '../engine/stairDesign';
import './stairVisuals.css';

export interface StairVisualsProps {
  inputs: StairInputs;
  result: StairResult;
  xM: number;
  onStation: (x: number) => void;
  designOptions?: StairDesignOptions;
}
const CUT = '#38BDF8';
const fmt = (n: number, d = 2) => Number.isFinite(n) ? n.toFixed(d) : '—';
const signed = (n: number) => `${n > 0 ? '+' : ''}${fmt(n)}`;
const clamp = (x: number, span: number) => Math.max(0, Math.min(span, x));
type Station = ReturnType<typeof stairStation>;
type ForceKey = 'mKNm' | 'vKN' | 'nKN';

class StairCanvasBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** One watertight extrusion: repeated triangular step fill above a solid inclined waist.
 * Parallel soffit offset is t along the slope normal; vertical depth is t/cosθ.
 * Vertical end trims keep the physical centre-line run exactly C (no extra overhang).
 * Local X starts at the physical lower end; world X is centered about the physical run.
 */
function flightOutline(inputs: StairInputs) {
  const g = inputs.goingMm / 1000, r = inputs.riseMm / 1000;
  const run = inputs.steps * g, rise = inputs.steps * r;
  const theta = Math.atan2(rise, run), t = inputs.waistMm / 1000;
  const points: [number, number][] = [[0, 0]];
  for (let i = 0; i < inputs.steps; i++) {
    points.push([i * g, (i + 1) * r], [(i + 1) * g, (i + 1) * r]);
  }
  points.push([run, rise - t / Math.cos(theta)], [0, -t / Math.cos(theta)]);
  return { points, run, rise, theta, t };
}
function FitStairCamera({ run, rise, width, bearingExtent }: { run: number; rise: number; width: number; bearingExtent: number }) {
  const { camera, invalidate } = useThree();
  const size = Math.max(run, rise, width, bearingExtent);
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.position.set(size * .85, rise / 2 + size * .65, size * 1.5);
    camera.near = size / 1000; camera.far = size * 20;
    camera.lookAt(0, rise / 2, 0); camera.updateProjectionMatrix(); invalidate();
  }, [camera, invalidate, size, rise]);
  return null;
}
function StairRebarCage({
  inputs,
  run,
  rise,
  t,
  theta,
  designOptions,
}: {
  inputs: StairInputs;
  run: number;
  rise: number;
  t: number;
  theta: number;
  designOptions?: StairDesignOptions;
}) {
  const mainRef = useRef<InstancedMesh>(null);
  const transRef = useRef<InstancedMesh>(null);
  const slopeLen = Math.hypot(run, rise);
  const cov = inputs.coverMm / 1000;
  const dMain = inputs.barDiaMm / 1000;
  const sMain = Math.max(0.08, inputs.barSpacingMm / 1000);
  const dTrans = (designOptions?.transverseDiaMm ?? 10) / 1000;
  const sTrans = Math.max(0.1, (designOptions?.transverseSpacingMm ?? 200) / 1000);
  const mainCount = Math.min(40, Math.max(2, Math.floor((inputs.widthM - 0.08) / sMain) + 1));
  const transCount = Math.min(50, Math.max(2, Math.floor((slopeLen - 0.1) / sTrans) + 1));

  useLayoutEffect(() => {
    const dummy = new Object3D();
    const nx = -Math.sin(theta);
    const ny = Math.cos(theta);
    const offsetNormal = -t + cov + dMain / 2;
    if (mainRef.current) {
      for (let i = 0; i < mainCount; i++) {
        const frac = mainCount > 1 ? i / (mainCount - 1) : 0.5;
        const zPos = -(inputs.widthM / 2 - 0.04) + frac * (inputs.widthM - 0.08);
        const midX = 0 + nx * offsetNormal;
        const midY = rise / 2 + ny * offsetNormal;
        dummy.position.set(midX, midY, zPos);
        dummy.rotation.set(0, 0, theta - Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mainRef.current.setMatrixAt(i, dummy.matrix);
      }
      mainRef.current.instanceMatrix.needsUpdate = true;
    }
    if (transRef.current) {
      const transOffset = -t + cov + dMain + dTrans / 2;
      for (let j = 0; j < transCount; j++) {
        const frac = transCount > 1 ? j / (transCount - 1) : 0.5;
        const xAlong = -run / 2 + frac * run;
        const yAlong = frac * rise;
        dummy.position.set(xAlong + nx * transOffset, yAlong + ny * transOffset, 0);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        transRef.current.setMatrixAt(j, dummy.matrix);
      }
      transRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [inputs.widthM, run, rise, t, theta, cov, dMain, dTrans, mainCount, transCount]);

  return (
    <>
      <instancedMesh ref={mainRef} args={[undefined, undefined, mainCount]} raycast={() => {}}>
        <cylinderGeometry args={[dMain * 0.55, dMain * 0.55, Math.max(0.2, slopeLen - 0.06), 8]} />
        <meshStandardMaterial color="#EF4444" metalness={0.45} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={transRef} args={[undefined, undefined, transCount]} raycast={() => {}}>
        <cylinderGeometry args={[dTrans * 0.55, dTrans * 0.55, Math.max(0.2, inputs.widthM - 0.06), 8]} />
        <meshStandardMaterial color="#10B981" metalness={0.45} roughness={0.35} />
      </instancedMesh>
    </>
  );
}

function StairScene({ inputs, result, xM, onStation, designOptions }: StairVisualsProps) {
  const { points, run, rise, t, theta } = useMemo(() => flightOutline(inputs), [inputs.steps, inputs.goingMm, inputs.riseMm, inputs.waistMm]);
  const geometry = useMemo(() => {
    const shape = new Shape();
    points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    shape.closePath();
    return new ExtrudeGeometry(shape, { depth: inputs.widthM, bevelEnabled: false, steps: 1 });
  }, [points, inputs.widthM]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const lowerL = designOptions?.lowerLandingM ?? 0;
  const upperL = designOptions?.upperLandingM ?? 0;
  const landingH = (designOptions?.landingThicknessMm ?? 175) / 1000;
  const size = Math.max(run + lowerL + upperL, rise, inputs.widthM), symbol = size * .035;
  const soffit = (x: number) => x * Math.tan(theta) - t / Math.cos(theta);
  const physicalX = result.offsetM + xM;
  return <>
    <FitStairCamera run={run + lowerL + upperL} rise={rise} width={inputs.widthM} bearingExtent={run + lowerL + upperL + (inputs.supportLeftMm + inputs.supportRightMm) / 2000} />
    <ambientLight intensity={.85} /><directionalLight position={[size, size * 2, size]} intensity={1.4} />
    <StairRebarCage inputs={inputs} run={run} rise={rise} t={t} theta={theta} designOptions={designOptions} />
    {lowerL > 0 && (
      <mesh position={[-run / 2 - lowerL / 2, -landingH / 2, 0]} raycast={() => {}}>
        <boxGeometry args={[lowerL, landingH, inputs.widthM]} />
        <meshStandardMaterial color="#94A3B8" transparent opacity={0.3} roughness={0.65} depthWrite={false} />
        <Edges color="#38BDF8" />
      </mesh>
    )}
    {upperL > 0 && (
      <mesh position={[run / 2 + upperL / 2, rise - landingH / 2, 0]} raycast={() => {}}>
        <boxGeometry args={[upperL, landingH, inputs.widthM]} />
        <meshStandardMaterial color="#94A3B8" transparent opacity={0.3} roughness={0.65} depthWrite={false} />
        <Edges color="#38BDF8" />
      </mesh>
    )}
    <mesh geometry={geometry} position={[-run / 2, 0, -inputs.widthM / 2]}
      onClick={e => onStation(clamp(e.point.x + run / 2 - result.offsetM, result.spanM))}>
      <meshStandardMaterial color="#94A3B8" transparent opacity={.28} roughness={.65} depthWrite={false} />
      <Edges color="#64748B" threshold={15} />
    </mesh>
    {[{ x: 0, b: inputs.supportLeftMm / 1000 }, { x: run, b: inputs.supportRightMm / 1000 }].map((p, i) =>
      <mesh key={`bearing-${i}`} position={[p.x - run / 2, soffit(p.x) - symbol * 2.8, 0]}>
        <boxGeometry args={[Math.max(p.b, .001), symbol * .5, inputs.widthM * 1.08]} />
        <meshStandardMaterial color="#475569" /><Edges color="#94A3B8" />
      </mesh>)}
    {[result.offsetM, result.offsetM + result.spanM].map((x, i) => <group key={i} position={[x - run / 2, soffit(x), 0]}>
      <mesh position={[0, -symbol, 0]} rotation={[0, Math.PI / 2, 0]}>
        <coneGeometry args={[symbol, symbol * 2, 3]} /><meshStandardMaterial color="#F59E0B" />
      </mesh>
      {i === 1 && [-.55, .55].map(z => <mesh key={z} position={[0, -symbol * 2.3, z * symbol]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[symbol * .3, symbol * .3, symbol * .8, 12]} /><meshStandardMaterial color="#F59E0B" />
      </mesh>)}
    </group>)}
    <mesh name="stair-cut-plane" position={[physicalX - run / 2, physicalX * Math.tan(theta) + (inputs.riseMm / 1000 - t / Math.cos(theta)) / 2, 0]} rotation={[0, Math.PI / 2, 0]} raycast={() => {}}>
      <planeGeometry args={[inputs.widthM + size * .08, t / Math.cos(theta) + inputs.riseMm / 1000 + size * .07]} />
      <meshBasicMaterial color={CUT} transparent opacity={.35} depthWrite={false} side={DoubleSide} /><Edges color={CUT} />
    </mesh>
    <OrbitControls makeDefault target={[0, rise / 2, 0]} enableDamping dampingFactor={.08} minDistance={size * .4} maxDistance={size * 6} />
  </>;
}
function pointerX(e: PointerEvent<SVGSVGElement>, width: number) {
  const matrix = e.currentTarget.getScreenCTM();
  if (matrix && typeof DOMPoint !== 'undefined') return new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()).x;
  const rect = e.currentTarget.getBoundingClientRect();
  return rect.width ? (e.clientX - rect.left) / rect.width * width : 0;
}
function stationKeys(e: KeyboardEvent<SVGSVGElement>, x: number, span: number, select: (x: number) => void) {
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? span : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? x - span / 100 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? x + span / 100 : null;
  if (next !== null) { e.preventDefault(); select(clamp(next, span)); }
}
function StairSchematic({ inputs, result, xM, onStation }: StairVisualsProps) {
  const id = useId().replace(/:/g, '');
  const { points, run, rise, theta, t } = flightOutline(inputs);
  const leftExtent = -inputs.supportLeftMm / 2000;
  const rightExtent = run + inputs.supportRightMm / 2000;
  const scale = Math.min(440 / (rightExtent - leftExtent), 160 / (rise + t / Math.cos(theta)));
  const X = (x: number) => 52 + (x - leftExtent) * scale, Y = (y: number) => 222 - y * scale;
  const soffit = (x: number) => x * Math.tan(theta) - t / Math.cos(theta);
  const cutX = result.offsetM + xM;
  const select = (e: PointerEvent<SVGSVGElement>) => onStation(clamp((pointerX(e, 620) - 52) / scale + leftExtent - result.offsetM, result.spanM));
  return <svg className="stair-schematic" viewBox="0 0 620 320" role="slider" tabIndex={0} aria-label="Stair elevation, select analytical section; lower pin to upper roller. Arrow keys adjust section."
    aria-valuemin={0} aria-valuemax={result.spanM} aria-valuenow={xM} aria-valuetext={`${fmt(xM)} metres from analytical lower support`}
    data-testid="stair-schematic" data-x-m={xM} onKeyDown={e => stationKeys(e, xM, result.spanM, onStation)}
    onPointerDown={select} onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons > 0) select(e); }}>
    <title>Straight stair flight: physical steps, normal waist thickness, idealized bearings and analytical supports</title>
    <defs><pattern id={`stair-hatch-${id}`} width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#64748B" /></pattern></defs>
    <text x="16" y="22">立面 Elevation · X uphill → · Y ↑</text>
    <polygon data-testid="stair-stepped-outline" points={points.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} fill="#94A3B8" fillOpacity=".25" stroke="#64748B" strokeWidth="1.5" />
    <line x1={X(0)} y1={Y(0)} x2={X(run)} y2={Y(rise)} stroke="#64748B" strokeDasharray="4 4" />
    {[{ x: 0, b: inputs.supportLeftMm / 1000 }, { x: run, b: inputs.supportRightMm / 1000 }].map((p, i) =>
      <rect key={i} data-testid={`stair-physical-bearing-${i}`} data-centre-x-m={p.x} data-start-x-m={p.x - p.b / 2} data-end-x-m={p.x + p.b / 2} x={X(p.x - p.b / 2)} y={Y(soffit(p.x)) + 24} width={Math.max(p.b * scale, 1)} height="8" fill={`url(#stair-hatch-${id})`} stroke="#64748B" />)}
    {[result.offsetM, result.offsetM + result.spanM].map((x, i) => <g key={i} data-testid={`stair-support-${i ? 'roller' : 'pin'}`}>
      <path d={`M${X(x)},${Y(soffit(x))} l-9,17 h18 Z`} fill="#F59E0B" fillOpacity=".25" stroke="#F59E0B" />
      {i === 1 && <><circle cx={X(x) - 5} cy={Y(soffit(x)) + 21} r="3" fill="none" stroke="#F59E0B" /><circle cx={X(x) + 5} cy={Y(soffit(x)) + 21} r="3" fill="none" stroke="#F59E0B" /></>}
      <text x={X(x)} y={Y(soffit(x)) + 45} textAnchor={i ? 'end' : 'start'} fontSize="11">{i ? '上 Upper roller' : '下 Lower pin'}</text>
    </g>)}
    <line data-testid="stair-schematic-cut" data-world-x-m={cutX} x1={X(cutX)} x2={X(cutX)} y1={Y(cutX * Math.tan(theta) + inputs.riseMm / 1000) - 10} y2={Y(soffit(cutX)) + 12} stroke={CUT} strokeWidth="2.5" />
    <line x1={X(run) + 28} x2={X(run) + 28} y1={Y(0)} y2={Y(rise)} stroke="#94A3B8" />
    <line x1={X(run) + 22} x2={X(run) + 34} y1={Y(0)} y2={Y(0)} stroke="#94A3B8" />
    <line x1={X(run) + 22} x2={X(run) + 34} y1={Y(rise)} y2={Y(rise)} stroke="#94A3B8" />
    <text x={X(run) + 40} y={(Y(0) + Y(rise)) / 2} fontSize="11" transform={`rotate(-90 ${X(run) + 40} ${(Y(0) + Y(rise)) / 2})`} textAnchor="middle">Floor rise {fmt(rise)} m</text>
    <text x="16" y="278">Physical run {fmt(run)} m · width {fmt(inputs.widthM)} m · waist {fmt(inputs.waistMm, 0)} mm normal to slope</text>
    <text x="16" y="297" fill={CUT}>Analytical x = {fmt(xM)} m · physical X = offset + x = {fmt(cutX)} m</text>
    <text x="16" y="314" fontSize="11">Amber: analytical pin / roller · hatched: physical bearing schematic · no landings modelled</text>
  </svg>;
}
function StairForceDiagram({ force, title, unit, color, result, stations, station, onStation }: {
  force: ForceKey; title: string; unit: string; color: string; result: StairResult; stations: Station[]; station: Station; onStation: (x: number) => void;
}) {
  const left = 42, right = 398, baseline = 102, amplitude = 56;
  const max = Math.max(...stations.map(s => Math.abs(s[force])), 0);
  const X = (x: number) => left + x / result.spanM * (right - left);
  const Y = (v: number) => baseline + (force === 'mKNm' ? 1 : -1) * (max ? v / max * amplitude : 0);
  const curve = stations.map((s, i) => `${i ? 'L' : 'M'}${X(s.xM)},${Y(s[force])}`).join(' ');
  const area = `${curve} L${right},${baseline} L${left},${baseline} Z`;
  const select = (e: PointerEvent<SVGSVGElement>) => onStation(clamp((pointerX(e, 430) - left) / (right - left) * result.spanM, result.spanM));
  const sign = force === 'mKNm' ? '+ sagging ↓' : force === 'vKN' ? '+ V_local ↑' : '+ compression ↑ / − tension';
  return <figure className="stair-force-card">
    <figcaption style={{ color }}>
      <strong>{title}</strong>
      <span data-testid={`stair-header-${force}`}>
        {signed(station[force])} {unit}/m{' '}
        <small className="text-slate-400 font-normal">· |max| {fmt(max, 2)}</small>
      </span>
    </figcaption>
    <svg viewBox="0 0 430 212" className="stair-force-svg" data-testid={`stair-diagram-${force}`} data-x-m={station.xM} data-positive-direction={force === 'mKNm' ? 'down' : 'up'}
      role="slider" tabIndex={0} aria-label={`${title}, ${unit} per metre strip; ${sign}; select analytical station with arrow keys`}
      aria-valuemin={0} aria-valuemax={result.spanM} aria-valuenow={station.xM} aria-valuetext={`x ${fmt(station.xM)} metres, ${signed(station[force])} ${unit} per metre strip`}
      onKeyDown={e => stationKeys(e, station.xM, result.spanM, onStation)} onPointerDown={select}
      onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons > 0) select(e); }}>
      <title>{`${title}: solver actions over the horizontal effective span; independent ordinate scale`}</title>
      <text x="12" y="20" fill={color}>{sign}</text><text x="418" y="20" textAnchor="end">scale ±{fmt(max)} {unit}/m</text>
      {[0, .5, 1].map(f => <g key={f}>
        <line x1={X(f * result.spanM)} x2={X(f * result.spanM)} y1="36" y2="162" stroke="#334155" strokeDasharray="3 4" />
        <text x={X(f * result.spanM)} y="177" textAnchor="middle">{fmt(f * result.spanM)} m</text>
      </g>)}
      <line x1={left} x2={right} y1={baseline} y2={baseline} stroke="#64748B" />
      <text x="12" y={baseline + 4}>0</text>
      <path d={area} fill={color} fillOpacity=".16" /><path data-testid={`stair-curve-${force}`} d={curve} fill="none" stroke={color} strokeWidth="2" />
      <line data-testid={`stair-cut-${force}`} x1={X(station.xM)} x2={X(station.xM)} y1="36" y2="162" stroke={CUT} strokeDasharray="4 3" strokeWidth="1.5" />
      <circle cx={X(station.xM)} cy={Y(station[force])} r="3.5" fill={CUT} />
      {[0, .5, 1].map(f => <text key={f} x={X(f * result.spanM)} y="194" textAnchor="middle" fill={color}>{signed(stairStation(result, f * result.spanM)[force])}</text>)}
      <text x="215" y="209" textAnchor="middle" fontSize="10">Lower → mid / zero → upper · analytical x · independent scale</text>
    </svg>
  </figure>;
}

export function StairVisuals({ inputs, result, xM, onStation, designOptions }: StairVisualsProps) {
  const [webgl, setWebgl] = useState(false), [schematicOnly, setSchematicOnly] = useState(false);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setWebgl(Boolean(gl)); gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { setWebgl(false); }
  }, []);
  const geometryValid = Number.isInteger(inputs.steps) && inputs.steps > 0 && inputs.steps <= 500 &&
    [inputs.riseMm, inputs.goingMm, inputs.widthM, inputs.waistMm].every(n => Number.isFinite(n) && n > 0) &&
    [inputs.supportLeftMm, inputs.supportRightMm].every(n => Number.isFinite(n) && n >= 0);
  const valid = result.valid && geometryValid && [result.spanM, result.runM, result.riseM, result.cos].every(n => Number.isFinite(n) && n > 0) &&
    [result.offsetM, result.sin, result.wULS, result.reactionKN, xM].every(Number.isFinite);
  const stationX = valid ? clamp(xM, result.spanM) : 0;
  const stations = useMemo(() => valid ? Array.from({ length: 101 }, (_, i) => stairStation(result, result.spanM * (i / 100))) : [], [result, valid]);
  const station = valid ? stairStation(result, stationX) : null;
  const actionsValid = station && [station.mKNm, station.vKN, station.nKN].every(Number.isFinite) && stations.every(s => [s.xM, s.mKNm, s.vKN, s.nKN].every(Number.isFinite));
  const active3D = webgl && !schematicOnly && valid && Boolean(actionsValid);
  const select = (x: number) => { if (valid && Number.isFinite(x)) onStation(clamp(x, result.spanM)); };
  const modelProps = { inputs, result, xM: stationX, onStation: select, designOptions };
  const size = Math.max(result.runM, result.riseM, inputs.widthM);
  return <section className="stair-visuals" data-testid="stair-visuals" data-x-m={stationX}>
    <header className="stair-visual-header"><h3>樓梯模型及內力 Stair model & actions</h3><span>1 m strip · straight flight · lower → upper</span></header>
    {!valid || !actionsValid || !station ? <p role="alert" className="stair-invalid" data-testid="stair-visuals-invalid">無效模型 — 不顯示內力 Invalid model — geometry and actions hidden.</p> : <>
      <div className="stair-viewport" data-testid="stair-viewport" data-renderer={active3D ? 'webgl' : 'svg'}>
        {active3D && <div className="stair-screen-only stair-canvas" aria-label="Rotatable straight stair model, X uphill, Y vertical, Z width">
          <StairCanvasBoundary onFailure={() => setWebgl(false)}>
            <Canvas camera={{ position: [size * .85, result.riseM / 2 + size * .65, size * 1.5], fov: 40, near: size / 1000, far: size * 20 }} dpr={[1, 1.5]} frameloop="demand"
              onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', () => setWebgl(false), { once: true }); }}>
              <color attach="background" args={['#020617']} /><StairScene {...modelProps} />
            </Canvas>
          </StairCanvasBoundary>
        </div>}
        <div className={active3D ? 'stair-vector stair-vector-hidden' : 'stair-vector'}><StairSchematic {...modelProps} /></div>
        {webgl && <button type="button" data-testid="stair-toggle-schematic" className="stair-screen-only stair-view-toggle" aria-pressed={schematicOnly} onClick={() => setSchematicOnly(v => !v)}>{schematicOnly ? '3D 模型 Model' : '2D 示意 Schematic'}</button>}
        {active3D && <p className="stair-screen-only stair-orbit-hint">Drag to orbit · X uphill · Y elevation · Z width · click concrete to select section</p>}
      </div>
      <div className="stair-legend" data-testid="stair-model-legend"><span><i className="stair-concrete-key" />Stepped concrete + normal waist</span><span><i className="stair-support-key" />Analytical pin → roller</span><span><i className="stair-cut-key" />Shared cyan section</span></div>
      <p className="stair-model-note">Physical run C = {fmt(inputs.steps * inputs.goingMm / 1000)} m · floor rise = {fmt(inputs.steps * inputs.riseMm / 1000)} m · width = {fmt(inputs.widthM)} m · waist = {fmt(inputs.waistMm, 0)} mm normal to slope. Effective horizontal span = {fmt(result.spanM)} m, lower support offset = {fmt(result.offsetM)} m; upper support X = {fmt(result.offsetM + result.spanM)} m. Grey bearings show input bearing widths schematically; amber symbols are idealized analytical supports, not bearing details or landings. Unequal bearing widths can give unequal end offsets. No reinforcement layout is inferred.</p>
      <dl className="stair-readings" data-testid="stair-station-readings">
        <div><dt>截面 Section x</dt><dd data-testid="stair-reading-x">{fmt(station.xM, 3)} m</dd></div>
        <div><dt>Physical X = offset + x</dt><dd data-testid="stair-reading-world-x">{fmt(result.offsetM + station.xM, 3)} m</dd></div>
        <div><dt>M · sagging +</dt><dd data-testid="stair-reading-m">{signed(station.mKNm)} kN·m/m</dd></div>
        <div><dt>V_local</dt><dd data-testid="stair-reading-v">{signed(station.vKN)} kN/m</dd></div>
        <div><dt>N · compression +</dt><dd data-testid="stair-reading-n">{signed(station.nKN)} kN/m</dd></div>
      </dl>
      <div className="stair-diagram-grid">
        <StairForceDiagram force="mKNm" title="BMD 彎矩圖" unit="kN·m" color="#EF4444" result={result} stations={stations} station={station} onStation={select} />
        <StairForceDiagram force="vKN" title="SFD 局部剪力圖" unit="kN" color="#10B981" result={result} stations={stations} station={station} onStation={select} />
        <StairForceDiagram force="nKN" title="AFD 軸力圖" unit="kN" color="#F59E0B" result={result} stations={stations} station={station} onStation={select} />
      </div>
      <p className="stair-model-note">All actions are per 1 m strip, not full stair width. +M sagging is drawn downward; V_local is local to the inclined flight, not vertical shear; +N compression / −N tension. Values and curves come only from stairStation. Endpoint values are inside-span limits (support jumps excluded). Hover, click or touch any diagram to link the cyan cut; keyboard arrows / Home / End also select x. Geometry and demands only: no capacity, deflection or heatmap.</p>
    </>}
  </section>;
}
export default StairVisuals;
