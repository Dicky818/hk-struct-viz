import { useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Keep the scene/camera mounted while hidden; no timer or perpetual frame callback. */
export function ViewportDemandRuntime({ visible }: { visible: boolean }) {
  const setFrameloop = useThree(state => state.setFrameloop);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    setFrameloop(visible ? 'demand' : 'never');
    if (visible) invalidate();
  }, [visible, setFrameloop, invalidate]);
  // Declarative scene changes also need a fresh frame after a hidden interval.
  useLayoutEffect(() => {
    if (visible) invalidate();
  });
  return null;
}

export interface PrimitiveInstance {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

/** Refresh bounds after matrix edits: Three.js otherwise retains stale instance bounds. */
export function finishInstanceUpdate(mesh: THREE.InstancedMesh | null) {
  if (!mesh) return;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
}

export function applyPrimitiveInstances(mesh: THREE.InstancedMesh, instances: PrimitiveInstance[]) {
  const dummy = new THREE.Object3D();
  instances.forEach((instance, index) => {
    dummy.position.fromArray(instance.position);
    dummy.rotation.set(...(instance.rotation ?? [0, 0, 0]));
    dummy.scale.fromArray(instance.scale ?? [1, 1, 1]);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  finishInstanceUpdate(mesh);
}

export function InstancedPrimitive({
  instances, shape = 'cylinder', radius, length, segments, color,
  metalness = 0, roughness = 1,
}: {
  instances: PrimitiveInstance[];
  shape?: 'cylinder' | 'cone';
  radius: number;
  length: number;
  segments: number;
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    if (!ref.current) return;
    applyPrimitiveInstances(ref.current, instances);
    invalidate();
  }, [instances, radius, length, segments, shape, invalidate]);
  if (!instances.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, instances.length]}>
      {shape === 'cone'
        ? <coneGeometry args={[radius, length, segments]} />
        : <cylinderGeometry args={[radius, radius, length, segments]} />}
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </instancedMesh>
  );
}
