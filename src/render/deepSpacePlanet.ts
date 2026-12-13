import type {
  planetEnvironment,
} from '../sim/spaceBiomes.ts';
import {
  smoothNoise,
} from './deepSpaceSky.ts';

type EnvironmentId = ReturnType<typeof planetEnvironment>['id'];
type PlanetColors = {
  base: readonly [number, number, number];
  accent: readonly [number, number, number];
  atmosphere: readonly [number, number, number];
};

export const planetColors = {
  ocean: { base: [23, 80, 138], accent: [154, 197, 180], atmosphere: [65, 152, 205] },
  jungle: { base: [28, 78, 74], accent: [92, 163, 79], atmosphere: [91, 153, 137] },
  ice: { base: [64, 123, 159], accent: [208, 228, 231], atmosphere: [139, 183, 223] },
  volcanic: { base: [54, 42, 49], accent: [240, 91, 33], atmosphere: [173, 61, 43] },
  desert: { base: [150, 97, 59], accent: [230, 170, 100], atmosphere: [174, 116, 66] },
  crystal: { base: [83, 69, 143], accent: [143, 232, 219], atmosphere: [102, 91, 224] },
  organic: { base: [76, 47, 97], accent: [192, 122, 161], atmosphere: [118, 87, 155] },
  artificial: { base: [54, 74, 79], accent: [195, 205, 151], atmosphere: [82, 145, 128] },
} as const satisfies Record<EnvironmentId, PlanetColors>;

const maxUnit = (n: number) => Math.max(0, Math.min(1, n));

export function planetFeatures(
  environment: EnvironmentId,
  u: number,
  v: number,
  seed: number,
  terrain: number,
  cloud: number,
): { accent: number; emission: number } {
  switch (environment) {
    case 'ocean': {
      const water = smoothNoise(u * 5 + 13, v * 9 + 2, seed + 18);
      const shallows = Math.max(0, 0.23 - Math.abs(terrain - 0.65)) * 2;
      return { accent: maxUnit(water ** 4 * 0.62 + shallows), emission: 0 };
    }
    case 'jungle': {
      const river = Math.abs(smoothNoise(u * 6 + terrain, v * 6 - terrain, seed + 81) - 0.45);
      const foliage = terrain ** 2 * 1.24;
      return { accent: maxUnit(foliage - (river < 0.022 ? 0.25 : 0)), emission: 0 };
    }
    case 'ice': {
      const crack = Math.abs(smoothNoise(u * 13, v * 16, seed + 112) - 0.48);
      const iceCap = Math.abs(v - u * 0.22);
      return {
        accent: maxUnit(0.21 + terrain * 0.65 + iceCap * 0.44 - (crack < 0.03 ? 0.4 : 0)),
        emission: 0,
      };
    }
    case 'volcanic': {
      const heat = smoothNoise(u * 9 + terrain * 2, v * 12 - terrain * 2, seed + 53);
      const seam = Math.max(0, 1 - Math.abs(heat - 0.53) * (17 - 8 * terrain));
      return { accent: 0.05 + seam ** 3 * 0.9, emission: seam ** 6 * 0.38 };
    }
    case 'desert': {
      const scar = smoothNoise(u * 22 + cloud * 0.05, v * 16, seed + 67);
      const bands = 0.5 + Math.sin(v * 72 + cloud * 4 + terrain * 20 + u * 9) * 0.5;
      return { accent: maxUnit(terrain * 0.46 + bands * 0.24 + scar ** 4 * 0.37), emission: 0 };
    }
    case 'crystal': {
      const cut = Math.sin((u + v * 0.7) * 63 + terrain) * Math.sin((v - u) * 49 + terrain);
      const facets = smoothNoise(Math.floor((u + v) * 16), Math.floor((v - u) * 14), seed + 29);
      const accent = maxUnit(facets ** 2 * 0.62 + cut ** 6 * 0.7);
      return { accent, emission: accent ** 5 * 0.13 };
    }
    case 'organic': {
      const fold = Math.sin(v * 50 + Math.sin(u * 16 + terrain) * 2.5 + terrain * 17);
      const tissue = Math.abs(smoothNoise(u * 8, v * 12, seed + 114) - 0.49);
      const accent = maxUnit(terrain * 0.47 + fold ** 8 * 0.23 + (tissue < 0.04 ? 0.25 : 0));
      return { accent, emission: 0.048 * fold ** 10 };
    }
    case 'artificial': {
      const panelX = (u + Math.sin(v * 3.6) * 0.07) * 38;
      const panelY = v * 41;
      const cell = smoothNoise(Math.floor(panelX), Math.floor(panelY), seed + 80);
      const row = panelY - Math.floor(panelY);
      const col = panelX - Math.floor(panelX);
      const lit = (row < 0.12 || col > 0.91) && cell > 0.48;
      return { accent: lit ? 0.85 : cell * 0.36, emission: lit ? 0.14 : 0 };
    }
  }
}
