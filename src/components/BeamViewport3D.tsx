import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { finishInstanceUpdate, InstancedPrimitive, ViewportDemandRuntime, type PrimitiveInstance } from './viewportGeometryRuntime';
import { OrbitControls, Grid, Html } from '@react-three/drei';
import * as THREE from 'three';
import type {
  BeamAnalysisResult,
  BeamEndSupport,
  BeamInputs,
  Language,
  ViewMode3D,
} from '../types/structural';
import { tdlIntensityAt, type BeamShearDesignOutput } from '../engine/beamSolver';
import { sampleBeamStations } from '../engine/beamStationSampling';
import { BeamStationScene } from './BeamStationScene';
import { beamSideLabel, resolveBeamSection, type BeamSectionIdentity } from '../engine/beamSectionSelection';
import { UI_STRINGS } from '../i18n/translations';

interface BeamViewport3DProps {
  visible?: boolean;
  lang: Language;
  inputs: BeamInputs;
  result: BeamAnalysisResult;
  viewMode: ViewMode3D;
  showNeutralAxis: boolean;
  showLoadArrows: boolean;
  hoverX: number | null;
  selectedSection?: BeamSectionIdentity | null;
  onSelectStation?: (x: number) => void;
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
  return sampleBeamStations(result.stations, x, s => s.deltaMm);
}

function interpolateUtil(result: BeamAnalysisResult, x: number): number {
  return sampleBeamStations(result.stations, x, s => Math.max(s.utilFlexure, s.utilShear));
}

