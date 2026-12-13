import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  hashCoordinates,
  sectorSize,
  spaceCell,
  spaceFraction,
  universeSeed,
  visibleSpaceCells,
  visibleSpaceCircle,
} from './spaceCoordinates.ts';
import type {
  FaunaId,
} from './spaceFauna.ts';

export type BiomeId =
  | 'theEmpty'
  | 'ironFields'
  | 'frozenExpanse'
  | 'violetNebula'
  | 'theGraveyard'
  | 'emeraldClouds'
  | 'crimsonAbyss'
  | 'ancientTerritory'
  | 'livingSpace'
  | 'theSilence'
  | 'fracturedReality'
  | 'goldenExpanse';

export type PlanetBiomeId =
  'ocean' | 'jungle' | 'ice' | 'volcanic' | 'desert' | 'crystal' | 'organic' | 'artificial';

export type BiomePalette = {
  readonly background: string;
  readonly tint: string;
  readonly light: string;
  readonly stars: string;
};

export type BiomeAmbience = {
  readonly frequency: number;
  readonly warmth: number;
  readonly volume: number;
};

export type BiomeProfile = {
  readonly id: BiomeId;
  readonly name: string;
  readonly description: string;
  readonly palette: BiomePalette;
  readonly starDensity: number;
  readonly ambience: BiomeAmbience;
  readonly fauna: readonly FaunaId[];
  readonly resources: {
    readonly ironOre: number;
    readonly copperOre: number;
    readonly titaniumOre: number;
    readonly ice: number;
    readonly wreck: number;
  };
  readonly planetTypes: readonly PlanetBiomeId[];
};

function palette(background: string, tint: string, light: string, stars: string): BiomePalette {
  return { background, tint, light, stars };
}

