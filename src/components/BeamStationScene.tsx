import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { BeamAnalysisResult } from '../types/structural';
import { emitBeamSelection, isStationClick, resolveBeamSection, selectBeamSection, type BeamSectionIdentity } from '../engine/beamSectionSelection';

/** Undeformed analytical beam envelope: raycast only, not a DOM selection overlay. */
export function BeamStationScene({ result, x, selectedSection, width, height, onSelect, telemetry }: {
  result: BeamAnalysisResult; x: number | null; selectedSection?: BeamSectionIdentity | null; width: number; height: number;
  onSelect: (x: number) => void; telemetry: React.RefObject<HTMLDivElement>;
}) {
  const { gl, camera, invalidate } = useThree();
  const mesh = useRef<THREE.Mesh>(null);
  const cut = useRef<THREE.Group>(null);
  const section = resolveBeamSection(result, x, selectedSection);
  useEffect(() => {
    const canvas = gl.domElement;
    let down: { x: number; y: number; travel: number; id: number } | null = null;
    const start = (e: PointerEvent) => {
      if (e.button === 0) down = { x: e.clientX, y: e.clientY, travel: 0, id: e.pointerId };
    };
    const move = (e: PointerEvent) => {
      if (down && e.pointerId === down.id) down.travel = Math.max(down.travel, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    };
    const end = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      move(e);
      const travel = down.travel; down = null;
      if (!isStationClick(travel) || !mesh.current) {
        window.dispatchEvent(new CustomEvent('beam-station-gesture', { detail: { selected: false, travel } }));
        return;
      }
      const r = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(pointer, camera);
      mesh.current.updateWorldMatrix(true, false);
      const hit = ray.intersectObject(mesh.current, false)[0];
      if (!hit) return;
      const selected = selectBeamSection(result, hit.point.x + result.totalLengthM / 2);
      if (!selected) return;
      emitBeamSelection('canvas', result, x, selected.sample.x, { point: hit.point.toArray(), distance: hit.distance, object: mesh.current.name, travel, client: [e.clientX, e.clientY] }, selectedSection);
      onSelect(selected.sample.x); invalidate();
    };
    const cancel = () => { down = null; };
    canvas.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', cancel);
    return () => {
      canvas.removeEventListener('pointerdown', start);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [gl, camera, result, x, selectedSection, onSelect, invalidate]);
  useFrame(() => {
    if (!telemetry.current) return;
    const r = gl.domElement.getBoundingClientRect();
    const targets = [0, result.totalLengthM / 4, result.totalLengthM * 3 / 4, result.totalLengthM].map(stationX => {
      const world = new THREE.Vector3(stationX - result.totalLengthM / 2, 0, width / 2);
      const projected = world.clone().project(camera);
      return { x: stationX, world: world.toArray(), client: [r.left + (projected.x + 1) / 2 * r.width, r.top + (1 - projected.y) / 2 * r.height] };
    });
    cut.current?.updateWorldMatrix(true, false);
    const actual = cut.current?.getWorldPosition(new THREE.Vector3()).toArray() ?? null;
    telemetry.current.dataset.scene = JSON.stringify({ stationId: section?.stationId ?? null, revision: section?.revision, caseId: section?.caseId, index: section?.index, side: section?.side, actualCutWorld: actual, targets, camera: camera.position.toArray() });
  });
  return <>
    <mesh ref={mesh} name="beam-analytical-picking-envelope">
      <boxGeometry args={[result.totalLengthM, height, width]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
    {section && <group ref={cut} position={[section.worldX, 0, 0]}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[width * 1.4, height * 1.6]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
    </group>}
  </>;
}
