import {
  type MaterialId,
  materialNames,
} from '../content/materials.ts';
import type {
  OreId,
} from './inventory.ts';
import {
  megaStructuresInBounds,
} from './megaStructures.ts';
import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  biomeProfileAt,
  type PlanetBiomeId,
  planetEnvironment,
} from './spaceBiomes.ts';
import {
  hashCoordinates,
  isStarterSector,
  outerSpacePopulation,
  sectorCoordinateLimit,
  sectorSize,
  spaceFraction as fraction,
  universeSeed,
} from './spaceCoordinates.ts';

export { hashCoordinates, sectorSize, universeSeed } from './spaceCoordinates.ts';

const massiveWreckRadius = 440;
export const largestWreckRadius = 680;
const planetRegionSize = 8;
const largestPlanetRadius = 10400;
const largestOuterPlanetRadius = Math.ceil(largestPlanetRadius * 1.65);
const planetOrbitRadius = 90;
const planetFlightClearance = 1450;
const homeSector = { x: 0, y: 0 };
export const radarRanges = [1800, 3600, 7200] as const;
const maxLevel = 3;
const maxRecords = 100_000;

export type SpaceTargetId = string;
export type SpaceKind = 'asteroid' | 'wreck' | 'planet' | 'comet';
const spaceNames: Record<SpaceKind, string> = {
  asteroid: 'Iron asteroid',
  wreck: 'Derelict',
  planet: 'Planet',
  comet: 'Ice comet',
};
export type SpaceTarget = {
  readonly id: SpaceTargetId;
  readonly name: string;
  readonly kind: SpaceKind;
  readonly position: FloorTile;
  readonly radius: number;
  readonly stock: number;
  readonly deepStock: number;
  readonly ore?: OreId;
  readonly mineral?: MaterialId;
  readonly planetBiome?: PlanetBiomeId;
  readonly orbit?: { readonly radius: number; readonly period: number; readonly phase: number };
};

export const spaceTargets: readonly SpaceTarget[] = [
  {
    id: 'wreck',
    name: 'Svale wreck',
    kind: 'wreck',
    position: { x: 1100, y: -120 },
    radius: 48,
    stock: 1,
    deepStock: 0,
  },
  {
    id: 'asteroid',
    name: 'Iron asteroid',
    kind: 'asteroid',
    position: { x: 1900, y: 700 },
    radius: 56,
    stock: 8,
    deepStock: 0,
  },
];

// Deterministic early samples; the historical wreck and iron deposit keep their IDs and stock.
const industryStarterTargets: readonly SpaceTarget[] = [
  {
    id: 'industry:starter:iron-field',
    name: 'Iron field',
    kind: 'asteroid',
    position: { x: -1400, y: -700 },
    radius: 72,
    stock: 40,
    deepStock: 0,
    ore: 'ironOre',
  },
  {
    id: 'industry:starter:silicates',
    name: 'Silicate outcrop',
    kind: 'asteroid',
    position: { x: 1600, y: -800 },
    radius: 52,
    stock: 8,
    deepStock: 0,
    mineral: 'silicates',
  },
  {
    id: 'industry:starter:ice',
    name: 'Water ice outcrop',
    kind: 'asteroid',
    position: { x: 2450, y: -1400 },
    radius: 48,
    stock: 8,
    deepStock: 0,
    mineral: 'waterIce',
  },
  {
    id: 'industry:starter:copper',
    name: 'Copper outcrop',
    kind: 'asteroid',
    position: { x: 2450, y: 550 },
    radius: 52,
    stock: 10,
    deepStock: 0,
    ore: 'copperOre',
  },
];

// Fresh compact expeditions have a clear 3,000-world-unit approach around the ship.
// Stable IDs keep their stock and recipes; older saves retain their original positions.
const quietStarterPositions: Readonly<Record<string, FloorTile>> = {
  wreck: { x: 6200, y: -120 },
  asteroid: { x: 4200, y: 700 },
  'industry:starter:iron-field': { x: -5600, y: -2700 },
  'industry:starter:silicates': { x: 5000, y: -2800 },
  'industry:starter:ice': { x: 6900, y: -4300 },
  'industry:starter:copper': { x: 6500, y: 2600 },
};

const distantStarterPositions: Readonly<Record<string, FloorTile>> = {
  'industry:starter:iron-field': { x: -20000, y: -6500 },
  'industry:starter:copper': { x: 18000, y: 9000 },
  'industry:starter:silicates': { x: 5000, y: -700 },
};

export const richDepositClearance = 3 * sectorSize;

export function isRichAsteroid(target: SpaceTarget): boolean {
  return (
    target.kind === 'asteroid' &&
    (target.stock >= 20 ||
      target.ore === 'copperOre' ||
      target.ore === 'titaniumOre' ||
      target.mineral === 'coreMineral' ||
      target.mineral === 'prismDust')
  );
}

function validSector(value: number): boolean {
  return Number.isSafeInteger(value) && Math.abs(value) <= sectorCoordinateLimit;
}

function rareSector(x: number, y: number, size: number, salt: number): boolean {
  const regionX = Math.floor(x / size);
  const regionY = Math.floor(y / size);
  return (
    x - regionX * size === hashCoordinates(regionX, regionY, universeSeed + salt) % size &&
    y - regionY * size === hashCoordinates(regionX, regionY, universeSeed + salt + 1) % size
  );
}

function regionPlanet(regionX: number, regionY: number): FloorTile {
  return {
    x: regionX * planetRegionSize + 3 + (hashCoordinates(regionX, regionY, universeSeed + 82) % 2),
    y: regionY * planetRegionSize + 3 + (hashCoordinates(regionX, regionY, universeSeed + 83) % 2),
  };
}