export const spaceBiomes = {
  theEmpty: {
    id: 'theEmpty',
    name: 'The Empty',
    description: 'The gaps between lights stretch into long, still crossings.',
    palette: palette('#020309', '#13172c', '#606b9b', '#a7adbd'),
    starDensity: 0.25,
    ambience: { frequency: 43, warmth: 0.2, volume: 0.22 },
    fauna: ['voidRay'],
    resources: { ironOre: 0.16, copperOre: 0.08, titaniumOre: 0.06, ice: 0.17, wreck: 0.12 },
    planetTypes: ['desert', 'ice', 'ocean'],
  },
  ironFields: {
    id: 'ironFields',
    name: 'Iron Fields',
    description: 'Iron-rich dust follows the old trajectories of cold, rusty belts.',
    palette: palette('#090508', '#683629', '#c27852', '#dec0a3'),
    starDensity: 0.72,
    ambience: { frequency: 49, warmth: 0.55, volume: 0.46 },
    fauna: ['crystalCrawler', 'lanternSwarm', 'hullParasite'],
    resources: { ironOre: 0.99, copperOre: 0.45, titaniumOre: 0.21, ice: 0.09, wreck: 0.22 },
    planetTypes: ['desert', 'ocean', 'volcanic', 'crystal'],
  },
  frozenExpanse: {
    id: 'frozenExpanse',
    name: 'Frozen Expanse',
    description: 'Comet ice and frozen hulls reflect light across blue-white dust lanes.',
    palette: palette('#040910', '#23496d', '#81c5db', '#b7e0ea'),
    starDensity: 0.75,
    ambience: { frequency: 87, warmth: 0.16, volume: 0.56 },
    fauna: ['voidRay', 'starWhale', 'crystalCrawler'],
    resources: { ironOre: 0.26, copperOre: 0.12, titaniumOre: 0.52, ice: 0.99, wreck: 0.66 },
    planetTypes: ['ice', 'ice', 'ocean', 'crystal'],
  },
  violetNebula: {
    id: 'violetNebula',
    name: 'Violet Nebula',
    description: 'Violet dust scatters radio traffic into pulses that seem to answer each other.',
    palette: palette('#090517', '#573286', '#ba82d0', '#ddc2ed'),
    starDensity: 0.57,
    ambience: { frequency: 58, warmth: 0.45, volume: 0.69 },
    fauna: ['jellyfish', 'nebulaSerpent', 'lanternSwarm'],
    resources: { ironOre: 0.33, copperOre: 0.51, titaniumOre: 0.48, ice: 0.36, wreck: 0.3 },
    planetTypes: ['crystal', 'ocean', 'desert', 'artificial'],
  },
  theGraveyard: {
    id: 'theGraveyard',
    name: 'The Graveyard',
    description: 'Derelicts lie in intersecting lanes with their windows still facing inward.',
    palette: palette('#070708', '#33353f', '#8b9b92', '#b1b5a7'),
    starDensity: 0.38,
    ambience: { frequency: 36, warmth: 0.24, volume: 0.49 },
    fauna: ['hullParasite', 'voidRay', 'lanternSwarm'],
    resources: { ironOre: 0.48, copperOre: 0.35, titaniumOre: 0.52, ice: 0.31, wreck: 0.99 },
    planetTypes: ['artificial', 'desert', 'ice'],
  },
  emeraldClouds: {
    id: 'emeraldClouds',
    name: 'Emerald Clouds',
    description: 'Green clouds bloom and fade around drifting colonies of light-sensitive life.',
    palette: palette('#040c0b', '#225a42', '#77c384', '#b6d6b1'),
    starDensity: 0.7,
    ambience: { frequency: 67, warmth: 0.61, volume: 0.51 },
    fauna: ['jellyfish', 'lanternSwarm', 'voidRay'],
    resources: { ironOre: 0.31, copperOre: 0.28, titaniumOre: 0.19, ice: 0.62, wreck: 0.23 },
    planetTypes: ['jungle', 'jungle', 'ocean', 'organic'],
  },
  crimsonAbyss: {
    id: 'crimsonAbyss',
    name: 'Crimson Abyss',
    description:
      'Red sheets of plasma frame dark worlds and distort instruments near the brightest fronts.',
    palette: palette('#100407', '#702335', '#df5965', '#efac94'),
    starDensity: 0.42,
    ambience: { frequency: 30, warmth: 0.72, volume: 0.64 },
    fauna: ['nebulaSerpent', 'starWhale'],
    resources: { ironOre: 0.79, copperOre: 0.41, titaniumOre: 0.62, ice: 0.07, wreck: 0.4 },
    planetTypes: ['volcanic', 'volcanic', 'desert', 'artificial'],
  },
  ancientTerritory: {
    id: 'ancientTerritory',
    name: 'Ancient Territory',
    description:
      'Metal ribs, engraved beacons and empty windows mark the edge of the old Maker routes.',
    palette: palette('#0c0908', '#4b453c', '#bf9a70', '#e1cbb1'),
    starDensity: 0.64,
    ambience: { frequency: 51, warmth: 0.37, volume: 0.52 },
    fauna: ['crystalCrawler', 'hullParasite', 'starWhale'],
    resources: { ironOre: 0.55, copperOre: 0.41, titaniumOre: 0.65, ice: 0.2, wreck: 0.87 },
    planetTypes: ['artificial', 'desert', 'crystal'],
  },
  livingSpace: {
    id: 'livingSpace',
    name: 'Living Space',
    description:
      'Huge translucent folds feed from pale blue currents; no edge of this habitat stays still.',
    palette: palette('#061017', '#245260', '#76bcac', '#addcce'),
    starDensity: 0.62,
    ambience: { frequency: 62, warmth: 0.66, volume: 0.57 },
    fauna: ['jellyfish', 'starWhale', 'nebulaSerpent', 'leviathan'],
    resources: { ironOre: 0.16, copperOre: 0.32, titaniumOre: 0.18, ice: 0.59, wreck: 0.08 },
    planetTypes: ['organic', 'organic', 'jungle', 'ocean'],
  },
  theSilence: {
    id: 'theSilence',
    name: 'The Silence',
    description: 'Beyond this boundary there are no visible stars. Even the receiver falls quiet.',
    palette: palette('#010103', '#080914', '#272b48', '#555673'),
    starDensity: 0,
    ambience: { frequency: 27, warmth: 0.1, volume: 0 },
    fauna: ['leviathan'],
    resources: { ironOre: 0.11, copperOre: 0.08, titaniumOre: 0.07, ice: 0.15, wreck: 0.07 },
    planetTypes: ['ice', 'artificial', 'organic'],
  },
  fracturedReality: {
    id: 'fracturedReality',
    name: 'Fractured Reality',
    description:
      'Light doubles at the edge of ragged gravity lenses, bending straight lines out of sight.',
    palette: palette('#080718', '#3d3a8c', '#a49cf2', '#ddd4ff'),
    starDensity: 0.51,
    ambience: { frequency: 74, warmth: 0.28, volume: 0.61 },
    fauna: ['nebulaSerpent', 'voidRay', 'leviathan'],
    resources: { ironOre: 0.23, copperOre: 0.39, titaniumOre: 0.82, ice: 0.36, wreck: 0.28 },
    planetTypes: ['crystal', 'organic', 'artificial', 'volcanic'],
  },
  goldenExpanse: {
    id: 'goldenExpanse',
    name: 'Golden Expanse',
    description:
      'Warm stars catch drifting gold-colored dust and bright metallic crystal fragments.',
    palette: palette('#0d0803', '#755027', '#e1b16a', '#f7deb3'),
    starDensity: 0.92,
    ambience: { frequency: 80, warmth: 0.83, volume: 0.54 },
    fauna: ['crystalCrawler', 'lanternSwarm', 'starWhale'],
    resources: { ironOre: 0.46, copperOre: 0.97, titaniumOre: 0.88, ice: 0.11, wreck: 0.2 },
    planetTypes: ['desert', 'crystal', 'volcanic', 'ocean'],
  },
} as const satisfies { readonly [Id in BiomeId]: BiomeProfile & { readonly id: Id } };

