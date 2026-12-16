import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from 'three';

import {
  type Design,
  outline,
} from './designs.ts';
function deckGeometry(d: Design) {
  const shape = outline(d);
  const outlinePath = new Shape();
  for (const [i, [x, y]] of shape.entries())
    if (i === 0) outlinePath.moveTo(x, y);
    else outlinePath.lineTo(x, y);
  outlinePath.closePath();
  const geometry = new ShapeGeometry(outlinePath, 32);
  const pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + 184) / 464, (pos.getY(i) + 86) / 172);
  }
  return geometry;
}
function deckFinish() {
  const pixelsPerUnit = 4;
  const width = 464 * pixelsPerUnit,
    height = 172 * pixelsPerUnit;
  const rgba = new Uint8Array(width * height * 4);
  for (let j = 0; j < height; j++) {
    const y = (j + 0.5) / pixelsPerUnit;
    const v = Math.abs(y - 86);
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / pixelsPerUnit;
      const walkway = v < 12 && x < 267;
      const perimeter = Math.abs((x - 284) * 0.4 + v - 53);
      const ring = x > 317 && perimeter < 0.65;
      const border = v > 10 && v < 11 && x < 265;
      const hatch = Math.abs(Math.hypot(x - 58, y - 86) - 33) < 0.72;
      const grain = Math.sin(i * 47 + j * 0.04) * 1.8 + Math.cos(j * 82 + i * 2.73) * 1.4;
      const tint = grain + (border || ring ? 37 : hatch ? -19 : 0);
      const index = 4 * (j * width + i);
      rgba[index] = (walkway ? 83 : 62) + tint;
      rgba[index + 1] = (walkway ? 80 : 70) + tint;
      rgba[index + 2] = (walkway ? 86 : 82) + tint;
      rgba[index + 3] = 255;
    }
  }
  const texture = new DataTexture(rgba, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return new MeshStandardMaterial({ map: texture, roughness: 0.66, metalness: 0.27 });
}
const decks = new Map<Design, ShapeGeometry>();
const finish = deckFinish();
export function deckFloor(d: Design) {
  let geo = decks.get(d);
  if (!geo) {
    geo = deckGeometry(d);
    decks.set(d, geo);
  }
  const surface = new Mesh(geo, finish);
  surface.position.z = 1;
  surface.name = 'Deck floor';
  surface.receiveShadow = true;
  return surface;
}