function planetCenter(x: number, y: number): FloorTile {
  return x === 0 && y === 0
    ? { x: 4450, y: 4500 }
    : { x: x * sectorSize + 2974, y: y * sectorSize + 3024 };
}

function planetRadius(x: number, y: number): number {
  if (x === 0 && y === 0) return 2850;
  const size = fraction(x, y, 11);
  return size < 0.22
    ? 7200 + Math.floor((size / 0.22) * (largestPlanetRadius - 7200))
    : 2420 + Math.floor(size * 720);
}

function keepOuterPlanet(x: number, y: number): boolean {
  return Math.floor(x / planetRegionSize) % 2 === 0 && Math.floor(y / planetRegionSize) % 2 !== 0;
}

const outerPlanetSizes = new Map<string, number>();

function outerPlanetRadius(x: number, y: number): number {
  const original = planetRadius(x, y);
  const regionX = Math.floor(x / planetRegionSize);
  const regionY = Math.floor(y / planetRegionSize);
  // Orbital rings, hollow worlds and world engines use their companion's original scale.
  if ((regionX - 2) % 6 === 0 && (regionY - 3) % 6 === 0) return original;

  const key = `${x}:${y}`;
  const cached = outerPlanetSizes.get(key);
  if (cached !== undefined) return cached;
  const center = planetCenter(x, y);
  const dockClearance = 900 + planetOrbitRadius;
  let radius = Math.floor(original * (original >= 7200 ? 1.65 : 1.45));
  const range = radius + dockClearance;
  // Structure berths use the original layout. Leave room for the ship and tether routes.
  for (const structure of megaStructuresInBounds({
    x: center.x - range,
    y: center.y - range,
    width: 2 * range,
    height: 2 * range,
  })) {
    for (const dock of structure.docks) {
      for (const point of [dock.position, dock.approach]) {
        radius = Math.min(
          radius,
          Math.floor(Math.hypot(center.x - point.x, center.y - point.y) - dockClearance),
        );
      }
    }
  }
  const result = Math.max(original, radius);
  if (outerPlanetSizes.size >= 128) {
    const oldest = outerPlanetSizes.keys().next().value;
    if (oldest !== undefined) outerPlanetSizes.delete(oldest);
  }
  outerPlanetSizes.set(key, result);
  return result;
}

function* nearbyPlanetSectors(bounds: Rectangle, compact = false): Iterable<FloorTile> {
  const margin = (compact ? largestOuterPlanetRadius : largestPlanetRadius) + planetOrbitRadius;
  const regionSpan = sectorSize * planetRegionSize;
  const minX = Math.floor((bounds.x - margin) / regionSpan);
  const maxX = Math.floor((bounds.x + bounds.width + margin) / regionSpan);
  const minY = Math.floor((bounds.y - margin) / regionSpan);
  const maxY = Math.floor((bounds.y + bounds.height + margin) / regionSpan);
  yield homeSector;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      yield regionPlanet(x, y);
    }
  }
}

function* intersectingPlanets(
  position: FloorTile,
  extent: number,
  compact = false,
): Generator<SpaceTargetId> {
  const { x, y } = position;
  const bounds = { x: x - extent, y: y - extent, width: extent * 2, height: extent * 2 };
  for (const sector of nearbyPlanetSectors(bounds, compact)) {
    if (compact && !keepOuterPlanet(sector.x, sector.y)) continue;
    const center = planetCenter(sector.x, sector.y);
    const distance = Math.hypot(x - center.x, y - center.y);
    if (
      distance >=
      (compact ? largestOuterPlanetRadius : largestPlanetRadius) + planetOrbitRadius + extent
    )
      continue;
    const original = planetRadius(sector.x, sector.y);
    const radius = compact ? outerPlanetRadius(sector.x, sector.y) : original;
    if (distance < radius + planetOrbitRadius + extent) {
      const kind = radius > original ? 'outerPlanet' : 'planet';
      yield `sector:${sector.x}:${sector.y}:${kind}`;
    }
  }
}