const biomeIds = Object.keys(spaceBiomes) as BiomeId[];

export const regionSectorSpans = {
  sector: 1,
  region: 6,
  stellar: 8,
  galactic: 48,
  deep: 128,
} as const;

const regionSpan = sectorSize * regionSectorSpans.region;
const stellarSpan = sectorSize * regionSectorSpans.stellar;
const galacticSpan = sectorSize * regionSectorSpans.galactic;
const deepSpan = sectorSize * regionSectorSpans.deep;
const blendDistance = sectorSize * 1.7;

type BiomeSite = {
  readonly position: FloorTile;
  readonly id: BiomeId;
};

const homeSites: Readonly<Record<string, BiomeSite>> = {
  '0:0': { position: { x: 0, y: 0 }, id: 'ironFields' },
  '0:-1': { position: { x: 700, y: -8400 }, id: 'ancientTerritory' },
  '1:0': { position: { x: 13200, y: -300 }, id: 'violetNebula' },
  '-1:0': { position: { x: -13200, y: 500 }, id: 'frozenExpanse' },
  '0:1': { position: { x: -1800, y: 17300 }, id: 'livingSpace' },
};

function biomeSite(x: number, y: number): BiomeSite {
  return (
    homeSites[String(x) + ':' + y] ?? {
      position: {
        x: (x + (spaceFraction(x, y, 402) - 0.5) * 0.36) * regionSpan,
        y: (y + (spaceFraction(x, y, 403) - 0.5) * 0.36) * regionSpan,
      },
      id: biomeIds[hashCoordinates(x, y, universeSeed + 401) % biomeIds.length] ?? 'theEmpty',
    }
  );
}

type BiomeCandidate = {
  readonly profile: BiomeProfile;
  readonly distance: number;
};

function biomeCandidates(position: FloorTile): BiomeCandidate[] {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y))
    return [{ profile: spaceBiomes.theEmpty, distance: 0 }];
  const cellX = Math.round(position.x / regionSpan);
  const cellY = Math.round(position.y / regionSpan);
  const candidates: BiomeCandidate[] = [];
  for (let y = cellY - 2; y <= cellY + 2; y++) {
    for (let x = cellX - 2; x <= cellX + 2; x++) {
      const site = biomeSite(x, y);
      candidates.push({
        profile: spaceBiomes[site.id],
        distance: Math.hypot(position.x - site.position.x, position.y - site.position.y),
      });
    }
  }
  return candidates.sort((a, b) => a.distance - b.distance);
}

export function biomeProfileAt(position: FloorTile): BiomeProfile {
  return biomeCandidates(position)[0]?.profile ?? spaceBiomes.theEmpty;
}

export type BiomeBand = {
  readonly primary: BiomeProfile;
  readonly secondary: BiomeProfile;
  readonly blend: number;
  readonly layers: readonly { readonly profile: BiomeProfile; readonly weight: number }[];
  readonly palette: BiomePalette;
  readonly starDensity: number;
  readonly ambience: BiomeAmbience;
};

function weightedColor(
  channel: keyof BiomePalette,
  contributions: readonly { profile: BiomeProfile; weight: number }[],
  total: number,
): string {
  const rgb = [0, 0, 0];
  for (const { profile, weight } of contributions) {
    const color = Number.parseInt(profile.palette[channel].slice(1), 16);
    rgb[0] = (rgb[0] ?? 0) + ((color >> 16) & 255) * weight;
    rgb[1] = (rgb[1] ?? 0) + ((color >> 8) & 255) * weight;
    rgb[2] = (rgb[2] ?? 0) + (color & 255) * weight;
  }
  return (
    '#' +
    rgb
      .map((value) =>
        Math.round(value / total)
          .toString(16)
          .padStart(2, '0'))
      .join('')
  );
}

