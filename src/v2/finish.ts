import {
  type BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
} from 'three';

import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';

// Brushed, worn paint. Each hull uses the same mipmapped finish.
function weathering() {
  const n = 512,
    pixels = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++) {
    const streak = spaceFraction(j, 13, 7) - 0.5;
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4;
      const grain = spaceFraction(i, j, 417);
      const variation =
        spaceFraction(i >> 3, j >> 3, 5) * 0.21 + spaceFraction(i >> 5, j >> 4, 317) * 0.19;
      const scuff = spaceFraction(i >> 4, j, 39) > 0.978 ? 57 : 0;
      const wear = 107 + grain * 88 + variation * 165 + streak * 25 - scuff;
      pixels[k] = wear;
      pixels[k + 1] = wear - 3;
      pixels[k + 2] = wear - 7;
      pixels[k + 3] = 255;
    }
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), n, n);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
const map = weathering();
export function metalFinish(color: number, metalness: number, roughness: number) {
  return new MeshStandardMaterial({ color, metalness, roughness, map, roughnessMap: map });
}
export function metalUV(geo: BufferGeometry) {
  const pos = geo.getAttribute('position'),
    normal = geo.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const vertical = Math.abs(normal.getZ(i)) < 0.5;
    uv[i * 2] = (vertical && Math.abs(normal.getX(i)) > 0.65 ? y : x) / 192;
    uv[i * 2 + 1] = (vertical ? z : y) / 192;
  }
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}
