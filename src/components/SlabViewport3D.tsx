import { isSlabShearRelianceHeld } from '../engine/slabShearReliance';
import { SlabShearHoldNotice } from './SlabShearHold';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { finishInstanceUpdate, ViewportDemandRuntime } from './viewportGeometryRuntime';
import { Edges, Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Language, ViewMode3D } from '../types/structural';
import type { SlabAnalysisResult, SlabInputs } from '../types/slab';

interface SlabViewport3DProps {
  visible?: boolean;
  lang: Language;
  inputs: SlabInputs;
  result: SlabAnalysisResult;
  viewMode: ViewMode3D;
  showPunchingCones: boolean;
  showLoadArrows: boolean;
  hoverPosX: number | null;
}

function utilToHex(ratio: number): string {
  if (ratio > 1.0) return '#EF4444';
  if (ratio > 0.85) return '#F59E0B';
  if (ratio > 0.5) return '#10B981';
  return '#38BDF8';
}

/**
 * Instanced 3D Rebar Mesh for Solid / Flat Slabs (60 FPS).
 */
function SlabRebarGrid({
  lx,
  ly,
  hM,
  coverM,
  spacingXm,
  spacingYm,
  barDiaXm,
  barDiaYm,
  topSpacingM,
  topDiaM,
  showTopLayer,
}: {
  lx: number;
  ly: number;
  hM: number;
  coverM: number;
  spacingXm: number;
  spacingYm: number;
  barDiaXm: number;
  barDiaYm: number;
  topSpacingM: number;
  topDiaM: number;
  showTopLayer: boolean;
}) {
  const invalidate = useThree(state => state.invalidate);
  const xBarRef = useRef<THREE.InstancedMesh>(null);
  const zBarRef = useRef<THREE.InstancedMesh>(null);
  const topBarRef = useRef<THREE.InstancedMesh>(null);

  const countX = Math.max(2, Math.min(36, Math.floor(ly / Math.max(0.12, spacingXm)) + 1));
  const countZ = Math.max(2, Math.min(36, Math.floor(lx / Math.max(0.12, spacingYm)) + 1));
  const countTop = showTopLayer
    ? Math.max(2, Math.min(28, Math.floor(ly / Math.max(0.16, topSpacingM)) + 1))
    : 0;

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const yBotX = -hM / 2 + coverM + barDiaXm / 2;
    const yBotZ = yBotX + barDiaXm / 2 + barDiaYm / 2;
    const yTop = hM / 2 - coverM - topDiaM / 2;

    if (xBarRef.current) {
      for (let i = 0; i < countX; i++) {
        const u = countX === 1 ? 0.5 : i / (countX - 1);
        const z = -ly / 2 + 0.08 + u * Math.max(0.1, ly - 0.16);
        dummy.position.set(0, yBotX, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        xBarRef.current.setMatrixAt(i, dummy.matrix);
      }
      finishInstanceUpdate(xBarRef.current);
    }

    if (zBarRef.current) {
      for (let i = 0; i < countZ; i++) {
        const u = countZ === 1 ? 0.5 : i / (countZ - 1);
        const x = -lx / 2 + 0.08 + u * Math.max(0.1, lx - 0.16);
        dummy.position.set(x, yBotZ, 0);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        zBarRef.current.setMatrixAt(i, dummy.matrix);
      }
      finishInstanceUpdate(zBarRef.current);
    }

    if (topBarRef.current && countTop > 0) {
      for (let i = 0; i < countTop; i++) {
        const u = countTop === 1 ? 0.5 : i / (countTop - 1);
        const z = -ly / 2 + 0.1 + u * Math.max(0.1, ly - 0.2);
        dummy.position.set(0, yTop, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        topBarRef.current.setMatrixAt(i, dummy.matrix);
      }
      finishInstanceUpdate(topBarRef.current);
    }
    invalidate();
  }, [invalidate, lx, ly, hM, coverM, barDiaXm, barDiaYm, topDiaM, countX, countZ, countTop]);

  const rX = Math.max(0.014, barDiaXm * 0.7);
  const rY = Math.max(0.012, barDiaYm * 0.7);
  const rTop = Math.max(0.014, topDiaM * 0.7);

  return (
    <group>
      <instancedMesh ref={xBarRef} args={[undefined, undefined, countX]}>
        <cylinderGeometry args={[rX, rX, Math.max(0.2, lx - 0.12), 8]} />
        <meshStandardMaterial color="#EF4444" metalness={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={zBarRef} args={[undefined, undefined, countZ]}>
        <cylinderGeometry args={[rY, rY, Math.max(0.2, ly - 0.12), 8]} />
        <meshStandardMaterial color="#FB923C" metalness={0.5} roughness={0.35} />
      </instancedMesh>
      {countTop > 0 && (
        <instancedMesh ref={topBarRef} args={[undefined, undefined, countTop]}>
          <cylinderGeometry args={[rTop, rTop, Math.max(0.2, lx - 0.14), 8]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.5} roughness={0.35} />
        </instancedMesh>
      )}
    </group>
  );
}

/**
 * True 3D Waffle / Ribbed Coffered Geometry using InstancedMesh ribs + top flange + Solid Head.
 */
function WaffleSlabMesh({
  inputs,
  colX,
  colZ,
  opacity,
  color,
}: {
  inputs: SlabInputs;
  colX: number;
  colZ: number;
  opacity: number;
  color: string;
}) {
  const lx = inputs.lxM;
  const ly = inputs.lyM;
  const hM = inputs.thicknessMm / 1000;
  const hfM = Math.min(hM - 0.04, inputs.toppingMm / 1000);
  const ribH = Math.max(0.04, hM - hfM);
  const bwM = Math.min(0.4, inputs.ribWidthMm / 1000);
  const srM = Math.max(bwM + 0.1, inputs.ribSpacingMm / 1000);
  const solidM = Math.min(Math.min(lx, ly) * 0.85, inputs.solidHeadSizeMm / 1000);

  const invalidate = useThree(state => state.invalidate);
  const ribXRef = useRef<THREE.InstancedMesh>(null);
  const ribZRef = useRef<THREE.InstancedMesh>(null);

  const countRibX = Math.max(2, Math.min(24, Math.floor(ly / srM) + 1));
  const countRibZ =
    inputs.waffleDirection === 'two-way'
      ? Math.max(2, Math.min(24, Math.floor(lx / srM) + 1))
      : 0;

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const yRibCenter = hM / 2 - hfM - ribH / 2;

    if (ribXRef.current) {
      for (let i = 0; i < countRibX; i++) {
        const u = countRibX === 1 ? 0.5 : i / (countRibX - 1);
        const z = -ly / 2 + bwM / 2 + u * Math.max(0.1, ly - bwM);
        dummy.position.set(0, yRibCenter, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribXRef.current.setMatrixAt(i, dummy.matrix);
      }
      finishInstanceUpdate(ribXRef.current);
    }

    if (ribZRef.current && countRibZ > 0) {
      for (let i = 0; i < countRibZ; i++) {
        const u = countRibZ === 1 ? 0.5 : i / (countRibZ - 1);
        const x = -lx / 2 + bwM / 2 + u * Math.max(0.1, lx - bwM);
        dummy.position.set(x, yRibCenter, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribZRef.current.setMatrixAt(i, dummy.matrix);
      }
      finishInstanceUpdate(ribZRef.current);
    }
    invalidate();
  }, [invalidate, lx, ly, hM, hfM, ribH, bwM, countRibX, countRibZ]);

  return (
    <group>
      {/* Top Concrete Flange (Topping hf) */}
      <mesh position={[0, hM / 2 - hfM / 2, 0]}>
        <boxGeometry args={[lx, hfM, ly]} />
        <meshStandardMaterial color={color} transparent opacity={opacity + 0.12} roughness={0.65} />
        <Edges color="#64748B" threshold={15} />
      </mesh>

      {/* X-direction Ribs */}
      <instancedMesh ref={ribXRef} args={[undefined, undefined, countRibX]}>
        <boxGeometry args={[lx, ribH, bwM]} />
        <meshStandardMaterial color="#64748B" transparent opacity={opacity + 0.25} roughness={0.7} />
      </instancedMesh>

      {/* Z-direction Ribs (Two-Way Waffle) */}
      {countRibZ > 0 && (
        <instancedMesh ref={ribZRef} args={[undefined, undefined, countRibZ]}>
          <boxGeometry args={[bwM, ribH, ly]} />
          <meshStandardMaterial color="#64748B" transparent opacity={opacity + 0.25} roughness={0.7} />
        </instancedMesh>
      )}

      {/* Solid Head around Column (Cl. 6.1.4) */}
      <mesh position={[colX, hM / 2 - hfM - ribH / 2, colZ]}>
        <boxGeometry args={[solidM, ribH, solidM]} />
        <meshStandardMaterial color="#475569" transparent opacity={opacity + 0.35} roughness={0.6} />
        <Edges color="#F59E0B" threshold={15} />
      </mesh>
    </group>
  );
}

/**
 * Deformed / Heatmap Subdivided Slab Surface for 'deformed' and 'heatmap' modes.
 */
function SlabSurfaceMesh({
  inputs,
  result,
  viewMode,
}: {
  inputs: SlabInputs;
  result: SlabAnalysisResult;
  viewMode: ViewMode3D;
}) {
  const geom = useMemo(() => {
    const lx = inputs.lxM;
    const ly = inputs.lyM;
    const segX = 28;
    const segZ = 28;
    const g = new THREE.PlaneGeometry(lx, ly, segX, segZ);
    g.rotateX(-Math.PI / 2);

    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cTmp = new THREE.Color();

    const maxVisualDefl =
      viewMode === 'deformed'
        ? Math.min(0.65, Math.max(0.12, result.deflection.utilRatio * 0.35))
        : 0;
    const isCant = inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever';

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const ux = (x + lx / 2) / Math.max(0.1, lx);
      const uz = (z + ly / 2) / Math.max(0.1, ly);

      let shapeVal = 0;
      if (isCant) {
        shapeVal = ux * ux;
      } else if (inputs.slabType === 'one-way') {
        shapeVal = Math.sin(Math.PI * ux);
      } else if (inputs.slabType === 'flat-slab') {
        // Deflects down toward mid-bays around column peak
        const distFromCenter = Math.hypot((ux - 0.5) * 2, (uz - 0.5) * 2);
        shapeVal = Math.min(1, distFromCenter * 0.85);
      } else {
        shapeVal = Math.sin(Math.PI * ux) * Math.sin(Math.PI * uz);
      }

      if (viewMode === 'deformed') {
        pos.setY(i, -shapeVal * maxVisualDefl);
      }

      const localUtil = Math.min(
        1.25,
        Math.max(
          0.15,
          result.governingStrip.utilRatio * (inputs.slabType === 'flat-slab' ? 1.15 - 0.4 * shapeVal : shapeVal + 0.15)
        )
      );
      cTmp.set(utilToHex(localUtil));
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }

    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [inputs.lxM, inputs.lyM, inputs.slabType, inputs.oneWaySupport, result.deflection.utilRatio, result.governingStrip.utilRatio, viewMode]);

  useEffect(() => () => geom.dispose(), [geom]);

  return (
    <mesh geometry={geom} position={[0, 0.01, 0]}>
      <meshStandardMaterial
        vertexColors
        side={THREE.DoubleSide}
        transparent
        opacity={0.85}
        roughness={0.45}
      />
    </mesh>
  );
}

/**
 * Instanced Downward UDL Load Arrows over the slab panel.
 */
function AreaLoadArrows({ lx, ly, yTop }: { lx: number; ly: number; yTop: number }) {
  const invalidate = useThree(state => state.invalidate);
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const nx = 4;
  const nz = 4;
  const total = nx * nz;

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        const x = -lx * 0.36 + (ix / (nx - 1)) * lx * 0.72;
        const z = -ly * 0.36 + (iz / (nz - 1)) * ly * 0.72;
        if (shaftRef.current) {
          dummy.position.set(x, yTop + 0.42, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          shaftRef.current.setMatrixAt(idx, dummy.matrix);
        }
        if (headRef.current) {
          dummy.position.set(x, yTop + 0.14, z);
          dummy.rotation.set(Math.PI, 0, 0);
          dummy.updateMatrix();
          headRef.current.setMatrixAt(idx, dummy.matrix);
        }
        idx++;
      }
    }
    if (shaftRef.current) finishInstanceUpdate(shaftRef.current);
    if (headRef.current) finishInstanceUpdate(headRef.current);
    invalidate();
  }, [invalidate, lx, ly, yTop]);

  return (
    <group>
      <instancedMesh ref={shaftRef} args={[undefined, undefined, total]}>
        <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
        <meshStandardMaterial color="#F59E0B" />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, total]}>
        <coneGeometry args={[0.065, 0.18, 8]} />
        <meshStandardMaterial color="#F59E0B" />
      </instancedMesh>
    </group>
  );
}