/** Nearby Voronoi sites define regions; every neighboring site fades across its border. */
export function biomeAt(position: FloorTile): BiomeBand {
  const candidates = biomeCandidates(position);
  const nearestDistance = candidates[0]?.distance ?? 0;
  const primary = candidates[0]?.profile ?? spaceBiomes.theEmpty;
  const contributions = candidates
    .filter(({ distance }) => distance - nearestDistance < blendDistance)
    .map(({ profile, distance }) => {
      const t = 1 - (distance - nearestDistance) / blendDistance;
      return { profile, weight: t * t * (3 - 2 * t) };
    });
  const secondary = contributions.find(({ profile }) => profile.id !== primary.id);
  if (!secondary)
    return {
      primary,
      secondary: primary,
      blend: 0,
      layers: [{ profile: primary, weight: 1 }],
      palette: primary.palette,
      starDensity: primary.starDensity,
      ambience: primary.ambience,
    };
  const total = contributions.reduce((sum, { weight }) => sum + weight, 0);
  const layerWeights = new Map<BiomeProfile, number>();
  for (const { profile, weight } of contributions) {
    layerWeights.set(profile, (layerWeights.get(profile) ?? 0) + weight);
  }
  const mixed = (value: (profile: BiomeProfile) => number) =>
    contributions.reduce((sum, { profile, weight }) => sum + value(profile) * weight, 0) / total;
  return {
    primary,
    secondary: secondary.profile,
    blend: secondary.weight / total,
    layers: [...layerWeights].map(([profile, weight]) => ({ profile, weight: weight / total })),
    palette: palette(
      weightedColor('background', contributions, total),
      weightedColor('tint', contributions, total),
      weightedColor('light', contributions, total),
      weightedColor('stars', contributions, total),
    ),
    starDensity: mixed((profile) => profile.starDensity),
    ambience: {
      frequency: mixed((profile) => profile.ambience.frequency),
      warmth: mixed((profile) => profile.ambience.warmth),
      volume: mixed((profile) => profile.ambience.volume),
    },
  };
}

export function regionAddress(position: FloorTile) {
  return {
    sector: spaceCell(position, sectorSize),
    region: spaceCell(position, regionSpan),
    stellar: spaceCell(position, stellarSpan),
    galactic: spaceCell(position, galacticSpan),
    deep: spaceCell(position, deepSpan),
  };
}

export type PlanetEnvironment = {
  readonly id: PlanetBiomeId;
  readonly name: string;
  readonly description: string;
  readonly color: string;
  readonly samples: readonly string[];
  readonly ecosystem: string;
  readonly signal: string;
};

const environments: Record<PlanetBiomeId, PlanetEnvironment> = {
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    description: 'A deep blue water world with rotating banks of cloud and no continuous land.',
    color: '#478ebe',
    samples: ['Brine plume', 'Basalt vent', 'Buoyant algal mat'],
    ecosystem:
      'Violet algae cross the terminator in wide belts. Plankton backscatter is strongest above volcanic vents.',
    signal: 'A line of salt-white waves curls back against the current at regular intervals.',
  },
  jungle: {
    id: 'jungle',
    name: 'Jungle',
    description: 'A dense canopy rises through low clouds and covers almost every solid surface.',
    color: '#63a95e',
    samples: ['Conductive leaf', 'Airborne spores', 'Silicate pollen'],
    ecosystem:
      'Canopy fans close as the probe shadow passes. The lower forest routes heat through conductive veins.',
    signal: 'Every visible fan turns east three seconds before sunrise.',
  },
  ice: {
    id: 'ice',
    name: 'Ice',
    description: 'Fractured ice continents shine between long ribbons of uncovered dark water.',
    color: '#9bc7df',
    samples: ['Methane frost', 'Pressure ice', 'Borehole water'],
    ecosystem:
      'Swarming organisms cross shallow blue cracks above a warmer ocean trapped below the ice.',
    signal: 'The crack pattern repeats on both poles, offset by exactly one local day.',
  },
  volcanic: {
    id: 'volcanic',
    name: 'Volcanic',
    description: 'Dark continents are traced by active fissures and yellow sulfur clouds.',
    color: '#d9633e',
    samples: ['Obsidian dust', 'Sulfur aerosol', 'Tube-wall film'],
    ecosystem: 'Crust films survive in tunnel mouths, collecting metals before the lava returns.',
    signal: 'Three calderas vent in phase, though their thermal plumes never touch.',
  },
  desert: {
    id: 'desert',
    name: 'Desert',
    description: 'Dust storms uncover stone geometries and bury them again before dawn.',
    color: '#d2a268',
    samples: ['Aeolian quartz', 'Oxide flakes', 'Carved stone'],
    ecosystem:
      'A chain of buried ridges protects pale photosynthetic colonies from the moving dunes.',
    signal: 'A settled storm front reveals an avenue ending at the base of a mountain.',
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal',
    description: 'Giant mineral growths divide reflected sunlight into slow moving bands.',
    color: '#b480d7',
    samples: ['Piezoelectric crystal', 'Glass dust', 'Refracted spectrum'],
    ecosystem:
      'Small shelled organisms feed in mineral shadows and retreat when needle faces catch the sun.',
    signal: 'Probe motor noise rings through the nearest crystal tower for thirteen minutes.',
  },
  organic: {
    id: 'organic',
    name: 'Organic',
    description: 'Vascular trenches and heat-bearing membranes spread across a moving surface.',
    color: '#bb7b91',
    samples: ['Shed membrane', 'Conductive fluid', 'Exhaled isotope'],
    ecosystem:
      'Thin ridges contract when the probe approaches and refill with visible blue fluid as it leaves.',
    signal: 'The terminator has a heartbeat. Smaller pulses answer from below the surface.',
  },
  artificial: {
    id: 'artificial',
    name: 'Artificial',
    description: 'Continuous plating and empty machine cities form a manufactured world.',
    color: '#91b4af',
    samples: ['Sintered metal tile', 'Ceramic insulation', 'Unpowered memory lattice'],
    ecosystem:
      'Minute heat scavengers collect around machine seams. Most structures have had no power for millennia.',
    signal: 'An aligned city grid sends a single optical pulse to the probe and then goes dark.',
  },
};