function sectorTargets(
  x: number,
  y: number,
  legacy = false,
  advancedOres = false,
  sparse = advancedOres && !legacy,
): readonly SpaceTarget[] {
  if (!validSector(x) || !validSector(y)) return [];
  const targets: SpaceTarget[] = [];
  const home = isStarterSector(x, y);
  const homePlanet = x === 0 && y === 0;
  const region = regionPlanet(Math.floor(x / planetRegionSize), Math.floor(y / planetRegionSize));
  const planet =
    homePlanet || (legacy ? !home && fraction(x, y, 8) > 0.42 : region.x === x && region.y === y);
  const origin = { x: x * sectorSize, y: y * sectorSize };
  const offset = (salt: number) => Math.round((fraction(x, y, salt) - 0.5) * (home ? 360 : 1100));
  const name = `${x}:${y}`;
  const make = (
    kind: SpaceKind,
    localX: number,
    localY: number,
    radius: number,
    stock: number,
    deepStock = 0,
  ): SpaceTarget => ({
    id: `sector:${x}:${y}:${kind}`,
    name: spaceNames[kind] + ' ' + name,
    kind,
    position: { x: origin.x + localX, y: origin.y + localY },
    radius,
    stock,
    deepStock,
  });
  function addSmallBody(target: SpaceTarget): void {
    const extent = target.radius + (target.orbit?.radius ?? 0) + planetFlightClearance;
    if (legacy || intersectingPlanets(target.position, extent).next().done) targets.push(target);
  }
  const distantRock =
    !home && (!sparse || (x % 2 === 0 && y % 2 === 0 && fraction(x, y, 26) > 0.12));
  const mineralSite = sparse && distantRock && fraction(x, y, 27) < 0.52;
  if (!home) {
    if (distantRock && !mineralSite)
      addSmallBody(
        make(
          'asteroid',
          950 + offset(1),
          1000 + offset(2),
          42 + Math.floor(fraction(x, y, 3) * 35),
          6 + Math.floor(fraction(x, y, 4) * 11),
        ),
      );
    if (legacy ? fraction(x, y, 5) > 0.35 : !planet && rareSector(x, y, 5, 58)) {
      const massive = !legacy && fraction(x, y, 19) < 0.27;
      const radius = legacy
        ? 48
        : massive
          ? massiveWreckRadius +
            Math.floor(fraction(x, y, 20) * (largestWreckRadius - massiveWreckRadius + 1))
          : 86 + Math.floor(fraction(x, y, 13) * 34);
      const wreck = make('wreck', 3000 + offset(6), 1000 + offset(7), radius, 2);
      addSmallBody(massive ? { ...wreck, name: 'Massive derelict ' + name } : wreck);
    }
  }
  if (homePlanet) {
    targets.push(make('wreck', legacy ? 3120 : 3270, legacy ? 780 : 310, legacy ? 48 : 104, 2));
  }
  const nearbyCopper = sparse && x === 1 && y === 0;
  const nearbyTitanium = x === 0 && y === -1;
  const hasOre = sparse
    ? mineralSite || nearbyCopper || nearbyTitanium
    : !home || homePlanet || nearbyTitanium;
  if (advancedOres && hasOre) {
    const copper = nearbyCopper || (home ? y === 0 : fraction(x, y, 13) < 0.65);
    const starterCopper = homePlanet && !legacy;
    addSmallBody({
      ...make(
        'asteroid',
        (nearbyCopper ? 2560 : starterCopper ? 2480 : 3350) + offset(14),
        (nearbyCopper ? 460 : starterCopper ? 330 : 2150) + offset(15),
        54,
        22 + Math.floor(fraction(x, y, 16) * 16),
      ),
      id: `sector:${x}:${y}:mineral`,
      name: `${copper ? 'Copper' : 'Titanium'} asteroid ${name}`,
      ore: copper ? 'copperOre' : 'titaniumOre',
    });
  }
  // The first planet is close enough to discover with a radar upgrade, but not in the tutorial routes.
  if (planet) {
    const center = planetCenter(x, y);
    const body = make(
      'planet',
      legacy ? 2900 + offset(9) : center.x - origin.x,
      legacy ? 2900 + offset(10) : center.y - origin.y,
      legacy ? 165 + Math.floor(fraction(x, y, 11) * 55) : planetRadius(x, y),
      20,
      40,
    );
    targets.push({
      ...body,
      name: body.radius >= 7200 ? 'Giant planet ' + name : body.name,
      planetBiome: planetEnvironment(body.id).id,
      orbit: { radius: planetOrbitRadius, period: 1800, phase: fraction(x, y, 12) * Math.PI * 2 },
    });
  }
  // The first comet is a radar-upgrade discovery, away from the starter mining course.
  if (!legacy && (homePlanet || (!home && !planet && rareSector(x, y, 4, 130)))) {
    const radius = 58 + Math.floor(fraction(x, y, 16) * 20);
    const orbit = { radius: 112, period: 840, phase: fraction(x, y, 17) * Math.PI * 2 };
    const comet = {
      ...make('comet', (homePlanet ? 50 : 900) + offset(14), 2940 + offset(15), radius, 1),
      orbit,
    };
    if (homePlanet) targets.push(comet);
    else addSmallBody(comet);
  }
  // Supplements use fresh IDs so already charted stock, cargo and depletions stay intact.
  if (sparse && (Math.abs(x) > 2 || Math.abs(y) > 2)) {
    const { resources } = biomeProfileAt({
      x: origin.x + sectorSize / 2,
      y: origin.y + sectorSize / 2,
    });
    if (
      !distantRock &&
      x % 2 === 0 &&
      y % 2 === 0 &&
      fraction(x, y, 502) <
        Math.max(resources.ironOre, resources.copperOre, resources.titaniumOre) * 0.9
    ) {
      const total = resources.ironOre + resources.copperOre + resources.titaniumOre;
      const selector = fraction(x, y, 503) * total;
      const ore =
        selector < resources.ironOre
          ? 'ironOre'
          : selector < resources.ironOre + resources.copperOre
            ? 'copperOre'
            : 'titaniumOre';
      const oreName = ore === 'copperOre' ? 'Copper' : ore === 'titaniumOre' ? 'Titanium' : 'Iron';
      addSmallBody({
        ...make('asteroid', 950 + offset(1), 1000 + offset(2), 52, 10 + Math.floor(total * 7)),
        id: ['sector', x, y, 'biomeRock'].join(':'),
        name: oreName + ' pocket ' + name,
        ore,
      });
    }
    if (
      !planet &&
      !targets.some(({ kind }) => kind === 'wreck') &&
      fraction(x, y, 504) < resources.wreck ** 5 * 0.23
    ) {
      const frozen = resources.ice >= 0.8;
      addSmallBody({
        ...make('wreck', 2970 + offset(6), 990 + offset(7), 91, 2),
        id: ['sector', x, y, 'biomeWreck'].join(':'),
        name: (frozen ? 'Frozen derelict ' : 'Drifting hulk ') + name,
      });
    }
    if (
      !planet &&
      !targets.some(({ kind }) => kind === 'comet') &&
      fraction(x, y, 505) < resources.ice ** 5 * 0.28
    ) {
      addSmallBody({
        ...make('comet', 900 + offset(14), 2940 + offset(15), 76, 1),
        id: ['sector', x, y, 'biomeComet'].join(':'),
        name: 'Glacial comet ' + name,
        orbit: { radius: 96, period: 910, phase: fraction(x, y, 506) * Math.PI * 2 },
      });
    }
  }
  return targets;
}