/**
 * Instanced 3D Punching Shear Link Pins arranged on critical perimeter rings (Cl. 6.1.5.7(f)).
 */
function PunchingLinkPins({
  colX,
  colZ,
  hAtColM,
  cxM,
  cyM,
  dEffM,
  activeRingCount,
  location,
}: {
  colX: number;
  colZ: number;
  hAtColM: number;
  cxM: number;
  cyM: number;
  dEffM: number;
  activeRingCount: number;
  location: SlabInputs['columnLocation'];
}) {
  const invalidate = useThree(state => state.invalidate);
  const pinRef = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(() => {
    const pts: [number, number][] = [];
    const rings = Math.min(4, Math.max(1, activeRingCount));
    for (let r = 0; r < rings; r++) {
      const dist = (0.5 + r * 0.75) * dEffM;
      const hx = cxM / 2 + dist;
      const hz = cyM / 2 + dist;
      const steps = 6 + r * 2;
      for (let i = 0; i < steps; i++) {
        const t = -1 + (2 * i) / (steps - 1);
        // Right side (+X)
        pts.push([hx, t * hz]);
        // Left side (-X) only for internal
        if (location === 'internal') pts.push([-hx, t * hz]);
        // Front (+Z)
        pts.push([t * hx, hz]);
        // Back (-Z) only if not corner
        if (location !== 'corner') pts.push([t * hx, -hz]);
      }
    }
    return pts;
  }, [cxM, cyM, dEffM, activeRingCount, location]);

  useLayoutEffect(() => {
    if (!pinRef.current) return;
    const dummy = new THREE.Object3D();
    positions.forEach(([dx, dz], idx) => {
      dummy.position.set(colX + dx, -hAtColM * 0.1, colZ + dz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pinRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    finishInstanceUpdate(pinRef.current);
    invalidate();
  }, [invalidate, positions, colX, colZ, hAtColM]);

  if (positions.length === 0) return null;
  return (
    <instancedMesh ref={pinRef} args={[undefined, undefined, positions.length]}>
      <cylinderGeometry args={[0.015, 0.015, Math.max(0.1, hAtColM * 0.72), 6]} />
      <meshStandardMaterial color="#22C55E" metalness={0.4} roughness={0.35} />
    </instancedMesh>
  );
}

function SlabScene({
  visible = true,
  inputs,
  result,
  viewMode,
  showPunchingCones,
  showLoadArrows,
  hoverPosX,
}: Omit<SlabViewport3DProps, 'lang'>) {
  const lx = inputs.lxM;
  const ly = inputs.lyM;
  const hM = inputs.thicknessMm / 1000;
  const coverM = inputs.coverMm / 1000;

  const isColSupported = inputs.slabType === 'flat-slab' || inputs.slabType === 'waffle';
  const isTransferSlab = inputs.slabType === 'transfer-slab';
  const cxM = inputs.colWidthXmm / 1000;
  const cyM = inputs.colWidthYmm / 1000;

  // Position column based on location (internal = center, edge = left edge, corner = front-left corner)
  const colX =
    inputs.columnLocation === 'internal' ? 0 : -lx / 2 + cxM / 2 + 0.02;
  const colZ =
    inputs.columnLocation === 'corner' ? -ly / 2 + cyM / 2 + 0.02 : 0;

  const dropDepthM =
    inputs.slabType === 'flat-slab' && inputs.hasDropPanel ? inputs.dropExtraDepthMm / 1000 : 0;
  const hAtColM = hM + dropDepthM;
  const dEffM = result.punching.dEffMm / 1000;

  const punchColor =
    result.punching.status === 'FAIL'
      ? '#EF4444'
      : result.punching.status === 'WARN'
      ? '#F59E0B'
      : '#10B981';

  const activePunchRings = result.punching.perimeters.filter((r) => r.sumAsvReqMm2 > 0).length;

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[8, 12, 7]} intensity={1.1} />
      <directionalLight position={[-6, -5, -6]} intensity={0.35} />

      <group>
        {/* Concrete Slab Body */}
        {viewMode === 'rebar' ? (
          inputs.slabType === 'waffle' ? (
            <WaffleSlabMesh
              inputs={inputs}
              colX={colX}
              colZ={colZ}
              opacity={0.28}
              color="#94A3B8"
            />
          ) : (
            <group>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[lx, hM, ly]} />
                <meshStandardMaterial
                  color="#94A3B8"
                  transparent
                  opacity={0.26}
                  roughness={0.6}
                  depthWrite={false}
                />
                <Edges color="#64748B" threshold={15} />
              </mesh>
              <SlabRebarGrid
                lx={lx}
                ly={ly}
                hM={hM}
                coverM={coverM}
                spacingXm={inputs.barSpacingXmm / 1000}
                spacingYm={inputs.barSpacingYmm / 1000}
                barDiaXm={inputs.barDiaX / 1000}
                barDiaYm={inputs.barDiaY / 1000}
                topSpacingM={inputs.topBarSpacingMm / 1000}
                topDiaM={inputs.topBarDia / 1000}
                showTopLayer={inputs.slabType !== 'one-way' || inputs.oneWaySupport !== 'simply-supported'}
              />
            </group>
          )
        ) : (
          <SlabSurfaceMesh inputs={inputs} result={result} viewMode={viewMode} />
        )}

        {/* Edge Support Beams for One-Way / Two-Way */}
        {!isColSupported && !isTransferSlab && (
          <group>
            {/* Left edge support beam */}
            <mesh position={[-lx / 2, -hM / 2 - 0.14, 0]}>
              <boxGeometry args={[0.24, 0.28, ly]} />
              <meshStandardMaterial color="#334155" transparent opacity={0.65} />
            </mesh>
            {/* Right edge support (omitted for cantilever) */}
            {!(inputs.slabType === 'one-way' && inputs.oneWaySupport === 'cantilever') && (
              <mesh position={[lx / 2, -hM / 2 - 0.14, 0]}>
                <boxGeometry args={[0.24, 0.28, ly]} />
                <meshStandardMaterial color="#334155" transparent opacity={0.65} />
              </mesh>
            )}
            {/* Two-way front/back edge beams */}
            {inputs.slabType === 'two-way' && (
              <>
                <mesh position={[0, -hM / 2 - 0.14, -ly / 2]}>
                  <boxGeometry args={[lx, 0.28, 0.24]} />
                  <meshStandardMaterial color="#334155" transparent opacity={0.65} />
                </mesh>
                <mesh position={[0, -hM / 2 - 0.14, ly / 2]}>
                  <boxGeometry args={[lx, 0.28, 0.24]} />
                  <meshStandardMaterial color="#334155" transparent opacity={0.65} />
                </mesh>
              </>
            )}
          </group>
        )}

        {/* Column Stub, Drop Panel, Column Head, Punching Cones & Opening (Flat Slab / Waffle) */}
        {isColSupported && (
          <group>
            {/* Lower & Upper Column Stubs */}
            <mesh position={[colX, -hAtColM / 2 - 0.75, colZ]}>
              <boxGeometry args={[cxM, 1.5, cyM]} />
              <meshStandardMaterial color="#475569" roughness={0.6} />
              <Edges color="#94A3B8" threshold={15} />
            </mesh>
            <mesh position={[colX, hM / 2 + 0.45, colZ]}>
              <boxGeometry args={[cxM, 0.9, cyM]} />
              <meshStandardMaterial color="#475569" transparent opacity={0.35} roughness={0.6} />
              <Edges color="#64748B" threshold={15} />
            </mesh>

            {/* Drop Panel */}
            {inputs.slabType === 'flat-slab' && inputs.hasDropPanel && dropDepthM > 0 && (
              <mesh position={[colX, -hM / 2 - dropDepthM / 2, colZ]}>
                <boxGeometry
                  args={[
                    Math.min(lx, inputs.dropSizeXmm / 1000),
                    dropDepthM,
                    Math.min(ly, inputs.dropSizeYmm / 1000),
                  ]}
                />
                <meshStandardMaterial color="#64748B" transparent opacity={0.45} roughness={0.55} />
                <Edges color="#38BDF8" threshold={15} />
              </mesh>
            )}

            {/* Flared Column Head */}
            {inputs.slabType === 'flat-slab' && inputs.hasColumnHead && (
              <mesh position={[colX, -hM / 2 - dropDepthM - 0.18, colZ]}>
                <cylinderGeometry
                  args={[
                    inputs.columnHeadDiaMm / 2000,
                    Math.max(cxM, cyM) / 2,
                    0.36,
                    4,
                  ]}
                />
                <meshStandardMaterial color="#64748B" transparent opacity={0.55} />
              </mesh>
            )}

            {/* 3D Translucent Punching Shear Critical Cone (1.5d perimeter) */}
            {showPunchingCones && result.punching.applicable && (
              <group>
                {result.punching.perimeters[1] && (
                  <mesh position={[colX, -dropDepthM / 2, colZ]}>
                    <boxGeometry
                      args={[
                        result.punching.perimeters[1].rectWidthXmm / 1000,
                        hAtColM + 0.03,
                        result.punching.perimeters[1].rectWidthYmm / 1000,
                      ]}
                    />
                    <meshStandardMaterial
                      color={punchColor}
                      transparent
                      opacity={0.18}
                      depthWrite={false}
                    />
                    <Edges color={punchColor} threshold={15} />
                  </mesh>
                )}

                {/* Outermost Safe Perimeter Ring */}
                {result.punching.perimeters.length > 2 && (
                  <mesh position={[colX, hM / 2 + 0.02, colZ]}>
                    <boxGeometry
                      args={[
                        result.punching.perimeters[result.punching.perimeters.length - 1].rectWidthXmm /
                          1000,
                        0.02,
                        result.punching.perimeters[result.punching.perimeters.length - 1].rectWidthYmm /
                          1000,
                      ]}
                    />
                    <meshStandardMaterial color="#10B981" transparent opacity={0.25} />
                    <Edges color="#10B981" threshold={15} />
                  </mesh>
                )}

                {/* 3D Instanced Punching Shear Links when required */}
                {result.punching.linksRequired && !result.punching.thicknessUnder200Block && (
                  <PunchingLinkPins
                    colX={colX}
                    colZ={colZ}
                    hAtColM={hAtColM}
                    cxM={cxM}
                    cyM={cyM}
                    dEffM={dEffM}
                    activeRingCount={activePunchRings}
                    location={inputs.columnLocation}
                  />
                )}
              </group>
            )}

            {/* 3D Rectangular MEP Opening Cutout (Fig. 6.14) */}
            {inputs.hasOpening && (
              <mesh
                position={[
                  colX + inputs.openingOffsetXmm / 1000,
                  -dropDepthM / 2,
                  colZ + inputs.openingOffsetYmm / 1000,
                ]}
              >
                <boxGeometry
                  args={[
                    inputs.openingWidthXmm / 1000,
                    hAtColM + 0.08,
                    inputs.openingWidthYmm / 1000,
                  ]}
                />
                <meshStandardMaterial
                  color="#F43F5E"
                  transparent
                  opacity={0.55}
                  emissive="#BE123C"
                  emissiveIntensity={0.35}
                />
                <Edges color="#FDA4AF" threshold={15} />
              </mesh>
            )}
          </group>
        )}

        {/* Downward UDL Load Arrows */}
        {showLoadArrows && <AreaLoadArrows lx={lx} ly={ly} yTop={hM / 2} />}

        {/* Transfer Plate 3D Upper Transferred Column, 4 Lower Podium Columns & 3D STM Struts */}
        {isTransferSlab && result.transferSlab && (
          <TransferPlate3DOverlay
            inputs={inputs}
            result={result}
            showPunchingCones={showPunchingCones}
          />
        )}

        {/* Synchronized Hover Section Cutting Plane (#38BDF8) */}
        {hoverPosX !== null && (
          <mesh position={[-lx / 2 + hoverPosX, 0, 0]}>
            <boxGeometry args={[0.025, hAtColM + 0.5, ly + 0.3]} />
            <meshStandardMaterial
              color="#38BDF8"
              transparent
              opacity={0.32}
              emissive="#0284C7"
              emissiveIntensity={0.5}
              depthWrite={false}
            />
            <Edges color="#38BDF8" />
          </mesh>
        )}
      </group>

      <Grid
        position={[0, -hAtColM / 2 - 1.5, 0]}
        args={[24, 24]}
        cellSize={1}
        cellColor="#1E293B"
        sectionSize={5}
        sectionColor="#334155"
        fadeDistance={30}
      />
      <OrbitControls makeDefault enabled={visible} enableDamping dampingFactor={0.08} />
    </>
  );
}

