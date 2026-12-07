import { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { BeamAnalysisResult, BeamInputs, ViewMode3D } from '../types/structural';

interface BeamViewport3DProps {
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  viewMode: ViewMode3D;
  showNeutralAxis: boolean;
  showLoadArrows: boolean;
  hoverX: number | null;
}

function utilToColor(u: number): THREE.Color {
  const c = new THREE.Color();
  if (u <= 0.5) {
    c.lerpColors(new THREE.Color('#0EA5E9'), new THREE.Color('#10B981'), u / 0.5);
  } else if (u <= 0.9) {
    c.lerpColors(new THREE.Color('#10B981'), new THREE.Color('#F59E0B'), (u - 0.5) / 0.4);
  } else {
    c.lerpColors(
      new THREE.Color('#F59E0B'),
      new THREE.Color('#DC2626'),
      Math.min((u - 0.9) / 0.2, 1)
    );
  }
  return c;
}

function interpolateDelta(result: BeamAnalysisResult, x: number): number {
  const stations = result.stations;
  if (stations.length === 0) return 0;
  const clamped = Math.max(0, Math.min(result.totalLengthM, x));
  const idx = (clamped / result.totalLengthM) * (stations.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(i0 + 1, stations.length - 1);
  const t = idx - i0;
  return stations[i0].deltaMm * (1 - t) + stations[i1].deltaMm * t;
}

function interpolateUtil(result: BeamAnalysisResult, x: number): number {
  const stations = result.stations;
  if (stations.length === 0) return 0;
  const clamped = Math.max(0, Math.min(result.totalLengthM, x));
  const idx = (clamped / result.totalLengthM) * (stations.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(i0 + 1, stations.length - 1);
  const t = idx - i0;
  const u0 = Math.max(stations[i0].utilFlexure, stations[i0].utilShear);
  const u1 = Math.max(stations[i1].utilFlexure, stations[i1].utilShear);
  return u0 * (1 - t) + u1 * t;
}

function ConcreteBody({
  inputs,
  result,
  viewMode,
}: {
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  viewMode: ViewMode3D;
}) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;

  const geometry = useMemo(() => {
    const segX = 64;
    const geom = new THREE.BoxGeometry(L, h, b, segX, 4, 2);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    // Visual deflection scale clamped to ~7% of span for crisp readability (threejs-engineering-viz)
    const maxDelta = Math.max(result.maxDeflection_mm, 0.01);
    const targetVisualDrop = viewMode === 'deformed' ? Math.min(L * 0.08, 0.55) : 0;
    const scale = targetVisualDrop / maxDelta;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i); // [-L/2, +L/2]
      const vy = pos.getY(i);
      const xStation = vx + L / 2;
      const deltaMm = interpolateDelta(result, xStation);

      if (viewMode === 'deformed') {
        pos.setY(i, vy - deltaMm * scale);
      }

      const u = interpolateUtil(result, xStation);
      const col = viewMode === 'heatmap' ? utilToColor(u) : new THREE.Color('#94A3B8');
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, [L, h, b, result, viewMode]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const opacity = viewMode === 'rebar' ? 0.26 : viewMode === 'deformed' ? 0.45 : 0.86;

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          vertexColors
          transparent={viewMode !== 'heatmap'}
          opacity={opacity}
          roughness={0.55}
          metalness={0.08}
          depthWrite={viewMode === 'heatmap'}
        />
      </mesh>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={viewMode === 'heatmap' ? '#1E293B' : '#CBD5E1'}
          wireframe
          transparent
          opacity={viewMode === 'heatmap' ? 0.12 : 0.22}
        />
      </mesh>
    </group>
  );
}

function RebarCage({
  inputs,
  result,
  viewMode,
}: {
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  viewMode: ViewMode3D;
}) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;
  const cover = inputs.coverMm / 1000;
  const barR = Math.max((inputs.mainBarDia / 1000) * 0.65, 0.011);
  const linkR = Math.max((inputs.linkDia / 1000) * 0.55, 0.0055);

  const linkH = Math.max(h - 2 * cover, 0.08);
  const linkW = Math.max(b - 2 * cover, 0.08);
  const svM = Math.max(result.shear.sv_mm / 1000, 0.075);

  const linkPositionsX = useMemo(() => {
    const start = -L / 2 + 0.08;
    const end = L / 2 - 0.08;
    const arr: number[] = [];
    for (let x = start; x <= end + 1e-6; x += svM) {
      arr.push(x);
    }
    return arr;
  }, [L, svM]);

  // InstancedMesh for 4 sides of rectangular closed stirrups (60 FPS rule)
  const topRef = useRef<THREE.InstancedMesh>(null);
  const botRef = useRef<THREE.InstancedMesh>(null);
  const leftRef = useRef<THREE.InstancedMesh>(null);
  const rightRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const maxDelta = Math.max(result.maxDeflection_mm, 0.01);
    const scale = viewMode === 'deformed' ? Math.min(L * 0.08, 0.55) / maxDelta : 0;

    linkPositionsX.forEach((x, idx) => {
      const yShift = viewMode === 'deformed' ? -interpolateDelta(result, x + L / 2) * scale : 0;

      // Top & bottom horizontal legs along Z
      dummy.position.set(x, linkH / 2 + yShift, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      topRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, -linkH / 2 + yShift, 0);
      dummy.updateMatrix();
      botRef.current?.setMatrixAt(idx, dummy.matrix);

      // Left & right vertical legs along Y
      dummy.position.set(x, yShift, -linkW / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      leftRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, yShift, linkW / 2);
      dummy.updateMatrix();
      rightRef.current?.setMatrixAt(idx, dummy.matrix);
    });

    [topRef, botRef, leftRef, rightRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [linkPositionsX, linkH, linkW, result, viewMode, L]);

  // Main bars Z distribution
  const bottomCount = Math.min(result.flexure.barCount, 8);
  const topCount = Math.min(Math.max(result.flexure.compBarCount, 2), 6);

  const zCoords = (count: number) => {
    const innerW = Math.max(linkW - 2 * barR - 0.01, 0.04);
    if (count <= 1) return [0];
    return Array.from({ length: count }, (_, i) => -innerW / 2 + (innerW * i) / (count - 1));
  };

  const isHoggingGoverning = inputs.supportType === 'cantilever';
  const bottomColor = isHoggingGoverning ? '#3B82F6' : '#EF4444';
  const topColor =
    isHoggingGoverning || inputs.supportType === 'two-span-continuous'
      ? '#EF4444'
      : '#3B82F6';

  if (viewMode === 'heatmap') return null;

  return (
    <group>
      {/* Bottom longitudinal bars */}
      {zCoords(bottomCount).map((z, idx) => (
        <mesh
          key={`bot-${idx}`}
          position={[0, -linkH / 2 + barR + linkR, z]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[barR, barR, L - 0.06, 10]} />
          <meshStandardMaterial color={bottomColor} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}

      {/* Top longitudinal bars */}
      {zCoords(topCount).map((z, idx) => (
        <mesh
          key={`top-${idx}`}
          position={[0, linkH / 2 - barR - linkR, z]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[barR, barR, L - 0.06, 10]} />
          <meshStandardMaterial color={topColor} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}

      {/* InstancedMesh closed shear links (green #10B981) */}
      <instancedMesh
        ref={topRef}
        args={[undefined, undefined, linkPositionsX.length]}
        key={`lt-${linkPositionsX.length}`}
      >
        <cylinderGeometry args={[linkR, linkR, linkW, 6]} />
        <meshStandardMaterial color="#10B981" metalness={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh
        ref={botRef}
        args={[undefined, undefined, linkPositionsX.length]}
        key={`lb-${linkPositionsX.length}`}
      >
        <cylinderGeometry args={[linkR, linkR, linkW, 6]} />
        <meshStandardMaterial color="#10B981" metalness={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh
        ref={leftRef}
        args={[undefined, undefined, linkPositionsX.length]}
        key={`ll-${linkPositionsX.length}`}
      >
        <cylinderGeometry args={[linkR, linkR, linkH, 6]} />
        <meshStandardMaterial color="#10B981" metalness={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh
        ref={rightRef}
        args={[undefined, undefined, linkPositionsX.length]}
        key={`lr-${linkPositionsX.length}`}
      >
        <cylinderGeometry args={[linkR, linkR, linkH, 6]} />
        <meshStandardMaterial color="#10B981" metalness={0.5} roughness={0.35} />
      </instancedMesh>
    </group>
  );
}

function Supports({ inputs, result }: { inputs: BeamInputs; result: BeamAnalysisResult }) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;

  if (inputs.supportType === 'cantilever') {
    return (
      <mesh position={[-L / 2 - 0.18, 0, 0]}>
        <boxGeometry args={[0.36, h * 1.9, b * 1.6]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
    );
  }

  const supportXs =
    inputs.supportType === 'simply-supported'
      ? [-L / 2 + 0.08, L / 2 - 0.08]
      : [-L / 2 + 0.08, 0, L / 2 - 0.08];

  return (
    <group>
      {supportXs.map((sx, idx) => (
        <mesh key={idx} position={[sx, -h / 2 - 0.22, 0]}>
          <coneGeometry args={[0.24, 0.44, 4]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function LoadArrows({ inputs, result }: { inputs: BeamInputs; result: BeamAnalysisResult }) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const count = Math.max(7, Math.min(19, Math.round(L * 1.6)));
  const xs = Array.from({ length: count }, (_, i) => -L / 2 + (L * i) / (count - 1));
  const arrowLen = Math.min(0.65, Math.max(0.28, result.wd_kNm / 160));

  const ptXs =
    result.Pd_kN > 0.1
      ? inputs.supportType === 'cantilever'
        ? [L / 2 - 0.05]
        : inputs.supportType === 'simply-supported'
        ? [0]
        : [-L / 4, L / 4]
      : [];

  return (
    <group>
      {xs.map((x, i) => (
        <group key={i} position={[x, h / 2 + arrowLen / 2 + 0.06, 0]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.012, arrowLen, 6]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
          <mesh position={[0, -arrowLen / 2 - 0.04, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.038, 0.09, 8]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
        </group>
      ))}
      {ptXs.map((px, i) => (
        <group key={`pt-${i}`} position={[px, h / 2 + arrowLen + 0.35, 0]}>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.55, 8]} />
            <meshStandardMaterial color="#F43F5E" />
          </mesh>
          <mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.08, 0.18, 10]} />
            <meshStandardMaterial color="#F43F5E" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function BeamViewport3D({
  inputs,
  result,
  viewMode,
  showNeutralAxis,
  showLoadArrows,
  hoverX,
}: BeamViewport3DProps) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;
  const naFromTopM = result.flexure.x_mm / 1000;
  const naY =
    inputs.supportType === 'cantilever' ? -h / 2 + naFromTopM : h / 2 - naFromTopM;

  const camDist = Math.max(L * 0.92, 5.2);

  return (
    <div className="relative h-full w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
      <Canvas
        camera={{ position: [camDist * 0.55, camDist * 0.36, camDist * 0.82], fov: 38 }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#090E1A']} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[10, 14, 10]} intensity={1.1} />
        <directionalLight position={[-8, -6, -8]} intensity={0.35} />

        <ConcreteBody inputs={inputs} result={result} viewMode={viewMode} />
        <RebarCage inputs={inputs} result={result} viewMode={viewMode} />
        <Supports inputs={inputs} result={result} />
        {showLoadArrows && <LoadArrows inputs={inputs} result={result} />}

        {/* Neutral axis plane (amber #F59E0B) */}
        {showNeutralAxis && (
          <mesh position={[0, naY, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[L, b * 1.15]} />
            <meshBasicMaterial
              color="#F59E0B"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {/* Synchronized Hover Cutting Plane (#38BDF8) */}
        {hoverX !== null && (
          <group position={[hoverX - L / 2, 0, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[b * 1.7, h * 1.7]} />
              <meshBasicMaterial
                color="#38BDF8"
                transparent
                opacity={0.32}
                side={THREE.DoubleSide}
              />
            </mesh>
            <Html position={[0, h * 0.95, 0]} center distanceFactor={10}>
              <div className="pointer-events-none whitespace-nowrap rounded bg-sky-500/95 px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-950 shadow">
                x = {hoverX.toFixed(2)} m
              </div>
            </Html>
          </group>
        )}

        <Grid
          position={[0, -h / 2 - 0.45, 0]}
          args={[30, 30]}
          cellSize={0.5}
          cellColor="#1E293B"
          sectionSize={2}
          sectionColor="#334155"
          fadeDistance={24}
        />
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>

      {/* Legend Overlay */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-900/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur border border-slate-800">
        {viewMode === 'heatmap' ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> 低應力 (&lt;50%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 高利用率 (50–90%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> 超限 (&gt;100%)
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> 受拉主筋 ({result.flexure.barCount}T{inputs.mainBarDia})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> 受壓／架立筋 ({result.flexure.compBarCount}T{inputs.mainBarDia})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 抗剪箍筋 (T{inputs.linkDia}-{result.shear.sv_mm})
            </span>
          </>
        )}
      </div>
    </div>
  );
}