/** The original compact layout is also the address book for saved contacts and habitats. */
export function chartedCompactSector(x: number, y: number): readonly SpaceTarget[] {
  return sectorTargets(x, y, false, true);
}

const outerBodyPopulation = {
  asteroid: { salt: 651, chance: 0.72 },
  wreck: { salt: 652, chance: 0.65 },
  comet: { salt: 653, chance: 0.55 },
};

export function generateSector(x: number, y: number, advancedOres = false): readonly SpaceTarget[] {
  if (!advancedOres) return sectorTargets(x, y);
  // Svale and the first iron asteroid are placed separately from procedural bodies.
  if (isStarterSector(x, y)) return [];
  const bodies = chartedCompactSector(x, y);

  // Keep one in four stellar cells. Even columns and odd rows include the existing
  // companion planets of orbital rings, world engines and hollow planet structures.
  return bodies
    .flatMap((body) => {
      if (body.kind === 'planet') {
        if (!keepOuterPlanet(x, y)) return [];
        const radius = outerPlanetRadius(x, y);
        return [
          radius > body.radius ? { ...body, id: `sector:${x}:${y}:outerPlanet`, radius } : body,
        ];
      }
      // Copper and titanium keep their original deposits and IDs in charted saves.
      if (
        body.kind === 'asteroid' &&
        body.ore &&
        body.ore !== 'ironOre' &&
        fraction(x, y, 655) >= 0.5
      )
        return [];
      const { salt, chance } = outerBodyPopulation[body.kind];
      const extent = body.radius + (body.orbit?.radius ?? 0) + planetFlightClearance;
      return outerSpacePopulation(x, y, salt, chance) &&
        intersectingPlanets(body.position, extent, true).next().done
        ? [body]
        : [];
    })
    .map((body) => {
      if (body.kind !== 'asteroid' || body.ore || fraction(x, y, 702) > 0.6) return body;
      const distance = Math.max(Math.abs(x), Math.abs(y));
      const mineral: MaterialId =
        distance > 80 && fraction(x, y, 703) < 0.08
          ? 'prismDust'
          : distance > 24 && fraction(x, y, 704) < 0.15
            ? 'coreMineral'
            : fraction(x, y, 705) < 0.35
              ? 'waterIce'
              : 'silicates';
      return {
        ...body,
        id: `sector:${x}:${y}:industryDeposit`,
        name: materialNames[mineral] + ' deposit',
        mineral,
      };
    })
    .filter(
      (body) =>
        !isRichAsteroid(body) ||
        Math.hypot(body.position.x, body.position.y) - body.radius >= richDepositClearance,
    );
}

function sectorAddress(id: SpaceTargetId): readonly [number, number] | null {
  if (typeof id !== 'string') return null;
  const match =
    /^sector:(-?\d+):(-?\d+):(asteroid|mineral|wreck|planet|outerPlanet|comet|biomeRock|biomeWreck|biomeComet|industryDeposit)$/.exec(
      id,
    );
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** Conservative clearance for planned exterior docks and exploration routes. */
export function clearGeneratedSpace(position: FloorTile, extent: number): boolean {
  if (!intersectingPlanets(position, extent).next().done) return false;
  const nearby = (target: SpaceTarget) =>
    Math.hypot(position.x - target.position.x, position.y - target.position.y) <
    extent + target.radius + (target.orbit?.radius ?? 0);
  if (spaceTargets.some(nearby)) return false;
  const margin = extent + largestWreckRadius + 360;
  const minX = Math.floor((position.x - margin) / sectorSize);
  const maxX = Math.floor((position.x + margin) / sectorSize);
  const minY = Math.floor((position.y - margin) / sectorSize);
  const maxY = Math.floor((position.y + margin) / sectorSize);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (
        chartedCompactSector(x, y).some(nearby) ||
        sectorTargets(x, y, false, true, false).some(nearby) ||
        sectorTargets(x, y, true, true).some(nearby)
      )
        return false;
    }
  }
  return true;
}

/** A world position and maximum radius for a generated stellar-region planet. */
export function stellarPlanet(x: number, y: number): { position: FloorTile; radius: number } {
  const sector = regionPlanet(x, y);
  return {
    position: planetCenter(sector.x, sector.y),
    radius: planetRadius(sector.x, sector.y) + planetOrbitRadius,
  };
}

/** The world seed fixes the result, including across return visits and reloads. */
export function cometContainsSeeds(id: SpaceTargetId): boolean {
  const address = sectorAddress(id);
  if (!address) return false;
  if (id.endsWith(':biomeComet')) return fraction(address[0], address[1], 508) < 0.42;
  return id.endsWith(':comet') && fraction(address[0], address[1], 118) < 0.25;
}

function historicalTarget(
  id: SpaceTargetId,
  includeAsteroids: boolean,
  advancedOres: boolean,
): SpaceTarget | undefined {
  if (
    typeof id !== 'string' ||
    !(
      id.endsWith(':wreck') ||
      id.endsWith(':planet') ||
      (advancedOres && id.endsWith(':mineral')) ||
      (includeAsteroids && id.endsWith(':asteroid'))
    )
  )
    return undefined;
  const address = sectorAddress(id);
  return address
    ? sectorTargets(...address, true, advancedOres).find((target) => target.id === id)
    : undefined;
}

