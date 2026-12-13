import type {
  FloorTile,
} from '../sim/ship.ts';
import type {
  BiomeBand,
  BiomeProfile,
} from '../sim/spaceBiomes.ts';
import {
  hashCoordinates,
} from '../sim/universe.ts';
import type {
  SkyPainter,
} from './gpuSky.ts';
import {
  layer,
} from './pixels.ts';

const tileSize = 104;
const cloudSize = 690;
const cloudImages = new Map<string, HTMLCanvasElement>();
const cloudLimit = 36;
const rgbChannels = [
  [0, 16],
  [1, 8],
  [2, 0],
] as const;
const skies = {
  theEmpty: { haze: 0.06, dust: 0.08, filament: 0 },
  ironFields: { haze: 0.38, dust: 0.86, filament: 0.7 },
  frozenExpanse: { haze: 0.37, dust: 0.75, filament: 0.6 },
  violetNebula: { haze: 0.75, dust: 0.48, filament: 0.85 },
  theGraveyard: { haze: 0.23, dust: 0.78, filament: 0.85 },
  emeraldClouds: { haze: 0.67, dust: 0.58, filament: 0.55 },
  crimsonAbyss: { haze: 0.62, dust: 0.43, filament: 0.92 },
  ancientTerritory: { haze: 0.27, dust: 0.7, filament: 0.62 },
  livingSpace: { haze: 0.49, dust: 0.62, filament: 0.83 },
  theSilence: { haze: 0, dust: 0, filament: 0 },
  fracturedReality: { haze: 0.54, dust: 0.64, filament: 1 },
  goldenExpanse: { haze: 0.52, dust: 0.91, filament: 0.77 },
} as const satisfies Record<BiomeProfile['id'], { haze: number; dust: number; filament: number }>;

export type DeepSpaceSky = { biome: BiomeBand; time: number; reduced: boolean };

export function smoothNoise(x: number, y: number, salt: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const u = x - left;
  const v = y - top;
  const across = u * u * (3 - 2 * u);
  const down = v * v * (3 - 2 * v);
  const upper =
    (1 - across) * hashCoordinates(left, top, salt) + across * hashCoordinates(left + 1, top, salt);
  const lower =
    (1 - across) * hashCoordinates(left, top + 1, salt) +
    across * hashCoordinates(left + 1, top + 1, salt);
  return ((1 - down) * upper + down * lower) / 4294967296;
}

function cloudImage(profile: BiomeProfile, variant: number): HTMLCanvasElement {
  const key = profile.id + ':' + variant;
  const existing = cloudImages.get(key);
  if (existing) return existing;

  const canvas = layer(tileSize, tileSize);
  const image = canvas.createImageData(tileSize, tileSize);
  const color = Number.parseInt(profile.palette.tint.slice(1), 16);
  const highlight = Number.parseInt(profile.palette.light.slice(1), 16);
  const seed = 29 + variant * 359;
  const { filament } = skies[profile.id];
  for (let y = 0; y < tileSize; y++) {
    for (let x = 0; x < tileSize; x++) {
      const u = (2 * x) / tileSize - 1;
      const v = (2 * y) / tileSize - 1;
      const ripple = smoothNoise(u * 3 + 4, v * 2 + 3, seed);
      const flow = Math.sin(u * 3 + v * 5 + ripple * 5) * (0.18 + filament * 0.42);
      const strata = smoothNoise(u * 2.7 + 3 * ripple + flow, v * 6 - u * 4, seed + 11);
      const fine = smoothNoise(u * 15 - ripple * 8, v * 14, seed + 38);
      const edge = Math.max(0, 1 - u * u - v * v);
      const contrast = 0.54 * ripple + 0.27 * strata + 0.19 * fine;
      const thread = Math.max(0, 0.19 - Math.abs(strata - 0.57)) * filament;
      const offset = (y * tileSize + x) * 4;
      const shimmer = Math.min(0.6, thread * 2.9 + Math.max(0, fine - 0.62) * 0.5);
      for (const [channel, shift] of rgbChannels) {
        const base = (color >>> shift) & 255;
        const top = (highlight >>> shift) & 255;
        image.data[offset + channel] = base + (top - base) * shimmer;
      }
      image.data[offset + 3] = edge ** 1.4 * (Math.max(0, contrast - 0.21) + thread) * 177;
    }
  }
  canvas.putImageData(image, 0, 0);
  if (cloudImages.size >= cloudLimit) {
    const oldest = cloudImages.keys().next().value;
    if (oldest !== undefined) cloudImages.delete(oldest);
  }
  cloudImages.set(key, canvas.canvas);
  return canvas.canvas;
}