export function planetEnvironment(id: string): PlanetEnvironment {
  const match = /^sector:(-?\d+):(-?\d+):(?:planet|outerPlanet)$/.exec(id);
  if (!match) return environments.ocean;
  const x = Number(match[1]);
  const y = Number(match[2]);
  if (x === 0 && y === 0) return environments.ocean;
  const profile = biomeProfileAt({ x: (x + 0.72) * sectorSize, y: (y + 0.74) * sectorSize });
  const type =
    profile.planetTypes[hashCoordinates(x, y, universeSeed + 480) % profile.planetTypes.length];
  return environments[type ?? 'ocean'];
}

export type StellarObject = {
  readonly id: string;
  readonly kind: 'star' | 'gravityLens';
  readonly name: string;
  readonly position: FloorTile;
  readonly radius: number;
  readonly color: string;
};

export function stellarStar(x: number, y: number): StellarObject | undefined {
  const home = x === -1 && y === 0;
  if (!home && spaceFraction(x, y, 492) > 0.56) return;
  const position = home
    ? { x: -14200, y: 10300 }
    : {
      x: (x + 0.2 + spaceFraction(x, y, 490) * 0.6) * stellarSpan,
      y: (y + 0.2 + spaceFraction(x, y, 491) * 0.6) * stellarSpan,
    };
  const profile = biomeProfileAt(position);
  if (!home && profile.starDensity === 0) return;
  return {
    id: ['star', x, y].join(':'),
    kind: 'star',
    name: 'Local star ' + x + ':' + y,
    position,
    radius: 800 + Math.floor(spaceFraction(x, y, 493) * 1800),
    color: profile.palette.light,
  };
}

function stellarLens(x: number, y: number): StellarObject | undefined {
  const chance = spaceFraction(x, y, 494);
  if (chance > 0.39) return;
  const position = {
    x: (x + 0.23 + spaceFraction(x, y, 495) * 0.54) * stellarSpan,
    y: (y + 0.23 + spaceFraction(x, y, 496) * 0.54) * stellarSpan,
  };
  const profile = biomeProfileAt(position);
  const frequent = profile.id === 'fracturedReality' || profile.id === 'crimsonAbyss';
  if (!frequent && chance > 0.04) return;
  return {
    id: ['gravity', x, y].join(':'),
    kind: 'gravityLens',
    name: 'Gravitational lens ' + x + ':' + y,
    position,
    radius: 460 + Math.floor(spaceFraction(x, y, 497) * 1660),
    color: profile.palette.light,
  };
}

export function stellarObjectsInBounds(bounds: Rectangle): readonly StellarObject[] {
  const objects: StellarObject[] = [];
  for (const { x, y } of visibleSpaceCells(bounds, stellarSpan, 3400)) {
    const star = stellarStar(x, y);
    if (star && visibleSpaceCircle(bounds, star.position, star.radius * 1.3)) objects.push(star);
    const lens = stellarLens(x, y);
    if (lens && visibleSpaceCircle(bounds, lens.position, lens.radius * 1.3)) objects.push(lens);
  }
  return objects;
}