type ExtractionClaim = {
  readonly owner: string;
  readonly targetId: SpaceTargetId;
  readonly cargo: boolean;
};

function validExtractionOwner(owner: string): boolean {
  return typeof owner === 'string' && owner.length > 0 && owner.length <= 128;
}

export type UniverseSave = {
  readonly version: 1;
  readonly seed: number;
  readonly elapsed: number;
  readonly radarLevel: number;
  readonly collectorLevel: number;
  readonly extracted: readonly (readonly [SpaceTargetId, number])[];
  readonly discovered: readonly SpaceTargetId[];
  readonly retainedTargets?: readonly SpaceTargetId[];
  readonly retainedDenseTargets?: readonly SpaceTargetId[];
  readonly outerPlanetLayout?: true;
  readonly quietStart?: true;
  readonly distantRichDeposits?: true;
  readonly extractionClaims?: readonly ExtractionClaim[];
  readonly deepLayers?: readonly SpaceTargetId[];
};

export class Universe {
  private elapsed = 0;
  private radar = 1;
  private collector = 1;
  private readonly extracted = new Map<SpaceTargetId, number>();
  private readonly deepLayers = new Set<SpaceTargetId>();
  private readonly claims = new Map<string, ExtractionClaim>();
  private readonly delivering = new Set<string>();
  private readonly discoveries = new Set<SpaceTargetId>(['wreck', 'asteroid']);
  private readonly sectors = new Map<string, readonly SpaceTarget[]>();
  private retained = new Map<SpaceTargetId, SpaceTarget>();
  private retainedLegacy: readonly SpaceTargetId[] = [];
  private retainedDense: readonly SpaceTargetId[] = [];
  private readonly retainedSectors = new Map<string, SpaceTarget[]>();
  private blockedPlanets = new Set<SpaceTargetId>();
  private nextScan = 0;
  private lastScan: FloorTile | null = null;

  private readonly advancedOres: boolean;
  private initialQuietStart = false;
  private quietStart = false;
  private distantRichDeposits = false;

  constructor(advancedOres = false) {
    this.advancedOres = advancedOres;
  }

  beginQuietStart(): void {
    if (!this.advancedOres) throw new Error('Quiet start requires the compact universe');
    this.initialQuietStart = true;
    this.restore();
  }

  get time(): number {
    return this.elapsed;
  }
  get radarLevel(): number {
    return this.radar;
  }
  get collectorLevel(): number {
    return this.collector;
  }
  extraRadarRange: () => number = () => 0;
  get radarRange(): number {
    return Math.max(radarRanges[this.radar - 1] ?? radarRanges[0], this.extraRadarRange());
  }

  private sector(x: number, y: number): readonly SpaceTarget[] {
    const key = `${x}:${y}`;
    const cached = this.sectors.get(key);
    if (cached) return cached;
    const result = generateSector(x, y, this.advancedOres);
    if (this.sectors.size >= 256) {
      const oldest = this.sectors.keys().next().value;
      if (oldest !== undefined) this.sectors.delete(oldest);
    }
    this.sectors.set(key, result);
    return result;
  }

  private generatedTarget(
    id: SpaceTargetId,
    quietStart = this.quietStart,
    distantRichDeposits = this.distantRichDeposits,
  ): SpaceTarget | undefined {
    const fixed = [...spaceTargets, ...(this.advancedOres ? industryStarterTargets : [])].find(
      (target) => target.id === id,
    );
    if (fixed) {
      const position = quietStart
        ? ((distantRichDeposits ? distantStarterPositions[id] : undefined) ??
          quietStarterPositions[id])
        : undefined;
      return position ? { ...fixed, position } : fixed;
    }
    const address = sectorAddress(id);
    return address ? this.sector(...address).find((target) => target.id === id) : undefined;
  }

  private base(id: SpaceTargetId): SpaceTarget | undefined {
    return (
      this.retained.get(id) ?? (this.blockedPlanets.has(id) ? undefined : this.generatedTarget(id))
    );
  }

  target(id: SpaceTargetId, at = this.elapsed): SpaceTarget | undefined {
    const target = this.base(id);
    if (!target || !target.orbit) return target;
    const angle = target.orbit.phase + (at / target.orbit.period) * Math.PI * 2;
    return {
      ...target,
      position: {
        x: target.position.x + Math.cos(angle) * target.orbit.radius,
        y: target.position.y + Math.sin(angle) * target.orbit.radius,
      },
    };
  }

  remaining(id: SpaceTargetId, deep = false): number {
    const target = this.base(id);
    if (!target) return 0;
    const capacity =
      target.stock +
      (this.collector >= 2 || (deep && target.kind === 'planet') ? target.deepStock : 0);
    return Math.max(0, capacity - (this.extracted.get(id) ?? 0));
  }

  private depleted(id: SpaceTargetId): boolean {
    const target = this.base(id);
    return (
      !!target &&
      (target.kind === 'asteroid' || (this.advancedOres && target.kind === 'comet')) &&
      this.remaining(id) === 0
    );
  }

  hasExtractionReservation(id: SpaceTargetId): boolean {
    for (const claim of this.claims.values()) {
      if (claim.targetId === id && !claim.cargo) return true;
    }
    return false;
  }

  available(id: SpaceTargetId): number {
    return this.remaining(id) - Number(this.hasExtractionReservation(id));
  }

  extractionClaim(owner: string): Readonly<ExtractionClaim> | undefined {
    const claim = this.claims.get(owner);
    return claim && { ...claim };
  }

