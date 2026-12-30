import {
  Frustum,
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Scene,
  Sphere,
  Vector3,
} from 'three';
import {
  expect,
  it,
} from 'vitest';

import {
  newRun,
  swarmLimit,
} from '../src/v2/survival.ts';
import {
  enemyView,
  entryDistance,
} from '../src/v2/survivalView.ts';

it.each([
  [16 / 9, 0, 0, 790],
  [9 / 16, 0, 0.87, 1850],
  [3.4, 0, 2.5, 1850],
  [1.5, 0.47, 1.35, 715],
])(
  'keeps the entire alien past the edge at aspect %f and pitch %f',
  (aspect, pitch, orbit, retreat) => {
    const camera = new PerspectiveCamera(60, aspect, 3, 20000);
    camera.rotation.set(pitch, 0, orbit, 'ZXY');
    camera.position.set(0, 0, retreat).applyQuaternion(camera.quaternion);
    camera.position.x -= 75;
    camera.updateMatrixWorld();
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24;
      const radius = i % 2 ? 18 : 65;
      const d = entryDistance(frustum, a, radius);
      expect(Number.isFinite(d)).toBe(true);
      const center = new Vector3(d * Math.cos(a), -d * Math.sin(a), 15);
      expect(frustum.intersectsSphere(new Sphere(center, 2 * radius))).toBe(false);
      center.set(0, 0, 15);
      expect(frustum.containsPoint(center)).toBe(true);
    }
  },
);

it('reuses a single set of animated parts for a full pack and skips offscreen aliens', () => {
  const scene = new Scene();
  const view = enemyView(scene);
  const r = newRun();
  const ship = { x: 0, y: 0 };
  const camera = new PerspectiveCamera(60, 1, 3, 7000);
  camera.position.z = 800;
  camera.updateMatrixWorld();
  const frustum = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const draw = () => view.update(r, ship, [], frustum);
  const hound = {
    kind: 'hound' as const,
    id: 1,
    x: 0,
    y: 0,
    radius: 18,
    hp: 8,
    max: 8,
    flash: 0,
    heading: 0,
    cool: 0,
  };
  r.enemies.push(hound);
  draw();
  const parts = scene.children.length;
  expect(parts).toBeGreaterThan(0);
  for (let i = 1; i < swarmLimit; i++) r.enemies.push({ ...hound, id: i + 1, x: i });
  hound.x = 2000;
  draw();
  expect(scene.children).toHaveLength(parts);
  for (const part of scene.children) {
    expect(part).toBeInstanceOf(InstancedMesh);
    if (part instanceof InstancedMesh) expect(part.count).toBe(swarmLimit - 1);
  }
  r.enemies = [];
  draw();
  expect(scene.children.every((part) => !part.visible)).toBe(true);
  view.dispose();
  expect(scene.children).toHaveLength(0);
});
