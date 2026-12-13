import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  planetEnvironment,
} from '../sim/spaceBiomes.ts';
import {
  hashCoordinates,
  type SpaceTarget,
} from '../sim/universe.ts';
import {
  planetColors,
  planetFeatures,
} from './deepSpacePlanet.ts';
import {
  type DeepSpaceSky,
  paintDeepSky,
  smoothNoise,
} from './deepSpaceSky.ts';
import type {
  SkyPainter,
} from './gpuSky.ts';
import {
  type Surface,
  surface,
} from './pixels.ts';

const starLayers = [
  { cell: 98, parallax: 0.055, alpha: 0.26, salt: 19 },
  { cell: 180, parallax: 0.17, alpha: 0.52, salt: 47 },
  { cell: 280, parallax: 0.36, alpha: 0.78, salt: 79 },
] as const;
const starColors = ['#9299a9', '#c2b09a', '#a4b4c8', '#ddd8ca'] as const;
const coldStarColors = ['#60809c', '#8faecc', '#a0b8d6', '#d6e4fa'] as const;

/** Sparse, deterministic deep-space layers. No repeated screen-sized image or fixed planet. */
export function drawStarfield(
  c: SkyPainter,
  width: number,
  height: number,
  location: FloorTile,
  cold = false,
  sky?: DeepSpaceSky,
): void {
  const shades = cold ? coldStarColors : starColors;
  if (sky) paintDeepSky(c, width, height, location, sky);
  else {
    c.fillStyle = cold ? '#03050b' : '#020307';
    c.fillRect(0, 0, width, height);
  }
  const density = sky?.biome.starDensity ?? 1;
  if (density <= 0) return;
  const fracture =
    sky?.biome.layers.find(({ profile }) => profile.id === 'fracturedReality')?.weight ?? 0;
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
        const sx = x * cell + (value % cell) - offsetX;
        const sy = y * cell + (hashCoordinates(x, y, salt + 1) % cell) - offsetY;
        const opacity = sky
          ? Math.min(1, Math.max(0, (density - (value >>> 8) / 16777216) * 6))
          : 1;
        if (opacity <= 0) continue;
        const displacement = fracture * (Math.sin(sy / 75 + y * 0.18) * 11 + Math.sin(sy / 28) * 4);
        c.fillStyle =
          sky && value % 3 !== 0
            ? sky.biome.palette.stars
            : (shades[(value >>> 9) % shades.length] ?? shades[0]);
        c.globalAlpha = opacity * alpha * (0.25 + (value % 79) / 105);
        const size = value % 97 === 0 ? 2 : 1;
        c.fillRect(sky ? Math.round(sx + displacement) : sx, sky ? Math.round(sy) : sy, size, size);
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
const planetPalettes = [
  { surface: [190, 122, 74], glow: [157, 102, 63], bands: true },
  { surface: [106, 151, 176], glow: [83, 138, 198], bands: false },
  { surface: [133, 145, 124], glow: [116, 155, 138], bands: false },
  { surface: [167, 128, 152], glow: [146, 114, 174], bands: true },
] as const;

function planetSprite(target: SpaceTarget, explore: boolean): HTMLCanvasElement {
  const id = explore ? target.id + ':biome' : target.id;
  const cached = planetSprites.get(id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const radius = 160;
  canvas.width = radius * 2;
  canvas.height = radius * 2;
  const c = surface(canvas);
  const image = c.createImageData(canvas.width, canvas.height);
  const [, sectorX, sectorY] = target.id.split(':');
  const seed = hashCoordinates(Number(sectorX), Number(sectorY), 38);
  const choice = seed % planetPalettes.length;
  const { surface: base, glow, bands } = planetPalettes[choice] ?? planetPalettes[0];
  const environment = explore ? (target.planetBiome ?? planetEnvironment(target.id).id) : null;
  const colors = environment ? planetColors[environment] : null;
  for (let y = -radius; y < radius; y++) {
    for (let x = -radius; x < radius; x++) {
      const u = x / radius;
      const v = y / radius;
      if (u * u + v * v > 1) continue;
      const z = Math.sqrt(1 - u * u - v * v);
      const light = Math.max(0, -u * 0.67 - v * 0.37 + z * 0.46);
      const cloud = Math.sin(v * 27 + u * 5 + Math.sin(u * 9 + v * 10) * 1.28);
      const terrain =
        smoothNoise(u * 4, v * 4, seed) * 0.75 + smoothNoise(u * 14, v * 14, seed + 113) * 0.25;
      const atmosphere = smoothNoise(u * 10 + v * 3, v * 7, seed + 67);
      const pattern = bands
        ? 0.9 + cloud * 0.17 + terrain * 0.13
        : 0.61 + terrain * 0.45 + Math.max(0, atmosphere - 0.52) * 0.65;
      const grain = (hashCoordinates(x, y, 51) % 11) / 150;
      const shade = 0.08 + light * (pattern + grain);
      const air = Math.max(0, 1 - z * 1.65) ** 2 * (0.08 + light * 0.38);
      const pixel = 4 * ((y + radius) * image.width + x + radius);
      if (environment && colors) {
        const { accent, emission } = planetFeatures(environment, u, v, seed, terrain, cloud);
        const softness = Math.max(0, (atmosphere - 0.56) * 0.51);
        const exposure = 0.06 + light * (0.85 + grain - 0.1 * softness);
        for (const channel of [0, 1, 2] as const) {
          const ground = (1 - accent) * colors.base[channel] + accent * colors.accent[channel];
          image.data[pixel + channel] =
            ground * exposure +
            colors.atmosphere[channel] * (air + light * softness) +
            colors.accent[channel] * emission;
        }
      } else {
        image.data[pixel] = base[0] * shade + glow[0] * air;
        image.data[pixel + 1] = base[1] * shade + glow[1] * air;
        image.data[pixel + 2] = base[2] * shade + glow[2] * air;
      }
      image.data[pixel + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  if (planetSprites.size >= 32) {
    const oldest = planetSprites.keys().next().value;
    if (oldest !== undefined) planetSprites.delete(oldest);
  }
  planetSprites.set(id, canvas);
  return canvas;
}

/** Planet artwork is separate from collision and never attached to the camera. */
export function paintPlanet(
  c: Surface,
  target: SpaceTarget,
  point: FloorTile,
  radius: number,
  explore = false,
): void {
  c.drawImage(
    planetSprite(target, explore),
    point.x - radius,
    point.y - radius,
    Math.max(1, radius * 2),
    Math.max(1, radius * 2),
  );
}