  reserveExtraction(
    owner: string,
    targetId: SpaceTargetId,
    kind: 'asteroid' | 'wreck' = 'asteroid',
  ): boolean {
    if (
      !validExtractionOwner(owner) ||
      this.claims.has(owner) ||
      !this.isKnown(targetId) ||
      this.base(targetId)?.kind !== kind ||
      this.hasExtractionReservation(targetId) ||
      this.remaining(targetId) < 1
    )
      return false;
    this.claims.set(owner, { owner, targetId, cargo: false });
    return true;
  }

  releaseExtraction(owner: string): boolean {
    const claim = this.claims.get(owner);
    return !!claim && !claim.cargo && this.claims.delete(owner);
  }

  takeExtraction(owner: string): boolean {
    const claim = this.claims.get(owner);
    if (!claim || claim.cargo || this.remaining(claim.targetId) < 1) return false;
    this.recordExtraction(claim.targetId);
    this.claims.set(owner, { ...claim, cargo: true });
    return true;
  }

  deliverExtraction(owner: string, receive: (ore: MaterialId) => boolean): boolean {
    const claim = this.claims.get(owner);
    if (!claim?.cargo || this.delivering.has(owner)) return false;
    const target = this.base(claim.targetId);
    const ore = target?.kind === 'wreck' ? 'scrap' : (target?.mineral ?? target?.ore ?? 'ironOre');
    this.delivering.add(owner);
    try {
      if (!receive(ore)) return false;
      this.claims.delete(owner);
      return true;
    } finally {
      this.delivering.delete(owner);
    }
  }

  private recordExtraction(id: SpaceTargetId): void {
    this.extracted.set(id, (this.extracted.get(id) ?? 0) + 1);
    this.discoveries.add(id);
  }

  consume(id: SpaceTargetId, deep = false): boolean {
    if (deep && this.base(id)?.kind !== 'planet') return false;
    if (this.remaining(id, deep) - Number(this.hasExtractionReservation(id)) < 1) return false;
    if (deep) this.deepLayers.add(id);
    this.recordExtraction(id);
    return true;
  }

  /** Used only to migrate the original two-object checkpoint. */
  migrateStarter(wreckSalvaged: boolean, asteroidOre: number): void {
    const asteroid = this.base('asteroid');
    if (
      !asteroid ||
      !Number.isInteger(asteroidOre) ||
      asteroidOre < 0 ||
      asteroidOre > asteroid.stock
    )
      throw new Error('Invalid starter ore');
    this.extracted.delete('wreck');
    this.extracted.delete('asteroid');
    if (wreckSalvaged) this.extracted.set('wreck', 1);
    if (asteroidOre < asteroid.stock) this.extracted.set('asteroid', asteroid.stock - asteroidOre);
  }

