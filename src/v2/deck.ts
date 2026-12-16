import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from 'three';

import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import {
  type Design,
  outline,
} from './designs.ts';
function deckGeometry(d: Design, extension: number) {
  const shape = outline(d, extension);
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
  const rgba = new Uint8ClampedArray(width * height * 4);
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
      // Etched mesh, flush fasteners and recessed strips stay on a single floor surface.
      const tread = walkway && x > 88 && v < 8;
      const grooves = tread && (x + v * 0.52) % 3.2 < 1.18;
      const threshold = walkway && x > 88 && Math.abs((x - 89) % 43) < 1.7;
      const track = x > 272 && x < 355 && Math.abs(v - 9) < 1;
      const bolt = v > 8 && v < 9 && x % 8 < 1;
      const landing = Math.hypot((x - 310) * 0.8, v);
      const seal = Math.abs(landing - 16) < 1.2 || Math.abs(landing - 18.5) < 0.4;
      // Dirt in the track margins, boots polishing the centre and hairline scratches.
      const dirt = spaceFraction(i >> 3, j >> 3, 93);
      const abrasion = spaceFraction(i, j, 73);
      const scratch = spaceFraction(i >> 5, Math.floor(j + i * 0.27), 41) > 0.975;
      const grime =
        0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(v * 0.33)) * Math.cos(y * 0.16 + x * 0.08);
      const wear =
        (abrasion - 0.5) * 23 +
        (dirt - 0.5) * 9 +
        (scratch ? 34 : 0) -
        (v > 7 && v < 17 ? 26 : 12) * grime +
        (walkway && v < 4 ? 7 : 0);
      const tint =
        grain +
        wear +
        (border || ring || bolt
          ? 39
          : hatch || seal || track
            ? -24
            : threshold
              ? 11
              : grooves
                ? -18
                : tread
                  ? 4
                  : 0);
      const index = 4 * (j * width + i);
      rgba[index] = (walkway ? 71 : 45) + tint;
      rgba[index + 1] = (walkway ? 73 : 51) + tint;
      rgba[index + 2] = (walkway ? 77 : 58) + tint;
      rgba[index + 3] = 255;
    }
  }
  const texture = new DataTexture(new Uint8Array(rgba.buffer), width, height);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return new MeshStandardMaterial({ map: texture, roughness: 0.66, metalness: 0.27 });
}
const decks = new Map<string, ShapeGeometry>();
const finish = deckFinish();
export function deckFloor(d: Design, extension = 0) {
  const key = d.name + extension;
  let geo = decks.get(key);
  if (!geo) {
    geo = deckGeometry(d, extension);
    decks.set(key, geo);
  }
  const surface = new Mesh(geo, finish);
  surface.position.z = 1;
  surface.name = 'Deck floor';
  surface.receiveShadow = true;
  return surface;
}
