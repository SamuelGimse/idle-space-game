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
  goods,
} from './industry.ts';
import {
  isOre,
} from './space.ts';
export function fracture() {
  const mesh = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({ flatShading: true, roughness: 0.85 }),
    480,
  );
  mesh.frustumCulled = false;
  const matrix = new Object3D(),
    color = new Color();
  return {
    mesh,
    update(g: Game) {
      let next = 0;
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
          mesh.setColorAt(next++, color.set(i % 3 ? 0x8b8075 : goods[b.kind].color));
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
