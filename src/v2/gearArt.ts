import {
  BufferGeometry,
  Euler,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';

import {
  default as sheet,
} from './gear.webp';
import {
  podSocket,
} from './odyssey.ts';
import type {
  LevelChoice,
} from './survival.ts';
import {
  arsenal,
  type ItemId,
  items,
} from './survivalGear.ts';

const gear = { ...items, ...arsenal };
const columns = 10,
  rows = 9;
export const gearSheet = { sheet, columns, rows };
export function gearCell(id: LevelChoice) {
  const { tile } = gear[id];
  return { x: tile % columns, y: Math.floor(tile / columns) };
}
export function gearViewBox(id: LevelChoice) {
  const { x, y } = gearCell(id);
  return x + ' ' + y + ' 1 1';
}

export function drawGear(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  id: LevelChoice,
  cx: number,
  cy: number,
  size: number,
) {
  if (!image?.naturalWidth) return;
  const { x, y } = gearCell(id);
  const w = image.naturalWidth / columns,
    h = image.naturalHeight / rows;
  c.drawImage(image, x * w, y * h, w, h, cx - size / 2, cy - size / 2, size, size);
}

// A single textured surface for all mounted items. Keep the centres for the
// inspection overlay, and only rebuild the geometry when a socket is added.
export function podArt() {
  const texture = new TextureLoader().load(sheet);
  texture.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.06, depthWrite: false }),
  );
  mesh.name = 'Pod fittings';
  mesh.visible = false;
  const anchors: { point: Vector3; size: number }[] = [];
  function sync(ids: readonly ItemId[]) {
    if (anchors.length === ids.length) return;
    anchors.length = 0;
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    ids.forEach((id, i) => {
      const { x, a, r, size } = podSocket(i, ids.length > 20);
      const point = new Vector3(x, Math.sin(a) * (r + 3.6), Math.cos(a) * (r + 3.6));
      anchors.push({ point, size });
      const tilt = new Euler(-a, x === 103 ? 0.12 : 0.42, 0);
      const cell = gearCell(id);
      for (let k = 0; k < 4; k++) {
        const u = k % 2,
          v = Math.floor(k / 2);
        const vertex = new Vector3(u - 0.5, 0.5 - v, 0)
          .multiplyScalar(size * 11)
          .applyEuler(tilt)
          .add(point);
        positions.push(vertex.x, vertex.y, vertex.z);
        uv.push((cell.x + u) / columns, 1 - (cell.y + v) / rows);
      }
      const j = 4 * i;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    });
    mesh.geometry.dispose();
    mesh.geometry = new BufferGeometry();
    mesh.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    mesh.geometry.setIndex(indices);
    mesh.visible = ids.length > 0;
  }
  return {
    mesh,
    anchors,
    sync,
    get image(): HTMLImageElement | undefined {
      return texture.image;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      texture.dispose();
    },
  };
}
