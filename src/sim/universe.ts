import type {
  OreId,
} from './inventory.ts';
import type {
  FloorTile,
  Rectangle,
} from './ship.ts';

export const sectorSize = 4096;
export const universeSeed = 20261211;
const coordinateLimit = 1_000_000;
const radarRanges = [1800, 3600, 7200] as const;
const maxLevel = 3;
const maxRecords = 100_000;

export type SpaceTargetId = string;
export type SpaceKind = 'asteroid' | 'wreck' | 'planet';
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

/** Each sector is independent of traversal order. Keep the original tutorial region clear. */
export function generateSector(x: number, y: number, advancedOres = false): readonly SpaceTarget[] {
  if (!validSector(x) || !validSector(y)) return [];
  const targets: SpaceTarget[] = [];
  const home = Math.abs(x) <= 1 && Math.abs(y) <= 1;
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
    name: `${kind === 'asteroid' ? 'Iron asteroid' : kind === 'wreck' ? 'Derelict' : 'Planet'} ${name}`,
    kind,
    position: { x: origin.x + localX, y: origin.y + localY },
    radius,
    stock,
    deepStock,
  });
  if (!home) {
    targets.push(
      make(
        'asteroid',
        950 + offset(1),
        1000 + offset(2),
        42 + Math.floor(fraction(x, y, 3) * 35),
        6 + Math.floor(fraction(x, y, 4) * 11),
      ),
    );
    if (fraction(x, y, 5) > 0.35)
      targets.push(make('wreck', 3000 + offset(6), 1000 + offset(7), 48, 2));
  }
  if (x === 0 && y === 0) {
    targets.push(make('wreck', 3120, 780, 48, 2));
  }
  if (advancedOres && (!home || (x === 0 && (y === 0 || y === -1)))) {
    const copper = home ? y === 0 : fraction(x, y, 13) < 0.65;
    targets.push({
      ...make(
        'asteroid',
        3350 + offset(14),
        2150 + offset(15),
        54,
        22 + Math.floor(fraction(x, y, 16) * 16),
      ),
      id: `sector:${x}:${y}:mineral`,
      name: `${copper ? 'Copper' : 'Titanium'} asteroid ${name}`,
      ore: copper ? 'copperOre' : 'titaniumOre',
    });
  }
  // The first planet is close enough to discover with a radar upgrade, but not in the tutorial routes.
  if ((x === 0 && y === 0) || (!home && fraction(x, y, 8) > 0.42)) {
    const planet = make(
      'planet',
      2900 + offset(9),
      2900 + offset(10),
      165 + Math.floor(fraction(x, y, 11) * 55),
      20,
      40,
    );
    targets.push({
      ...planet,
      orbit: { radius: 90, period: 1800, phase: fraction(x, y, 12) * Math.PI * 2 },
    });
  }
  return targets;
}

export type UniverseSave = {
  readonly version: 1;
  readonly seed: number;
  readonly elapsed: number;
  readonly radarLevel: number;
  readonly collectorLevel: number;
  readonly extracted: readonly (readonly [SpaceTargetId, number])[];
  readonly discovered: readonly SpaceTargetId[];
};

export class Universe {
  private elapsed = 0;
  private radar = 1;
  private collector = 1;
  private readonly extracted = new Map<SpaceTargetId, number>();
  private readonly discoveries = new Set<SpaceTargetId>(['wreck', 'asteroid']);
  private readonly sectors = new Map<string, readonly SpaceTarget[]>();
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

  private base(id: SpaceTargetId): SpaceTarget | undefined {
    const fixed = spaceTargets.find((target) => target.id === id);
    if (fixed) return fixed;
    if (typeof id !== 'string') return undefined;
    const match = /^sector:(-?\d+):(-?\d+):(asteroid|mineral|wreck|planet)$/.exec(id);
    if (!match) return undefined;
    return this.sector(Number(match[1]), Number(match[2])).find((target) => target.id === id);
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
    const margin = 350;
    const result: SpaceTarget[] = [];
    const append = (base: SpaceTarget) => {
      const target = this.target(base.id, at);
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
    for (const target of spaceTargets) append(target);
    const minX = Math.floor((bounds.x - margin) / sectorSize);
    const maxX = Math.floor((bounds.x + bounds.width + margin) / sectorSize);
    const minY = Math.floor((bounds.y - margin) / sectorSize);
    const maxY = Math.floor((bounds.y + bounds.height + margin) / sectorSize);
    if ((maxX - minX + 1) * (maxY - minY + 1) > 4096)
      throw new Error('Requested sector range too large');
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        for (const target of this.sector(x, y)) append(target);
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
    };
  }

  restore(saved?: UniverseSave): void {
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
        saved.discovered.length > maxRecords
      )
        throw new Error('Invalid universe save');
      const unique = new Set<string>();
      for (const [id, count] of saved.extracted) {
        const target = this.base(id);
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
        saved.discovered.some((id) => !this.base(id))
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
    this.nextScan = 0;
    this.lastScan = null;
  }
}
