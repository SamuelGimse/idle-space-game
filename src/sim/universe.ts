import type {
  OreId,
} from './inventory.ts';
import type {
  FloorTile,
  Rectangle,
} from './ship.ts';

export const sectorSize = 4096;
export const universeSeed = 20261211;
const massiveWreckRadius = 440;
export const largestWreckRadius = 680;
const planetRegionSize = 8;
const largestPlanetRadius = 10400;
const planetOrbitRadius = 90;
const planetFlightClearance = 1450;
const homeSector = { x: 0, y: 0 };
const coordinateLimit = 1_000_000;
const radarRanges = [1800, 3600, 7200] as const;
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

export function hashCoordinates(x: number, y: number, salt: number): number {
  const mixed =
    Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
  const value = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

function fraction(x: number, y: number, salt: number): number {
  return hashCoordinates(x, y, salt + universeSeed) / 4294967296;
}

function validSector(value: number): boolean {
  return Number.isSafeInteger(value) && Math.abs(value) <= coordinateLimit;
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

function* nearbyPlanetSectors(bounds: Rectangle): Iterable<FloorTile> {
  const margin = largestPlanetRadius + planetOrbitRadius;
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

function* intersectingPlanets(position: FloorTile, extent: number): Generator<SpaceTargetId> {
  const { x, y } = position;
  const bounds = { x: x - extent, y: y - extent, width: extent * 2, height: extent * 2 };
  for (const sector of nearbyPlanetSectors(bounds)) {
    const center = planetCenter(sector.x, sector.y);
    if (
      Math.hypot(x - center.x, y - center.y) <
      planetRadius(sector.x, sector.y) + planetOrbitRadius + extent
    )
      yield `sector:${sector.x}:${sector.y}:planet`;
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
  const home = Math.abs(x) <= 1 && Math.abs(y) <= 1;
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
  return targets;
}

/** Asteroids are scattered by sector, with clear space around rarer planets. */
export function generateSector(x: number, y: number, advancedOres = false): readonly SpaceTarget[] {
  return sectorTargets(x, y, false, advancedOres);
}

function sectorAddress(id: SpaceTargetId): readonly [number, number] | null {
  if (typeof id !== 'string') return null;
  const match = /^sector:(-?\d+):(-?\d+):(asteroid|mineral|wreck|planet|comet)$/.exec(id);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** The world seed fixes the result, including across return visits and reloads. */
export function cometContainsSeeds(id: SpaceTargetId): boolean {
  const address = sectorAddress(id);
  return !!address && id.endsWith(':comet') && fraction(address[0], address[1], 118) < 0.25;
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
};

export class Universe {
  private elapsed = 0;
  private radar = 1;
  private collector = 1;
  private readonly extracted = new Map<SpaceTargetId, number>();
  private readonly discoveries = new Set<SpaceTargetId>(['wreck', 'asteroid']);
  private readonly sectors = new Map<string, readonly SpaceTarget[]>();
  private retained = new Map<SpaceTargetId, SpaceTarget>();
  private retainedDense = new Set<SpaceTargetId>();
  private readonly retainedSectors = new Map<string, SpaceTarget[]>();
  private blockedPlanets = new Set<SpaceTargetId>();
  private nextScan = 0;
  private lastScan: FloorTile | null = null;

  private readonly advancedOres: boolean;

  constructor(advancedOres = false) {
    this.advancedOres = advancedOres;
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
  get radarRange(): number {
    return radarRanges[this.radar - 1] ?? radarRanges[0];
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

  private generatedTarget(id: SpaceTargetId): SpaceTarget | undefined {
    const fixed = spaceTargets.find((target) => target.id === id);
    if (fixed) return fixed;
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

  remaining(id: SpaceTargetId): number {
    const target = this.base(id);
    if (!target) return 0;
    const capacity = target.stock + (this.collector >= 2 ? target.deepStock : 0);
    return Math.max(0, capacity - (this.extracted.get(id) ?? 0));
  }

  private depleted(id: SpaceTargetId): boolean {
    const target = this.base(id);
    return !!target && target.kind === 'asteroid' && this.remaining(id) === 0;
  }

  consume(id: SpaceTargetId): boolean {
    if (this.remaining(id) < 1) return false;
    this.extracted.set(id, (this.extracted.get(id) ?? 0) + 1);
    this.discoveries.add(id);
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
    const append = (id: SpaceTargetId) => {
      const target = this.target(id, at);
      if (!target || this.depleted(target.id)) return;
      if (
        target.position.x + target.radius < bounds.x ||
        target.position.x - target.radius > bounds.x + bounds.width ||
        target.position.y + target.radius < bounds.y ||
        target.position.y - target.radius > bounds.y + bounds.height
      )
        return;
      result.push(target);
    };
    for (const target of spaceTargets) append(target.id);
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
    for (const { x, y } of nearbyPlanetSectors(bounds)) append(`sector:${x}:${y}:planet`);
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
      retainedTargets: [...this.retained.keys()].filter((id) => !this.retainedDense.has(id)).sort(),
      ...(this.retainedDense.size ? { retainedDenseTargets: [...this.retainedDense].sort() } : {}),
    };
  }

  restore(saved?: UniverseSave): void {
    const retained = new Map<SpaceTargetId, SpaceTarget>();
    const retainedDense = new Set<SpaceTargetId>();
    const blockedPlanets = new Set<SpaceTargetId>();
    if (saved) {
      if (
        saved.version !== 1 ||
        saved.seed !== universeSeed ||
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
        (saved.retainedTargets !== undefined &&
          (!Array.isArray(saved.retainedTargets) || saved.retainedTargets.length > maxRecords)) ||
        (saved.retainedDenseTargets !== undefined &&
          (!this.advancedOres ||
            !Array.isArray(saved.retainedDenseTargets) ||
            saved.retainedDenseTargets.length > maxRecords))
      )
        throw new Error('Invalid universe save');
      const recorded = new Set([...saved.discovered, ...saved.extracted.map(([id]) => id)]);
      // Old saves keep surveyed bodies at their original coordinates and collision radii.
      for (const id of saved.retainedTargets ?? recorded) {
        const target = historicalTarget(
          id,
          saved.retainedTargets !== undefined || !this.generatedTarget(id),
          this.advancedOres,
        );
        if (target && recorded.has(id) && !retained.has(id)) retained.set(id, target);
        else if (saved.retainedTargets !== undefined)
          throw new Error('Invalid retained world target');
      }
      if (this.advancedOres) {
        for (const id of saved.retainedDenseTargets ?? recorded) {
          const address = sectorAddress(id);
          const old =
            address && !this.generatedTarget(id) && !retained.has(id)
              ? sectorTargets(...address, false, true, false).find((target) => target.id === id)
              : undefined;
          if (old && recorded.has(id)) {
            retained.set(id, old);
            retainedDense.add(id);
          } else if (saved.retainedDenseTargets !== undefined)
            throw new Error('Invalid charted world target');
        }
      }
      for (const target of retained.values()) {
        for (const planet of intersectingPlanets(
          target.position,
          target.radius + (target.orbit?.radius ?? 0) + planetFlightClearance,
        )) {
          if (!recorded.has(planet)) blockedPlanets.add(planet);
        }
      }
      const resolve = (id: SpaceTargetId) => retained.get(id) ?? this.generatedTarget(id);
      const unique = new Set<string>();
      for (const [id, count] of saved.extracted) {
        const target = resolve(id);
        if (
          !target ||
          unique.has(id) ||
          !Number.isInteger(count) ||
          count < 1 ||
          count > target.stock + (saved.collectorLevel >= 2 ? target.deepStock : 0)
        )
          throw new Error('Invalid world depletion');
        unique.add(id);
      }
      if (
        new Set(saved.discovered).size !== saved.discovered.length ||
        saved.discovered.some((id) => !resolve(id))
      )
        throw new Error('Invalid discoveries');
    }
    this.elapsed = saved?.elapsed ?? 0;
    this.radar = saved?.radarLevel ?? 1;
    this.collector = saved?.collectorLevel ?? 1;
    this.extracted.clear();
    for (const [id, count] of saved?.extracted ?? []) this.extracted.set(id, count);
    this.discoveries.clear();
    for (const id of saved?.discovered ?? ['wreck', 'asteroid']) this.discoveries.add(id);
    this.retained = retained;
    this.retainedDense = retainedDense;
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
    this.lastScan = null;
  }
}
