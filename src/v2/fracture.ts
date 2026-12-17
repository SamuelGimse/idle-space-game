import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';

import {
  type Game,
  rockSize,
} from './game.ts';
import {
  minerals,
  type Ore,
} from './minerals.ts';
import {
  distance,
  isOre,
} from './space.ts';
export const oreTint = Object.fromEntries(minerals.map((m) => [m.id, m.tint])) as Record<
  Ore,
  number
>;
export function fracture() {
  const mesh = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({
      flatShading: true,
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.07,
    }),
    480,
  );
  mesh.frustumCulled = false;
  const matrix = new Object3D(),
    color = new Color();
  return {
    mesh,
    update(g: Game) {
      let next = 0;
      // Magnet cargo is real, depth-tested stone, using the same finish as the impact debris.
      for (const [i, bit] of g.fragments.entries()) {
        if (next >= mesh.instanceMatrix.count) break;
        const d = distance(g.position, bit);
        if (d > 3200) continue;
        matrix.position.set(
          bit.x - g.position.x,
          g.position.y - bit.y,
          25 - Math.min(112, d * 0.4),
        );
        matrix.rotation.set(g.time * 2 + i, g.time * 3, bit.x * 0.02);
        matrix.scale.set(6, 4.3, 5.2).multiplyScalar(Math.cbrt(bit.count ?? 1));
        matrix.updateMatrix();
        mesh.setMatrixAt(next, matrix.matrix);
        mesh.setColorAt(next++, color.set(oreTint[bit.item]));
      }
      for (const h of g.hits) {
        const b = h.body,
          t = (g.time - h.time) / 0.82;
        if (!isOre(b.kind)) continue;
        const size = rockSize(h.before / b.stock) * b.radius;
        const final = h.before === h.count;
        const total = final ? 28 : 7 + h.count;
        for (let i = 0; i < total && next < 480; i++) {
          const a = i * 2.4 + h.before * 0.65;
          const r = (final ? 0.13 : 0.56) * size + ((i % 7) * 7 + 32) * t;
          const w = (final ? 0.35 : 0.135) * size * (1 - t) * (0.59 + (i % 4) * 0.18);
          matrix.position.set(
            b.x - g.position.x + r * Math.cos(a),
            g.position.y - b.y + r * Math.sin(a),
            -104 + size * 0.49 + Math.sin(i * 51) * r * 0.64,
          );
          matrix.rotation.set(a + t * 3, t * 5, i + t * 6);
          matrix.scale.set(w * 1.6, w, w * 0.8);
          matrix.updateMatrix();
          mesh.setMatrixAt(next, matrix.matrix);
          mesh.setColorAt(
            next++,
            color.set(i % 3 ? (b.gold ? 0xffc54b : 0x8b8075) : oreTint[b.kind]),
          );
        }
      }
      mesh.count = next;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
