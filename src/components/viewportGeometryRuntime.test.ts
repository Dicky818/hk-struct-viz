import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { applyPrimitiveInstances, finishInstanceUpdate } from './viewportGeometryRuntime';

function cylinder(count = 2) {
  return new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.01, 0.01, 1, 6),
    new THREE.MeshStandardMaterial(),
    count,
  );
}

function dispose(mesh: THREE.InstancedMesh) {
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
  mesh.dispose();
}

describe('viewport geometry runtime', () => {
  it('preserves longitudinal bar positions and Y-to-X orientation', () => {
    const mesh = cylinder();
    applyPrimitiveInstances(mesh, [
      { position: [0, -0.2, -0.1], rotation: [0, 0, Math.PI / 2] },
      { position: [0, -0.2, 0.1], rotation: [0, 0, Math.PI / 2] },
    ]);
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(1, matrix);
    const center = new THREE.Vector3().setFromMatrixPosition(matrix);
    expect(center.x).toBeCloseTo(0);
    expect(center.y).toBeCloseTo(-0.2);
    expect(center.z).toBeCloseTo(0.1);
    const axis = new THREE.Vector3(0, 1, 0).transformDirection(matrix);
    expect(axis.x).toBeCloseTo(-1);
    expect(axis.y).toBeCloseTo(0);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
    dispose(mesh);
  });

  it('scales variable-length arrow shafts and points cone heads downward', () => {
    const mesh = cylinder();
    applyPrimitiveInstances(mesh, [
      { position: [2, 1, 0.06], scale: [1, 0.42, 1] },
      { position: [2, 0.7, 0.06], rotation: [Math.PI, 0, 0] },
    ]);
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(0, matrix);
    const scale = new THREE.Vector3().setFromMatrixScale(matrix);
    expect(scale.y).toBeCloseTo(0.42);
    mesh.getMatrixAt(1, matrix);
    const axis = new THREE.Vector3(0, 1, 0).transformDirection(matrix);
    expect(axis.y).toBeCloseTo(-1);
    dispose(mesh);
  });

  it('recomputes stale bounds after positions and geometry change', () => {
    const mesh = cylinder(1);
    applyPrimitiveInstances(mesh, [{ position: [0, 0, 0] }]);
    const initialVersion = mesh.instanceMatrix.version;
    const oldGeometry = mesh.geometry;
    mesh.geometry = new THREE.CylinderGeometry(0.01, 0.01, 4, 6);
    oldGeometry.dispose();
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(15, 2, -8));
    finishInstanceUpdate(mesh);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(initialVersion);
    expect(mesh.boundingBox!.min.y).toBeCloseTo(0);
    expect(mesh.boundingBox!.max.y).toBeCloseTo(4);
    expect(mesh.boundingSphere!.center.x).toBeCloseTo(15);
    expect(mesh.boundingSphere!.center.z).toBeCloseTo(-8);
    expect(mesh.boundingSphere!.radius).toBeGreaterThan(1.99);
    dispose(mesh);
  });
});