export function SlabViewport3D({
  visible = true,
  lang,
  inputs,
  result,
  viewMode,
  showPunchingCones,
  showLoadArrows,
  hoverPosX,
}: SlabViewport3DProps) {
  const isEn = lang === 'en';
  const maxSpan = Math.max(inputs.lxM, inputs.lyM);
  const camDist = Math.max(7.5, maxSpan * 1.15);
  const camera = useMemo(() => ({ position: [camDist * 0.72, camDist * 0.58, camDist * 0.78] as [number, number, number], fov: 40 }), [camDist]);

  if (result.shearRelianceHold || isSlabShearRelianceHeld(inputs)) return <SlabShearHoldNotice />;

  return (
    <div className="relative h-full w-full rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <Canvas
        frameloop={visible ? 'demand' : 'never'}
        camera={camera}
        dpr={[1, 2]}
      >
        <ViewportDemandRuntime visible={visible} />
        <color attach="background" args={['#020617']} />
        <SlabScene
          visible={visible}
          inputs={inputs}
          result={result}
          viewMode={viewMode}
          showPunchingCones={showPunchingCones}
          showLoadArrows={showLoadArrows}
          hoverPosX={hoverPosX}
        />
      </Canvas>

      {/* Top-Left Status Badge */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
        <span className="rounded bg-slate-900/90 border border-slate-700 px-2 py-0.5 text-[10px] font-mono text-sky-300">
          {inputs.slabType.toUpperCase()} · C{inputs.fcu} · {inputs.mainSteelGrade}
        </span>
        <span className="rounded bg-slate-900/90 border border-slate-700 px-2 py-0.5 text-[10px] font-mono text-slate-200">
          {inputs.lxM.toFixed(2)}m × {inputs.lyM.toFixed(2)}m · h={inputs.thicknessMm}mm
          {inputs.slabType === 'flat-slab' && inputs.hasDropPanel
            ? ` (+${inputs.dropExtraDepthMm} drop)`
            : ''}
        </span>
        {result.punching.applicable && (
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-mono font-bold border ${
              result.punching.status === 'FAIL'
                ? 'bg-red-950/90 border-red-500/60 text-red-300'
                : result.punching.status === 'WARN'
                ? 'bg-amber-950/90 border-amber-500/60 text-amber-300'
                : 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300'
            }`}
          >
            Punching v₁/vc ={' '}
            {((result.punching.perimeters[1]?.vOverVc ?? 0) * 100).toFixed(0)}%
          </span>
        )}
        {result.transferSlab && (
          <span className="rounded bg-amber-950/90 border border-amber-500/60 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-200">
            3D STM θ={result.transferSlab.thetaDeg.toFixed(1)}° · {result.transferSlab.barLayers}L Rebar
          </span>
        )}
      </div>

      {/* Bottom Legend */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-950/80 border border-slate-800 rounded px-2 py-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            {isEn ? 'Bottom X Rebar' : 'X 向底筋'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
            {isEn ? 'Bottom Y Rebar' : 'Y 向底筋'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            {isEn ? 'Top Hogging' : '頂部負筋'}
          </span>
          {result.punching.applicable && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              {isEn ? '1.5d Cone / Links' : '1.5d 沖切區／箍筋'}
            </span>
          )}
          {result.transferSlab && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              {isEn ? 'Cl. 6.9 3D Compression Struts' : 'Cl. 6.9 三維斜壓桿'}
            </span>
          )}
          {inputs.hasOpening && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              {isEn ? 'MEP Opening (Fig. 6.14)' : '板面開孔'}
            </span>
          )}
        </div>
        <span className="hidden sm:inline bg-slate-950/75 px-2 py-0.5 rounded border border-slate-800">
          {isEn ? 'Drag: Orbit · Scroll: Zoom' : '拖曳旋轉 · 滾輪縮放'}
        </span>
      </div>
    </div>
  );
}

function TransferPlate3DOverlay({
  inputs,
  result,
  showPunchingCones,
}: {
  inputs: SlabInputs;
  result: SlabAnalysisResult;
  showPunchingCones: boolean;
}) {
  const tp = result.transferSlab;
  if (!tp) return null;

  const lx = inputs.lxM;
  const ly = inputs.lyM;
  const hM = inputs.thicknessMm / 1000;
  const cxUp = Math.max(0.3, (inputs.transferUpperColXmm ?? 900) / 1000);
  const cyUp = Math.max(0.3, (inputs.transferUpperColYmm ?? 900) / 1000);
  const cxLow = Math.max(0.4, inputs.colWidthXmm / 1000);
  const cyLow = Math.max(0.4, inputs.colWidthYmm / 1000);
  const eccX = Math.max(-0.35 * lx, Math.min(0.35 * lx, (inputs.transferEccXmm ?? 0) / 1000));
  const eccZ = Math.max(-0.35 * ly, Math.min(0.35 * ly, (inputs.transferEccYmm ?? 0) / 1000));

  const lowerCorners: [number, number][] = [
    [-lx / 2 + cxLow / 2, -ly / 2 + cyLow / 2],
    [lx / 2 - cxLow / 2, -ly / 2 + cyLow / 2],
    [-lx / 2 + cxLow / 2, ly / 2 - cyLow / 2],
    [lx / 2 - cxLow / 2, ly / 2 - cyLow / 2],
  ];

  const topNode = new THREE.Vector3(eccX, hM / 2 - Math.min(0.25, hM * 0.12), eccZ);
  const strutColor = tp.strutUtilRatio > 1 ? '#EF4444' : '#F59E0B';
  const upPunchColor =
    tp.upperPunching.status === 'FAIL'
      ? '#EF4444'
      : tp.upperPunching.status === 'WARN'
      ? '#F59E0B'
      : '#10B981';
  const lowPunchColor =
    tp.lowerPunching.status === 'FAIL'
      ? '#EF4444'
      : tp.lowerPunching.status === 'WARN'
      ? '#F59E0B'
      : '#38BDF8';

  const dAvgM = tp.dAvgMm / 1000;

  return (
    <group>
      {/* Upper Discontinued Tower Column Standing ON TOP of Transfer Plate */}
      <mesh position={[eccX, hM / 2 + 1.1, eccZ]}>
        <boxGeometry args={[cxUp, 2.2, cyUp]} />
        <meshStandardMaterial color="#64748B" roughness={0.55} />
        <Edges color="#F59E0B" threshold={15} />
      </mesh>
      {/* Heavy Gravity Arrow on Upper Transferred Column */}
      <group position={[eccX, hM / 2 + 2.65, eccZ]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.07, 0.75, 10]} />
          <meshStandardMaterial color="#F43F5E" emissive="#BE123C" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, -0.45, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.18, 0.35, 12]} />
          <meshStandardMaterial color="#F43F5E" emissive="#BE123C" emissiveIntensity={0.3} />
        </mesh>
      </group>

      {/* 4 Lower Supporting Podium Columns Under Panel Corners */}
      {lowerCorners.map(([cx, cz], idx) => {
        const botNode = new THREE.Vector3(cx, -hM / 2 + Math.min(0.25, hM * 0.12), cz);
        const dir = new THREE.Vector3().subVectors(botNode, topNode);
        const len = dir.length();
        const mid = new THREE.Vector3().addVectors(topNode, botNode).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize()
        );
        return (
          <group key={`tp-lower-${idx}`}>
            <mesh position={[cx, -hM / 2 - 1.15, cz]}>
              <boxGeometry args={[cxLow, 2.3, cyLow]} />
              <meshStandardMaterial color="#475569" roughness={0.6} />
              <Edges color="#94A3B8" threshold={15} />
            </mesh>
            {/* 3D Inclined Compression Strut from Upper Column to Lower Support */}
            <mesh position={[mid.x, mid.y, mid.z]} quaternion={quat}>
              <cylinderGeometry args={[0.16, 0.24, len, 10]} />
              <meshStandardMaterial
                color={strutColor}
                transparent
                opacity={0.38}
                emissive={strutColor}
                emissiveIntensity={0.2}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Dual Punching Shear 1.5d Critical Perimeters (Upper Column & Governing Lower Corner) */}
      {showPunchingCones && (
        <>
          <mesh position={[eccX, 0.02, eccZ]}>
            <boxGeometry
              args={[
                Math.min(lx, cxUp + 3 * dAvgM),
                hM + 0.04,
                Math.min(ly, cyUp + 3 * dAvgM),
              ]}
            />
            <meshStandardMaterial color={upPunchColor} transparent opacity={0.14} depthWrite={false} />
            <Edges color={upPunchColor} threshold={15} />
          </mesh>
          <mesh position={[lowerCorners[0][0], -0.02, lowerCorners[0][1]]}>
            <boxGeometry
              args={[
                Math.min(lx * 0.65, cxLow + 1.5 * dAvgM),
                hM + 0.04,
                Math.min(ly * 0.65, cyLow + 1.5 * dAvgM),
              ]}
            />
            <meshStandardMaterial color={lowPunchColor} transparent opacity={0.12} depthWrite={false} />
            <Edges color={lowPunchColor} threshold={15} />
          </mesh>
        </>
      )}
    </group>
  );
}
