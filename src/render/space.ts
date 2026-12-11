import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  hashCoordinates,
  type SpaceTarget,
} from '../sim/universe.ts';
import {
  type Surface,
  surface,
} from './pixels.ts';

const starLayers = [
  { cell: 98, parallax: 0.055, alpha: 0.26, salt: 19 },
  { cell: 180, parallax: 0.17, alpha: 0.52, salt: 47 },
  { cell: 280, parallax: 0.36, alpha: 0.78, salt: 79 },
] as const;
const shades = ['#9299a9', '#c2b09a', '#a4b4c8', '#ddd8ca'] as const;

/** Sparse, deterministic deep-space layers. No repeated screen-sized image or fixed planet. */
export function drawStarfield(
  c: Surface,
  width: number,
  height: number,
  location: FloorTile,
): void {
  c.fillStyle = '#020307';
  c.fillRect(0, 0, width, height);
  for (const { cell, parallax, alpha, salt } of starLayers) {
    const offsetX = location.x * parallax;
    const offsetY = location.y * parallax;
    const firstX = Math.floor(offsetX / cell);
    const firstY = Math.floor(offsetY / cell);
    const lastX = Math.floor((offsetX + width) / cell);
    const lastY = Math.floor((offsetY + height) / cell);
    for (let y = firstY; y <= lastY; y++) {
      for (let x = firstX; x <= lastX; x++) {
        const value = hashCoordinates(x, y, salt);
        if (value % 5 === 0) continue;
        const sx = Math.floor(x * cell + (value % cell) - offsetX);
        const sy = Math.floor(y * cell + (hashCoordinates(x, y, salt + 1) % cell) - offsetY);
        c.fillStyle = shades[(value >>> 9) % shades.length] ?? shades[0];
        c.globalAlpha = alpha * (0.25 + (value % 79) / 105);
        const size = value % 97 === 0 ? 2 : 1;
        c.fillRect(sx, sy, size, size);
      }
    }
  }
  c.globalAlpha = 1;
}

export function paintSpace(canvas: HTMLCanvasElement): void {
  canvas.width = Math.max(1, Math.ceil(window.innerWidth));
  canvas.height = Math.max(1, Math.ceil(window.innerHeight));
  drawStarfield(surface(canvas), canvas.width, canvas.height, { x: 0, y: 0 });
}

const planetSprites = new Map<string, HTMLCanvasElement>();

function planetSprite(target: SpaceTarget): HTMLCanvasElement {
  const cached = planetSprites.get(target.id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const radius = 80;
  canvas.width = radius * 2;
  canvas.height = radius * 2;
  const c = surface(canvas);
  const palette =
    hashCoordinates(
      Math.floor(target.position.x / 4096),
      Math.floor(target.position.y / 4096),
      38,
    ) % 3;
  const base = [
    [138, 89, 58],
    [75, 109, 132],
    [122, 112, 80],
  ][palette] ?? [138, 89, 58];
  for (let y = -radius; y < radius; y++) {
    for (let x = -radius; x < radius; x++) {
      const u = x / radius;
      const v = y / radius;
      if (u * u + v * v > 1) continue;
      const z = Math.sqrt(1 - u * u - v * v);
      const light = Math.max(0, -u * 0.75 - v * 0.45 + z * 0.22);
      const band = 0.85 + 0.16 * Math.sin(v * 29 + u * 4 + Math.sin(u * 12) * 0.6);
      const detail = (hashCoordinates(x, y, 51) % 13) / 100;
      const shade = 0.075 + light * band + detail * light;
      c.fillStyle = `rgb(${base.map((channel) => Math.min(255, Math.round(channel * shade))).join(',')})`;
      c.fillRect(x + radius, y + radius, 1, 1);
    }
  }
  if (planetSprites.size >= 32) {
    const oldest = planetSprites.keys().next().value;
    if (oldest !== undefined) planetSprites.delete(oldest);
  }
  planetSprites.set(target.id, canvas);
  return canvas;
}

/** Planet artwork is separate from collision and never attached to the camera. */
export function paintPlanet(
  c: Surface,
  target: SpaceTarget,
  point: FloorTile,
  radius: number,
): void {
  c.drawImage(
    planetSprite(target),
    Math.round(point.x - radius),
    Math.round(point.y - radius),
    Math.max(1, Math.round(radius * 2)),
    Math.max(1, Math.round(radius * 2)),
  );
}