  /** Only materialise sectors intersecting the requested rectangle. */
  inBounds(bounds: Rectangle, at = this.elapsed): readonly SpaceTarget[] {
    const margin = 340;
    const result: SpaceTarget[] = [];
    const included = new Set<SpaceTargetId>();
    const append = (id: SpaceTargetId) => {
      if (included.has(id)) return;
      const target = this.target(id, at);
      if (!target || this.depleted(target.id)) return;
      if (
        target.position.x + target.radius < bounds.x ||
        target.position.x - target.radius > bounds.x + bounds.width ||
        target.position.y + target.radius < bounds.y ||
        target.position.y - target.radius > bounds.y + bounds.height
      )
        return;
      included.add(id);
      result.push(target);
    };
    for (const target of spaceTargets) append(target.id);
    if (this.advancedOres) for (const target of industryStarterTargets) append(target.id);
    const minX = Math.floor((bounds.x - margin) / sectorSize);
    const maxX = Math.floor((bounds.x + bounds.width + margin) / sectorSize);
    const minY = Math.floor((bounds.y - margin) / sectorSize);
    const maxY = Math.floor((bounds.y + bounds.height + margin) / sectorSize);
    if ((maxX - minX + 1) * (maxY - minY + 1) > 4096)
      throw new Error('Requested sector range too large');
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const generated = this.sector(x, y);
        for (const target of generated) {
          if (target.kind !== 'planet') append(target.id);
        }
        for (const target of this.retainedSectors.get(`${x}:${y}`) ?? []) {
          if (!generated.some(({ id }) => id === target.id)) append(target.id);
        }
      }
    // Planets span multiple sectors. Look them up by region so local flight queries stay small.
    for (const { x, y } of nearbyPlanetSectors(bounds, this.advancedOres)) {
      const original = `sector:${x}:${y}:planet`;
      if (!this.advancedOres || this.retained.has(original)) append(original);
      if (this.advancedOres && keepOuterPlanet(x, y)) {
        const outerPlanet = this.sector(x, y).find(({ kind }) => kind === 'planet');
        if (outerPlanet) append(outerPlanet.id);
      }
    }
    return result;
  }

  around(position: FloorTile, radius: number, at = this.elapsed): readonly SpaceTarget[] {
    return this.inBounds(
      { x: position.x - radius, y: position.y - radius, width: radius * 2, height: radius * 2 },
      at,
    );
  }

  isKnown(id: SpaceTargetId): boolean {
    return this.discoveries.has(id);
  }

  observe(id: SpaceTargetId): void {
    if (this.base(id)) this.discoveries.add(id);
  }

  scan(position: FloorTile): void {
    this.lastScan = { ...position };
    this.nextScan = this.elapsed + 1;
    for (const target of this.around(position, this.radarRange)) {
      if (
        Math.hypot(position.x - target.position.x, position.y - target.position.y) <=
        this.radarRange + target.radius
      )
        this.discoveries.add(target.id);
    }
  }

  advance(dt: number, position: FloorTile): void {
    this.elapsed += dt;
    if (this.elapsed + 1e-9 >= this.nextScan || !this.lastScan) this.scan(position);
  }

  upgradeRadar(position: FloorTile): boolean {
    if (this.radar >= maxLevel) return false;
    this.radar++;
    this.scan(position);
    return true;
  }

  upgradeCollector(): boolean {
    if (this.collector >= maxLevel) return false;
    this.collector++;
    return true;
  }

  get knownIds(): readonly SpaceTargetId[] {
    return [...this.discoveries].sort();
  }

  known(position: FloorTile): readonly SpaceTarget[] {
    return this.knownIds
      .flatMap((id) => {
        const target = this.target(id);
        return target && !this.depleted(id) ? [target] : [];
      })
      .sort(
        (a, b) =>
          Math.hypot(a.position.x - position.x, a.position.y - position.y) -
          Math.hypot(b.position.x - position.x, b.position.y - position.y),
      );
  }

  snapshot(): UniverseSave {
    return {
      version: 1,
      seed: universeSeed,
      elapsed: this.elapsed,
      radarLevel: this.radar,
      collectorLevel: this.collector,
      extracted: [...this.extracted.entries()].sort(([a], [b]) => a.localeCompare(b)),
      discovered: this.knownIds,
      ...(this.deepLayers.size ? { deepLayers: [...this.deepLayers].sort() } : {}),
      retainedTargets: [...this.retainedLegacy],
      ...(this.advancedOres ? { outerPlanetLayout: true as const } : {}),
      ...(this.quietStart ? { quietStart: true as const } : {}),
      ...(this.distantRichDeposits ? { distantRichDeposits: true as const } : {}),
      ...(this.retainedDense.length ? { retainedDenseTargets: [...this.retainedDense] } : {}),
      ...(this.claims.size
        ? {
          extractionClaims: [...this.claims.values()]
            .sort((first, second) => first.owner.localeCompare(second.owner))
            .map((claim) => ({ ...claim })),
        }
        : {}),
    };
  }

  restore(
    saved?: UniverseSave,
    referenced: readonly SpaceTargetId[] = [],
    shipPosition?: FloorTile,
  ): void {
    const quietStart = saved ? saved.quietStart === true : this.initialQuietStart;
    const distantRichDeposits = saved ? saved.distantRichDeposits === true : quietStart;
    const retained = new Map<SpaceTargetId, SpaceTarget>();
    const retainedLegacy: SpaceTargetId[] = [];
    const retainedDense: SpaceTargetId[] = [];
    const blockedPlanets = new Set<SpaceTargetId>();
    const claims = new Map<string, ExtractionClaim>();
    const nearbyChart: SpaceTargetId[] = [];
    if (saved) {
      if (
        saved.version !== 1 ||
        saved.seed !== universeSeed ||
        (saved.quietStart !== undefined && (saved.quietStart !== true || !this.advancedOres)) ||
        (saved.distantRichDeposits !== undefined &&
          (saved.distantRichDeposits !== true || !quietStart)) ||
        !Number.isFinite(saved.elapsed) ||
        saved.elapsed < 0 ||
        !Number.isInteger(saved.radarLevel) ||
        saved.radarLevel < 1 ||
        saved.radarLevel > maxLevel ||
        !Number.isInteger(saved.collectorLevel) ||
        saved.collectorLevel < 1 ||
        saved.collectorLevel > maxLevel ||
        !Array.isArray(saved.extracted) ||
        saved.extracted.length > maxRecords ||
        !Array.isArray(saved.discovered) ||
        saved.discovered.length > maxRecords ||
        (saved.deepLayers !== undefined &&
          (!Array.isArray(saved.deepLayers) || saved.deepLayers.length > maxRecords)) ||
        (saved.retainedTargets !== undefined &&
          (!Array.isArray(saved.retainedTargets) || saved.retainedTargets.length > maxRecords)) ||
        (saved.outerPlanetLayout !== undefined &&
          (saved.outerPlanetLayout !== true || !this.advancedOres)) ||
        (saved.retainedDenseTargets !== undefined &&
          (!this.advancedOres ||
            !Array.isArray(saved.retainedDenseTargets) ||
            saved.retainedDenseTargets.length > maxRecords))
      )
        throw new Error('Invalid universe save');
      const recorded = new Set([
        ...saved.discovered,
        ...saved.extracted.map(([id]) => id),
        ...(saved.deepLayers ?? []),
      ]);
      if (this.advancedOres && !saved.outerPlanetLayout && shipPosition) {
        // Keep the previous terrain under a parked ship and its possible active tether.
        for (const planet of intersectingPlanets(shipPosition, 1800, true)) {
          if (planet.endsWith(':outerPlanet')) {
            const old = planet.replace(':outerPlanet', ':planet');
            if (!recorded.has(old)) nearbyChart.push(old);
            recorded.add(old);
          }
        }
      }
      const previousTargets = new Map<SpaceTargetId, SpaceTarget | undefined>();
      const previouslyGenerated = (id: SpaceTargetId): SpaceTarget | undefined => {
        const current = this.generatedTarget(id, quietStart, distantRichDeposits);
        if (current || !this.advancedOres) return current;
        if (!previousTargets.has(id)) {
          const address = sectorAddress(id);
          const previous = address
            ? chartedCompactSector(...address).find((body) => body.id === id)
            : undefined;
          previousTargets.set(id, previous);
        }
        return previousTargets.get(id);
      };
      // Old saves keep surveyed bodies at their original coordinates and collision radii.
      for (const id of saved.retainedTargets ?? recorded) {
        const target = historicalTarget(
          id,
          saved.retainedTargets !== undefined || !previouslyGenerated(id),
          this.advancedOres,
        );
        if (target && recorded.has(id) && !retained.has(id)) {
          retained.set(id, target);
          retainedLegacy.push(id);
        } else if (saved.retainedTargets !== undefined)
          throw new Error('Invalid retained world target');
      }
      if (this.advancedOres) {
        for (const id of saved.retainedDenseTargets ?? recorded) {
          const address = sectorAddress(id);
          const old =
            address && !previouslyGenerated(id) && !retained.has(id)
              ? sectorTargets(...address, false, true, false).find((target) => target.id === id)
              : undefined;
          if (old && recorded.has(id)) {
            retained.set(id, old);
            retainedDense.push(id);
          } else if (saved.retainedDenseTargets !== undefined)
            throw new Error('Invalid charted world target');
        }
        // Wider gaps apply to uncharted space. Dropped bodies still exist for saves that
        // charted them or have an active course, shot, damage record or wildlife survey.
        for (const id of new Set([...recorded, ...referenced])) {
          if (retained.has(id) || this.generatedTarget(id, quietStart, distantRichDeposits))
            continue;
          const body = previouslyGenerated(id);
          if (body) retained.set(id, body);
        }
      }
      for (const target of retained.values()) {
        const extent = target.radius + (target.orbit?.radius ?? 0) + planetFlightClearance;
        const overlaps = this.advancedOres
          ? [
            ...intersectingPlanets(target.position, extent),
            ...intersectingPlanets(target.position, extent, true),
          ]
          : intersectingPlanets(target.position, extent);
        for (const planet of overlaps) {
          if (!recorded.has(planet)) blockedPlanets.add(planet);
        }
      }
      const resolve = (id: SpaceTargetId) =>
        retained.get(id) ?? this.generatedTarget(id, quietStart, distantRichDeposits);
      const depletion = new Map<SpaceTargetId, number>();
      for (const [id, count] of saved.extracted) {
        const target = resolve(id);
        if (
          !target ||
          depletion.has(id) ||
          !Number.isInteger(count) ||
          count < 1 ||
          count >
            target.stock +
              (saved.collectorLevel >= 2 || saved.deepLayers?.includes(id) ? target.deepStock : 0)
        )
          throw new Error('Invalid world depletion');
        depletion.set(id, count);
      }
      if (
        new Set(saved.deepLayers ?? []).size !== (saved.deepLayers ?? []).length ||
        (saved.deepLayers ?? []).some(
          (id) => resolve(id)?.kind !== 'planet' || !saved.discovered.includes(id),
        ) ||
        new Set(saved.discovered).size !== saved.discovered.length ||
        saved.discovered.some((id) => !resolve(id))
      )
        throw new Error('Invalid discoveries');
      const savedClaims = saved.extractionClaims === undefined ? [] : saved.extractionClaims;
      if (!Array.isArray(savedClaims) || savedClaims.length > maxRecords)
        throw new Error('Invalid extraction claims');
      const reserved = new Set<SpaceTargetId>();
      const carried = new Map<SpaceTargetId, number>();
      const discovered = new Set(saved.discovered);
      for (const claim of savedClaims) {
        const target = claim && resolve(claim.targetId);
        if (
          !claim ||
          !validExtractionOwner(claim.owner) ||
          typeof claim.cargo !== 'boolean' ||
          claims.has(claim.owner) ||
          !discovered.has(claim.targetId) ||
          (target?.kind !== 'asteroid' && target?.kind !== 'wreck')
        )
          throw new Error('Invalid extraction claim');
        const removed = depletion.get(target.id) ?? 0;
        if (claim.cargo) {
          const count = (carried.get(target.id) ?? 0) + 1;
          if (count > removed) throw new Error('Invalid carried ore');
          carried.set(target.id, count);
        } else {
          const capacity = target.stock + (saved.collectorLevel >= 2 ? target.deepStock : 0);
          if (reserved.has(target.id) || removed >= capacity)
            throw new Error('Invalid reserved ore');
          reserved.add(target.id);
        }
        claims.set(claim.owner, {
          owner: claim.owner,
          targetId: claim.targetId,
          cargo: claim.cargo,
        });
      }
    }
    this.elapsed = saved?.elapsed ?? 0;
    this.radar = saved?.radarLevel ?? 1;
    this.collector = saved?.collectorLevel ?? 1;
    this.extracted.clear();
    this.deepLayers.clear();
    for (const id of saved?.deepLayers ?? []) this.deepLayers.add(id);
    for (const [id, count] of saved?.extracted ?? []) this.extracted.set(id, count);
    this.claims.clear();
    for (const [owner, claim] of claims) this.claims.set(owner, claim);
    this.discoveries.clear();
    for (const id of saved?.discovered ?? (quietStart ? ['asteroid'] : ['wreck', 'asteroid']))
      this.discoveries.add(id);
    for (const id of nearbyChart) this.discoveries.add(id);
    this.retained = retained;
    this.retainedLegacy = retainedLegacy.sort();
    this.retainedDense = retainedDense.sort();
    this.blockedPlanets = blockedPlanets;
    this.retainedSectors.clear();
    for (const target of retained.values()) {
      const address = sectorAddress(target.id);
      if (!address) continue;
      const key = address.join(':');
      const sector = this.retainedSectors.get(key) ?? [];
      sector.push(target);
      this.retainedSectors.set(key, sector);
    }
    this.nextScan = 0;
    this.quietStart = quietStart;
    this.distantRichDeposits = distantRichDeposits;
    this.lastScan = null;
  }
}