function paintHaze(
  c: SkyPainter,
  width: number,
  height: number,
  location: FloorTile,
  profile: BiomeProfile,
  strength: number,
): void {
  if (strength < 0.007) return;
  const stretch = 1 + skies[profile.id].filament * 0.34;
  const offsetX = location.x * 0.042;
  const offsetY = location.y * 0.042;
  const firstX = Math.floor(offsetX / cloudSize) - 1;
  const lastX = Math.floor((offsetX + width) / cloudSize) + 1;
  const firstY = Math.floor(offsetY / cloudSize) - 1;
  const lastY = Math.floor((offsetY + height) / cloudSize) + 1;
  c.save();
  c.globalAlpha = strength;
  c.imageSmoothingEnabled = true;
  for (let y = firstY; y <= lastY; y++) {
    for (let x = firstX; x <= lastX; x++) {
      const value = hashCoordinates(x, y, 892);
      const scale = cloudSize * (1.05 + (value % 55) / 100);
      const cloudWidth = scale * stretch;
      const cloudHeight = scale / stretch;
      const left = x * cloudSize - offsetX + ((value >>> 15) % 320) - cloudWidth * 0.5;
      const top = y * cloudSize - offsetY + ((value >>> 22) % 320) - cloudHeight * 0.32;
      if (left > width || left + cloudWidth < 0 || top > height || top + cloudHeight < 0) continue;
      c.drawImage(cloudImage(profile, value % 3), left, top, cloudWidth, cloudHeight);
    }
  }
  c.restore();
}

function paintDust(
  c: SkyPainter,
  width: number,
  height: number,
  location: FloorTile,
  profile: BiomeProfile,
  strength: number,
  time: number,
): void {
  if (strength < 0.01) return;
  const fractured = profile.id === 'fracturedReality';
  const ice = profile.id === 'frozenExpanse';
  const flakes = profile.id === 'theGraveyard' || profile.id === 'ironFields';
  const glints = profile.id === 'goldenExpanse';
  const spores = profile.id === 'livingSpace' || profile.id === 'emeraldClouds';
  const dustSize = 104;
  const offsetX = location.x * 0.27;
  const offsetY = location.y * 0.27;
  const firstX = Math.floor(offsetX / dustSize) - 1;
  const lastX = Math.floor((offsetX + width) / dustSize);
  const firstY = Math.floor(offsetY / dustSize) - 1;
  const lastY = Math.floor((offsetY + height) / dustSize);
  c.save();
  for (let y = firstY; y <= lastY; y++) {
    for (let x = firstX; x <= lastX; x++) {
      const value = hashCoordinates(x, y, 563);
      const sx = Math.round(x * dustSize - offsetX + (value % dustSize));
      const sy = Math.round(y * dustSize - offsetY + ((value >>> 11) % dustSize));
      const drift = Math.sin(time * 0.2 + value) * (fractured ? 7 : 2);
      const bright = 0.12 + ((value >>> 24) % 12) * 0.034;
      c.globalAlpha = bright * strength;
      c.fillStyle = value % 5 ? profile.palette.stars : profile.palette.light;
      if (ice && value % 6 === 0) {
        c.fillRect(sx, sy + drift, 5, 1);
        c.fillRect(sx + 2, sy + drift - 2, 1, 5);
      } else if ((fractured || flakes) && value % 4 === 0) {
        c.fillRect(sx, sy + drift, 3, 1);
        c.fillRect(sx + 2, sy + 1 + drift, 2, 1);
        if (fractured) c.fillRect(sx + 7, sy + drift - 4, 5, 1);
      } else if (glints && value % 7 === 0) {
        c.fillRect(sx - 1, sy + drift, 4, 1);
        c.fillRect(sx, sy + drift - 1, 2, 3);
      } else if (spores && value % 6 === 0) {
        c.fillRect(sx, sy + drift, 2, 2);
        c.fillRect(sx + 4, sy + 2 - drift, 1, 1);
      } else {
        c.fillRect(sx, sy + drift, value % 7 ? 1 : 2, 1);
      }
    }
  }
  c.restore();
}

export function paintDeepSky(
  c: SkyPainter,
  width: number,
  height: number,
  location: FloorTile,
  sky: DeepSpaceSky,
): void {
  const { layers, palette } = sky.biome;
  c.fillStyle = palette.background;
  c.fillRect(0, 0, width, height);
  for (const { profile, weight } of layers) {
    const { haze, dust } = skies[profile.id];
    paintHaze(c, width, height, location, profile, haze * weight);
    const strength = dust * weight * (sky.reduced ? 0.4 : 1);
    paintDust(c, width, height, location, profile, strength, sky.reduced ? 0 : sky.time);
  }
}