function buildDeformedColoredBox(
  L: number,
  hBox: number,
  bBox: number,
  yOffset: number,
  zOffset: number,
  segX: number,
  result: BeamAnalysisResult | null,
  viewMode: ViewMode3D,
  maxSpanM: number
) {
  const geom = new THREE.BoxGeometry(L, hBox, bBox, segX, 3, 2);
  geom.translate(0, yOffset, zOffset);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  // Ordinary rebar view needs no solver station sampling or per-vertex Color allocation.
  const baseColor = new THREE.Color('#94A3B8');
  const samples = new Map<number, { delta: number; color: THREE.Color }>();
  const maxDelta = Math.max(result?.maxDeflection_mm ?? 0, 0.01);
  const targetVisualDrop = viewMode === 'deformed' ? Math.min(maxSpanM * 0.09, 0.55) : 0;
  const scale = targetVisualDrop / maxDelta;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const xStation = vx + L / 2;
    let sample = samples.get(xStation);
    if (!sample) {
      sample = {
        delta: viewMode === 'deformed' ? interpolateDelta(result!, xStation) : 0,
        color: viewMode === 'heatmap' ? utilToColor(interpolateUtil(result!, xStation)) : baseColor,
      };
      samples.set(xStation, sample);
    }
    const deltaMm = sample.delta;

    if (viewMode === 'deformed') {
      pos.setY(i, vy - deltaMm * scale);
    }

    const col = sample.color;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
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
  const bw = inputs.widthMm / 1000;
  const beff = result.effectiveFlangeWidthMm / 1000;
  const hf = result.flangeThicknessMm / 1000;
  const isFlanged = result.sectionType !== 'rectangular' && beff > bw + 0.01 && hf > 0.01;
  const maxSpanM = Math.max(...result.spanLengthsM);

  const geometryResult = viewMode === 'rebar' ? null : result;
  const sectionType = result.sectionType;
  const spanCount = result.spanCount;
  const { webGeom, flangeGeom } = useMemo(() => {
    const segX = Math.min(180, Math.max(64, spanCount * 36));
    if (!isFlanged) {
      return {
        webGeom: buildDeformedColoredBox(L, h, bw, 0, 0, segX, geometryResult, viewMode, maxSpanM),
        flangeGeom: null,
      };
    }

    // Stem below flange (so zero overlapping translucent Z-fighting!)
    const stemH = Math.max(0.05, h - hf);
    const stemY = -h / 2 + stemH / 2;
    const flangeY = h / 2 - hf / 2;
    // T-Beam centered at z=0; L-Beam extends on +Z side (from -bw/2 to -bw/2 + beff)
    const flangeZ = sectionType === 'l-beam' ? (beff - bw) / 2 : 0;

    return {
      webGeom: buildDeformedColoredBox(L, stemH, bw, stemY, 0, segX, geometryResult, viewMode, maxSpanM),
      flangeGeom: buildDeformedColoredBox(
        L,
        hf,
        beff,
        flangeY,
        flangeZ,
        segX,
        geometryResult,
        viewMode,
        maxSpanM
      ),
    };
  }, [L, h, bw, beff, hf, isFlanged, geometryResult, sectionType, spanCount, viewMode, maxSpanM]);

  useEffect(() => {
    return () => {
      webGeom.dispose();
      flangeGeom?.dispose();
    };
  }, [webGeom, flangeGeom]);

  const opacity = viewMode === 'rebar' ? 0.25 : viewMode === 'deformed' ? 0.45 : 0.86;

  return (
    <group>
      <mesh geometry={webGeom}>
        <meshStandardMaterial
          vertexColors
          transparent={viewMode !== 'heatmap'}
          opacity={opacity}
          roughness={0.55}
          metalness={0.08}
          depthWrite={viewMode === 'heatmap'}
        />
      </mesh>
      <mesh geometry={webGeom}>
        <meshBasicMaterial
          color={viewMode === 'heatmap' ? '#1E293B' : '#CBD5E1'}
          wireframe
          transparent
          opacity={viewMode === 'heatmap' ? 0.12 : 0.2}
        />
      </mesh>

      {flangeGeom && (
        <>
          <mesh geometry={flangeGeom}>
            <meshStandardMaterial
              vertexColors
              transparent={viewMode !== 'heatmap'}
              opacity={opacity}
              roughness={0.55}
              metalness={0.08}
              depthWrite={viewMode === 'heatmap'}
            />
          </mesh>
          <mesh geometry={flangeGeom}>
            <meshBasicMaterial
              color={viewMode === 'heatmap' ? '#1E293B' : '#FDE68A'}
              wireframe
              transparent
              opacity={viewMode === 'heatmap' ? 0.12 : 0.24}
            />
          </mesh>
        </>
      )}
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
  const bw = inputs.widthMm / 1000;
  const beff = result.effectiveFlangeWidthMm / 1000;
  const hf = result.flangeThicknessMm / 1000;
  const isFlanged = result.sectionType !== 'rectangular' && beff > bw + 0.01 && hf > 0.01;
  const cover = inputs.coverMm / 1000;
  const mainBarR = Math.max((inputs.mainBarDia / 1000) * 0.65, 0.009);
  const compBarR = Math.max((inputs.compBarDia / 1000) * 0.65, 0.008);
  const linkR = Math.max((inputs.linkDia / 1000) * 0.55, 0.005);

  const linkH = Math.max(h - 2 * cover, 0.08);
  const linkW = Math.max(bw - 2 * cover, 0.08);
  const svM = Math.max(result.shear.sv_mm / 1000, 0.075);
  const maxSpanM = Math.max(...result.spanLengthsM);

  const linkPositionsX = useMemo(() => {
    const start = -L / 2 + 0.08;
    const end = L / 2 - 0.08;
    const step = Math.max(svM, (end - start) / 260);
    const arr: number[] = [];
    for (let x = start; x <= end + 1e-6; x += step) {
      arr.push(x);
    }
    return arr;
  }, [L, svM]);

  const flangeBarPositionsX = useMemo(() => {
    if (!isFlanged) return [];
    const start = -L / 2 + 0.12;
    const end = L / 2 - 0.12;
    const step = Math.max(0.25, (end - start) / 90);
    const arr: number[] = [];
    for (let x = start; x <= end + 1e-6; x += step) arr.push(x);
    return arr;
  }, [L, isFlanged]);

  const deformationResult = viewMode === 'deformed' ? result : null;
  const sectionType = result.sectionType;
  const cageVisible = viewMode !== 'heatmap' && (result.shear as BeamShearDesignOutput).linkProvisionOk !== false;
  const invalidate = useThree(state => state.invalidate);
  const topRef = useRef<THREE.InstancedMesh>(null);
  const botRef = useRef<THREE.InstancedMesh>(null);
  const leftRef = useRef<THREE.InstancedMesh>(null);
  const rightRef = useRef<THREE.InstancedMesh>(null);
  const flangeBarRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!cageVisible) return;
    const dummy = new THREE.Object3D();
    const maxDelta = Math.max(deformationResult?.maxDeflection_mm ?? 0, 0.01);
    const scale = viewMode === 'deformed' ? Math.min(maxSpanM * 0.09, 0.55) / maxDelta : 0;

    linkPositionsX.forEach((x, idx) => {
      const yShift = viewMode === 'deformed' ? -interpolateDelta(deformationResult!, x + L / 2) * scale : 0;

      dummy.position.set(x, linkH / 2 + yShift, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      topRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, -linkH / 2 + yShift, 0);
      dummy.updateMatrix();
      botRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, yShift, -linkW / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      leftRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, yShift, linkW / 2);
      dummy.updateMatrix();
      rightRef.current?.setMatrixAt(idx, dummy.matrix);
    });

    if (isFlanged && flangeBarRef.current) {
      const flangeZCenter = sectionType === 'l-beam' ? (beff - bw) / 2 : 0;
      const flangeBarY = h / 2 - cover - 0.012;
      flangeBarPositionsX.forEach((x, idx) => {
        const yShift = viewMode === 'deformed' ? -interpolateDelta(deformationResult!, x + L / 2) * scale : 0;
        dummy.position.set(x, flangeBarY + yShift, flangeZCenter);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        flangeBarRef.current?.setMatrixAt(idx, dummy.matrix);
      });
      finishInstanceUpdate(flangeBarRef.current);
    }

    [topRef, botRef, leftRef, rightRef].forEach((r) => {
      finishInstanceUpdate(r.current);
    });
    invalidate();
  }, [
    invalidate,
    linkPositionsX,
    flangeBarPositionsX,
    linkH,
    linkW,
    linkR,
    deformationResult,
    sectionType,
    cageVisible,
    viewMode,
    L,
    maxSpanM,
    isFlanged,
    beff,
    bw,
    h,
    cover,
  ]);

  const bottomCount = Math.min(result.flexure.barCount, 12);
  const topCount = Math.min(Math.max(result.flexure.compBarCount, 2), 10);

  const zCoords = (count: number, r: number) => {
    const innerW = Math.max(linkW - 2 * r - 0.01, 0.04);
    if (count <= 1) return [0];
    return Array.from({ length: count }, (_, i) => -innerW / 2 + (innerW * i) / (count - 1));
  };

  const isHoggingOnly = result.rightSupport === 'free';
  const hasHogging =
    isHoggingOnly ||
    result.spanCount > 1 ||
    result.leftSupport === 'fixed' ||
    result.rightSupport === 'fixed';
  const bottomColor = isHoggingOnly ? '#3B82F6' : '#EF4444';
  const topColor = hasHogging ? '#EF4444' : '#3B82F6';

  const bottomBars = useMemo<PrimitiveInstance[]>(() => zCoords(bottomCount, mainBarR).map(z => ({
    position: [0, -linkH / 2 + mainBarR + linkR, z], rotation: [0, 0, Math.PI / 2],
  })), [bottomCount, mainBarR, linkH, linkW, linkR]);
  const topBars = useMemo<PrimitiveInstance[]>(() => zCoords(topCount, compBarR).map(z => ({
    position: [0, linkH / 2 - compBarR - linkR, z], rotation: [0, 0, Math.PI / 2],
  })), [topCount, compBarR, linkH, linkW, linkR]);

  // Never draw a plausible cage from a rejected 75 mm software-floor pitch.
  if (!cageVisible) return null;

  return (
    <group>
      {/* Main bars retain the original straight geometry in every view mode. */}
      <InstancedPrimitive instances={bottomBars} radius={mainBarR} length={L - 0.06}
        segments={10} color={bottomColor} metalness={0.6} roughness={0.3} />
      <InstancedPrimitive instances={topBars} radius={compBarR} length={L - 0.06}
        segments={10} color={topColor} metalness={0.6} roughness={0.3} />

      {/* Transverse Flange Reinforcement (Cl. 5.2.1.2 / Table 9.1) */}
      {isFlanged && flangeBarPositionsX.length > 0 && (
        <instancedMesh
          ref={flangeBarRef}
          args={[undefined, undefined, flangeBarPositionsX.length]}
          key={`flb-${flangeBarPositionsX.length}-${beff.toFixed(2)}`}
        >
          <cylinderGeometry args={[0.0055, 0.0055, Math.max(beff - 2 * cover, 0.1), 6]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.55} roughness={0.35} />
        </instancedMesh>
      )}

      {/* InstancedMesh closed shear links (#10B981) */}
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

function SupportNode3D({
  xPos,
  h,
  b,
  kind,
  side,
}: {
  xPos: number;
  h: number;
  b: number;
  kind: BeamEndSupport;
  side: 'left' | 'right' | 'interior';
}) {
  if (kind === 'free') return null;

  if (kind === 'fixed') {
    const dir = side === 'left' ? -1 : 1;
    return (
      <group position={[xPos + dir * 0.19, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.38, h * 1.85, Math.max(b * 1.65, 0.5)]} />
          <meshStandardMaterial color="#334155" roughness={0.8} metalness={0.15} />
        </mesh>
        <mesh position={[-dir * 0.195, 0, 0]}>
          <boxGeometry args={[0.02, h * 1.9, Math.max(b * 1.7, 0.52)]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (kind === 'roller') {
    return (
      <group position={[xPos, -h / 2, 0]}>
        <mesh position={[0, -0.17, 0]}>
          <coneGeometry args={[0.2, 0.34, 4]} />
          <meshStandardMaterial color="#64748B" roughness={0.65} />
        </mesh>
        <mesh position={[-0.1, -0.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, Math.max(b * 0.9, 0.25), 12]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.1, -0.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, Math.max(b * 0.9, 0.25), 12]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.46, 0]}>
          <boxGeometry args={[0.48, 0.04, Math.max(b * 1.1, 0.32)]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  // Pinned support
  return (
    <group position={[xPos, -h / 2, 0]}>
      <mesh position={[0, -0.21, 0]}>
        <coneGeometry args={[0.23, 0.42, 4]} />
        <meshStandardMaterial color="#475569" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.44, 0]}>
        <boxGeometry args={[0.5, 0.05, Math.max(b * 1.1, 0.32)]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Supports({ inputs, result }: { inputs: BeamInputs; result: BeamAnalysisResult }) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;

  return (
    <group>
      {result.supportPositionsM.map((sxM, idx) => {
        const isLeft = idx === 0;
        const isRight = idx === result.supportPositionsM.length - 1 && result.rightSupport !== 'free';
        const kind: BeamEndSupport = isLeft
          ? result.leftSupport
          : isRight
          ? result.rightSupport
          : 'pinned';
        const xPos =
          kind === 'fixed'
            ? sxM - L / 2
            : Math.max(0.08, Math.min(L - 0.08, sxM)) - L / 2;
        return (
          <SupportNode3D
            key={idx}
            xPos={xPos}
            h={h}
            b={b}
            kind={kind}
            side={isLeft ? 'left' : isRight ? 'right' : 'interior'}
          />
        );
      })}
    </group>
  );
}

function LoadArrows({ inputs, result }: { inputs: BeamInputs; result: BeamAnalysisResult }) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;

  const { udlLen, udlShafts, udlHeads, tdlShafts, tdlHeads } = useMemo(() => {
    const udlCount = Math.max(7, Math.min(35, Math.round(L * 1.4)));
    const udlXs = Array.from({ length: udlCount }, (_, i) => -L / 2 + (L * i) / (udlCount - 1));
    const udlLen = result.wd_kNm > 0.1 ? Math.min(0.62, Math.max(0.24, result.wd_kNm / 160)) : 0;

    // TDL arrows respecting exact unequal span lengths
    const tdlArrows: { x: number; len: number }[] = [];
    if (result.tdlPeakWd_kNm > 0.1) {
      const perSpanPts = 9;
      const maxTdlLen = Math.min(0.7, Math.max(0.26, result.tdlPeakWd_kNm / 140));
      let xOffset = 0;
      for (let sp = 0; sp < result.spanLengthsM.length; sp++) {
        const spanL = result.spanLengthsM[sp];
        for (let j = 0; j < perSpanPts; j++) {
          const xi = (spanL * j) / (perSpanPts - 1);
          const q = tdlIntensityAt(xi, spanL, result.tdlPeakWd_kNm, inputs.tdlShape);
          const frac = q / result.tdlPeakWd_kNm;
          if (frac > 0.06) {
            tdlArrows.push({
              x: xOffset + xi - L / 2,
              len: maxTdlLen * frac,
            });
          }
        }
        xOffset += spanL;
      }
    }

    return {
      udlLen,
      udlShafts: udlLen > 0 ? udlXs.map(x => ({ position: [x, h / 2 + udlLen / 2 + 0.06, 0] as [number, number, number] })) : [],
      udlHeads: udlLen > 0 ? udlXs.map(x => ({ position: [x, h / 2 + 0.02, 0] as [number, number, number], rotation: [Math.PI, 0, 0] as [number, number, number] })) : [],
      tdlShafts: tdlArrows.map(a => ({ position: [a.x, h / 2 + udlLen + a.len / 2 + 0.14, 0.06] as [number, number, number], scale: [1, a.len, 1] as [number, number, number] })),
      tdlHeads: tdlArrows.map(a => ({ position: [a.x, h / 2 + udlLen + 0.105, 0.06] as [number, number, number], rotation: [Math.PI, 0, 0] as [number, number, number] })),
    };
  }, [L, h, result.wd_kNm, result.tdlPeakWd_kNm, result.spanLengthsM, inputs.tdlShape]);

  const hasPoint = result.Pd_kN > 0.1;
  const ptX = result.pointLoadPosClampedM - L / 2;

  return (
    <group>
      <InstancedPrimitive instances={udlShafts} radius={0.012} length={udlLen} segments={6} color="#F59E0B" />
      <InstancedPrimitive instances={udlHeads} shape="cone" radius={0.036} length={0.085} segments={8} color="#F59E0B" />
      <InstancedPrimitive instances={tdlShafts} radius={0.014} length={1} segments={6} color="#A855F7" />
      <InstancedPrimitive instances={tdlHeads} shape="cone" radius={0.038} length={0.08} segments={8} color="#A855F7" />

      {hasPoint && (
        <group position={[ptX, h / 2 + udlLen + 0.55, -0.04]}>
          <mesh>
            <cylinderGeometry args={[0.032, 0.032, 0.65, 10]} />
            <meshStandardMaterial color="#F43F5E" />
          </mesh>
          <mesh position={[0, -0.38, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.09, 0.2, 10]} />
            <meshStandardMaterial color="#F43F5E" />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function BeamViewport3D({
  visible = true,
  lang,
  inputs,
  result,
  viewMode,
  showNeutralAxis,
  showLoadArrows,
  hoverX,
  selectedSection,
  onSelectStation = () => {},
}: BeamViewport3DProps) {
  const t = UI_STRINGS[lang];
  const telemetry = useRef<HTMLDivElement>(null);
  const section = resolveBeamSection(result, hoverX, selectedSection);
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const bw = inputs.widthMm / 1000;
  const beff = result.effectiveFlangeWidthMm / 1000;
  const naFromCompM = result.flexure.x_mm / 1000;
  const naY =
    result.governingFlexureZone === 'hogging' ? -h / 2 + naFromCompM : h / 2 - naFromCompM;

  const camDist = Math.max(L * 0.85, 5.2);
  const camera = useMemo(() => ({ position: [camDist * 0.52, camDist * 0.34, camDist * 0.84] as [number, number, number], fov: 38 }), [camDist]);

  return (
    <div className="relative h-full w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
      <Canvas
        frameloop={visible ? 'demand' : 'never'}
        camera={camera}
        dpr={[1, 2]}
      >
        <ViewportDemandRuntime visible={visible} />
        <color attach="background" args={['#090E1A']} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[12, 16, 12]} intensity={1.1} />
        <directionalLight position={[-10, -6, -10]} intensity={0.35} />

        <ConcreteBody inputs={inputs} result={result} viewMode={viewMode} />
        <RebarCage inputs={inputs} result={result} viewMode={viewMode} />
        <Supports inputs={inputs} result={result} />
        {showLoadArrows && <LoadArrows inputs={inputs} result={result} />}
        {inputs.isTransferBeam && result.transferBeam && (
          <TransferBeam3DOverlay inputs={inputs} result={result} />
        )}

        {/* Neutral axis plane (amber #F59E0B) */}
        {showNeutralAxis && (
          <mesh position={[0, naY, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[L, Math.max(bw, beff) * 1.1]} />
            <meshBasicMaterial
              color="#F59E0B"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        <BeamStationScene result={result} x={hoverX} selectedSection={selectedSection} width={Math.max(bw, beff)} height={h} onSelect={onSelectStation} telemetry={telemetry} />
        {section && <Html position={[section.worldX, h * 0.95, 0]} center distanceFactor={10}>
          <div className="pointer-events-none whitespace-nowrap rounded bg-sky-500/95 px-2 py-0.5 text-[10px] font-mono text-slate-950">
            x = {section.sample.x.toFixed(2)} m · <span data-testid="beam-3d-station-side" data-side={section.side}>{beamSideLabel(section.side)}</span>
          </div>
        </Html>}

        <Grid
          position={[0, -h / 2 - 0.5, 0]}
          args={[Math.max(30, L * 1.8), Math.max(30, L * 1.8)]}
          cellSize={0.5}
          cellColor="#1E293B"
          sectionSize={2}
          sectionColor="#334155"
          fadeDistance={Math.max(24, L * 1.6)}
        />
        <OrbitControls makeDefault enabled={visible} enableDamping dampingFactor={0.08} />
      </Canvas>

      <div ref={telemetry} data-testid="beam-scene-telemetry" className="hidden" />

      {/* Top-Left Section & Supports HUD Badge */}
      <div data-testid="beam-design-section-hud" className="pointer-events-none absolute top-2.5 left-3 right-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/85 px-2.5 py-1 text-[11px] font-mono text-slate-200 backdrop-blur border border-slate-800">
        <span className="font-bold text-amber-300">
          {result.sectionType === 'rectangular'
            ? `RECT ${inputs.widthMm}×${inputs.depthMm} mm`
            : `${result.sectionType.toUpperCase()} 設計有效寬 Design beff=${result.effectiveFlangeWidthMm.toFixed(0)} × hf=${result.flangeThicknessMm} / bw=${inputs.widthMm}×h=${inputs.depthMm} mm`}
        </span>
        {result.transferBeam && (
          <>
            <span className="text-slate-500">|</span>
            <span className="font-bold text-amber-400">
              TRANSFER BEAM · STM θ={result.transferBeam.thetaLeftDeg.toFixed(1)}°
            </span>
          </>
        )}
        <span className="text-slate-500">|</span>
        <span className="text-sky-300">
          {result.leftSupport.toUpperCase()}–{result.rightSupport.toUpperCase()}
        </span>
        <span className="text-slate-500">|</span>
        <span className="text-emerald-300">
          {result.loadCaseResults.length} Case{result.loadCaseResults.length > 1 ? 's' : ''} Env
        </span>
        {result.sectionType !== 'rectangular' && <span data-testid="beam-self-weight-hud" className="basis-full text-[10px] text-slate-300">
          自重寬 SW width={result.selfWeightFlangeWidthMm.toFixed(0)} mm · A_sw={result.selfWeightAreaMm2.toFixed(0)} mm² · sw={result.selfWeight_kNm.toFixed(2)} kN/m
          {' '}({result.selfWeightWidthAssumed ? '暫用 beff / provisional fallback' : '獨立輸入 / separate input'})
          <span className="block text-slate-400">3D 僅示設計有效翼緣；分配荷載板帶非配筋模型。3D shows effective design flange only; allocated loading strip is not rendered as rebar.</span>
        </span>}
      </div>

      {/* Bottom Legend Overlay */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-900/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur border border-slate-800">
        {viewMode === 'heatmap' ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> {t.legendLowStress}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> {t.legendHighUtil}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> {t.legendOverlimit}
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> {t.legendTensionBar} (
              {result.flexure.mainBarLabel})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> {t.legendCompBar} (
              {result.flexure.compBarLabel})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {t.legendShearLink} (
              {result.shear.linkLabel})
            </span>
            {(result.shear as BeamShearDesignOutput).linkProvisionOk === false && (
              <span className="text-red-300">配筋籠已隱藏：箍筋方案不成立 / Cage hidden: rejected shear-link design</span>
            )}
            {result.sectionType !== 'rectangular' && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> 有效翼緣筋 Effective-Flange Bars
              </span>
            )}
            {result.tdlPeakWd_kNm > 0.1 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-purple-500" /> {t.legendTdl}
              </span>
            )}
            {result.Pd_kN > 0.1 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> {t.legendPointLoad} @
                {result.pointLoadPosClampedM.toFixed(2)}m
              </span>
            )}
            {result.transferBeam && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Cl. 6.9 STM 斜壓桿 Strut &amp; Tie
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TransferBeam3DOverlay({
  inputs,
  result,
}: {
  inputs: BeamInputs;
  result: BeamAnalysisResult;
}) {
  const L = result.totalLengthM;
  const h = inputs.depthMm / 1000;
  const b = inputs.widthMm / 1000;
  const cx = Math.max(0.25, (inputs.transferColWidthMm ?? 900) / 1000);
  const cy = Math.max(0.25, (inputs.transferColDepthMm ?? 900) / 1000);
  const ws = Math.max(0.3, (inputs.supportColWidthMm ?? 1000) / 1000);
  const ptX = result.pointLoadPosClampedM - L / 2;
  const topNodeY = h / 2 - Math.min(0.22, h * 0.1);
  const botNodeY = -h / 2 + Math.min(0.22, h * 0.12);
  const leftSupX = -L / 2 + Math.min(ws * 0.35, 0.35);
  const rightSupX = L / 2 - Math.min(ws * 0.35, 0.35);

  const makeStrutProps = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) - Math.PI / 2;
    return { pos: [(x1 + x2) / 2, (y1 + y2) / 2, 0] as [number, number, number], len, angle };
  };
  const leftStrut = makeStrutProps(ptX, topNodeY, leftSupX, botNodeY);
  const rightStrut = makeStrutProps(ptX, topNodeY, rightSupX, botNodeY);
  const strutColor = result.transferBeam?.status === 'FAIL' ? '#EF4444' : '#F59E0B';

  // Side-face horizontal skin bars (Cl. 6.9.3.5)
  const skinSpacingM = Math.max(0.15, (inputs.transferWebSpacingMm ?? 200) / 1000);
  const skinCount = Math.min(12, Math.max(2, Math.floor((h - 0.35) / skinSpacingM)));
  const skinZ = Math.max(0.05, b / 2 - (inputs.coverMm + inputs.linkDia) / 1000);
  const skinBars = useMemo<PrimitiveInstance[]>(() => Array.from({ length: skinCount }, (_, i) => {
    const sy = -h / 2 + 0.15 + ((i + 1) / (skinCount + 1)) * (h - 0.3);
    return [skinZ, -skinZ].map(z => ({
      position: [0, sy, z] as [number, number, number], rotation: [0, 0, Math.PI / 2] as [number, number, number],
    }));
  }).flat(), [skinCount, h, skinZ]);

  return (
    <group>
      {/* Upper Discontinued Transferred Column Stub */}
      <mesh position={[ptX, h / 2 + 0.75, 0]}>
        <boxGeometry args={[cx, 1.5, cy]} />
        <meshStandardMaterial color="#64748B" transparent opacity={0.5} roughness={0.55} />
      </mesh>
      {/* Upper Column Vertical Starter Bars Extending into Transfer Beam */}
      {[-0.35, 0.35].map((fx, ix) =>
        [-0.35, 0.35].map((fz, iz) => (
          <mesh
            key={`starter-${ix}-${iz}`}
            position={[ptX + fx * cx, h / 2 + 0.25, fz * cy]}
          >
            <cylinderGeometry args={[0.018, 0.018, 1.6, 8]} />
            <meshStandardMaterial color="#F43F5E" metalness={0.6} roughness={0.3} />
          </mesh>
        ))
      )}
      {/* Lower Supporting Podium Columns */}
      {[-L / 2, L / 2].map((sx, idx) => (
        <mesh key={`pod-col-${idx}`} position={[sx, -h / 2 - 0.85, 0]}>
          <boxGeometry args={[ws, 1.7, Math.max(b, 0.8)]} />
          <meshStandardMaterial color="#475569" transparent opacity={0.65} roughness={0.65} />
        </mesh>
      ))}
      {/* 3D STM Inclined Compression Struts (Cl. 6.9) */}
      {[leftStrut, rightStrut].map((st, idx) => (
        <mesh key={`stm-strut-${idx}`} position={st.pos} rotation={[0, 0, st.angle]}>
          <cylinderGeometry args={[Math.min(0.14, b * 0.2), Math.min(0.18, b * 0.25), st.len, 12]} />
          <meshStandardMaterial
            color={strutColor}
            transparent
            opacity={0.42}
            emissive={strutColor}
            emissiveIntensity={0.25}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* 3D STM Bottom Tension Tie Indicator */}
      <mesh position={[0, botNodeY, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, rightSupX - leftSupX, 10]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.35} />
      </mesh>
      {/* Side-Face Orthogonal Web Skin Bars (Cl. 6.9.3.5) */}
      <InstancedPrimitive instances={skinBars} radius={0.01} length={L - 0.12}
        segments={6} color="#FBBF24" metalness={0.5} roughness={0.35} />
    </group>
  );
}
