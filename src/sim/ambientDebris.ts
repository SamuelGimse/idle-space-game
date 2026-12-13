import type {
  FloorTile,
} from './ship.ts';
import {
  isStarterSector,
  outerSpacePopulation,
  sectorCoordinateLimit,
  sectorSize,
  spaceFraction,
  visibleSpaceCells,
} from './spaceCoordinates.ts';
import type {
  Universe,
} from './universe.ts';

const cellSize = 1024;
const twoPi = Math.PI * 2;
const refreshSeconds = 1;
const maxRecords = 4096;
export const debrisRecoverySeconds = 1800;

export type AmbientMaterial = 'scrap' | 'ironOre';
type DebrisSource = {
  readonly id: string;
  readonly cell: FloorTile;
  readonly slot: number;
  readonly planetId: string | null;
  readonly material: AmbientMaterial;
};

export type AmbientFragment = {
  readonly id: string;
  readonly material: AmbientMaterial;
  readonly position: FloorTile;
  readonly angle: number;
  readonly planetId: string | null;
};

type Deflection = {
  readonly id: string;
  readonly offset: FloorTile;
  readonly relative: FloorTile | null;
};

export type AmbientDebrisSave = {
  readonly version: 1;
  readonly held: readonly string[];
  readonly cooldowns: readonly (readonly [string, number])[];
  readonly deflections: readonly Deflection[];
  readonly delivered: number;
};

export function starterRingPlanetReferences(
  saved: AmbientDebrisSave | undefined,
  inbound: readonly string[],
): readonly string[] {
  const inStarterRing = (id: unknown) =>
    typeof id === 'string' && id.startsWith('ambient:orbit:0:0:');
  const hasRingDebris =
    (Array.isArray(inbound) && inbound.some(inStarterRing)) ||
    (Array.isArray(saved?.held) && saved.held.some(inStarterRing)) ||
    (Array.isArray(saved?.cooldowns) &&
      saved.cooldowns.some((entry) => inStarterRing(entry?.[0]))) ||
    (Array.isArray(saved?.deflections) &&
      saved.deflections.some((pull) => inStarterRing(pull?.id)));
  return hasRingDebris ? ['sector:0:0:planet'] : [];
}

type Capture = {
  readonly routes?: Readonly<Record<string, { intake: FloorTile; speed: number }>>;
  ids: readonly string[];
  intake: FloorTile;
  speed: number;
};

function fraction(source: DebrisSource, salt: number): number {
  return spaceFraction(source.cell.x, source.cell.y, salt + source.slot * 17);
}

function validPoint(point: FloorTile | null | undefined, limit: number): point is FloorTile {
  return (
    !!point &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Math.hypot(point.x, point.y) <= limit
  );
}

function planetSlots(x: number, y: number): number {
  return 2 + Math.floor(spaceFraction(x, y, 781) * 4);
}

function sourceFor(id: string, universe: Universe): DebrisSource | null {
  if (typeof id !== 'string') return null;
  const open = /^ambient:drift:(-?\d+):(-?\d+)$/.exec(id);
  const orbit = /^ambient:orbit:(-?\d+):(-?\d+):(\d+)$/.exec(id);
  const match = open ?? orbit;
  if (!match) return null;
  const x = Number(match[1]);
  const y = Number(match[2]);
  const limit = sectorCoordinateLimit * (orbit ? 1 : sectorSize / cellSize);
  if (![x, y].every((value) => Number.isSafeInteger(value) && Math.abs(value) <= limit))
    return null;
  const cell = { x, y };
  if (orbit) {
    const slot = Number(orbit[3]);
    if (
      id !== `ambient:orbit:${x}:${y}:${slot}` ||
      !Number.isSafeInteger(slot) ||
      slot < 0 ||
      slot >= planetSlots(x, y)
    )
      return null;
    const sector = `sector:${x}:${y}`;
    const planet = universe.target(sector + ':planet') ?? universe.target(sector + ':outerPlanet');
    return planet?.kind === 'planet'
      ? { id, cell, slot, planetId: planet.id, material: 'scrap' }
      : null;
  }
  // Keep the scripted tutorial's scrap recovery and mining economy intact.
  if (
    id !== `ambient:drift:${x}:${y}` ||
    (Math.abs(x) <= 4 && Math.abs(y) <= 4) ||
    spaceFraction(x, y, 782) > 0.65
  )
    return null;
  return {
    id,
    cell,
    slot: 0,
    planetId: null,
    material: spaceFraction(x, y, 783) < 0.15 ? 'ironOre' : 'scrap',
  };
}

function naturalPosition(source: DebrisSource, universe: Universe, at: number): FloorTile | null {
  const phase = fraction(source, 784) * twoPi;
  if (source.planetId) {
    const planet = universe.target(source.planetId, at);
    if (!planet) return null;
    // A separate ring, independent of current ship geometry or heading.
    const radius = planet.radius + 320 + source.slot * 34;
    const speed = 24 + fraction(source, 785) * 24;
    // Ship flight uses increasing angles; debris uses decreasing angles.
    const angle = phase - (at * speed) / radius;
    return {
      x: planet.position.x + Math.cos(angle) * radius,
      y: planet.position.y + Math.sin(angle) * radius,
    };
  }
  const center = {
    x: (source.cell.x + 0.5) * cellSize,
    y: (source.cell.y + 0.5) * cellSize,
  };
  return {
    x: center.x + Math.sin(phase + at * (0.012 + fraction(source, 786) * 0.012)) * 340,
    y: center.y + Math.cos(phase + at * (0.009 + fraction(source, 787) * 0.015)) * 340,
  };
}

/** Sparse deterministic local debris. Only changed positions and custody need saving. */
export class AmbientDebris {
  private readonly universe: Universe;
  private sources = new Map<string, DebrisSource>();
  private held = new Set<string>();
  private cooldowns = new Map<string, number>();
  private deflections = new Map<string, Deflection>();
  private deliveredCount = 0;
  private nextRefresh = 0;
  private lastCenter: FloorTile | null = null;
  private lastRadius = 0;

  constructor(universe: Universe) {
    this.universe = universe;
  }

  private source(id: string): DebrisSource | null {
    return this.sources.get(id) ?? sourceFor(id, this.universe);
  }

  material(id: string): AmbientMaterial | undefined {
    return this.source(id)?.material;
  }

  get heldIds(): readonly string[] {
    return [...this.held].sort();
  }

  get delivered(): number {
    return this.deliveredCount;
  }

  available(id: string): boolean {
    return !this.held.has(id) && !this.cooldowns.has(id) && !!this.source(id);
  }

  refresh(center: FloorTile, radius: number): void {
    const now = this.universe.time;
    if (
      this.lastCenter &&
      now < this.nextRefresh &&
      radius === this.lastRadius &&
      Math.hypot(center.x - this.lastCenter.x, center.y - this.lastCenter.y) < 128
    )
      return;
    this.lastCenter = { ...center };
    this.lastRadius = radius;
    this.nextRefresh = now + refreshSeconds;
    for (const [id, ready] of this.cooldowns) {
      if (ready <= now) this.cooldowns.delete(id);
    }
    const sources = new Map<string, DebrisSource>();
    const add = (id: string) => {
      const source = this.source(id);
      if (source) sources.set(id, source);
    };
    const extent = Math.max(1400, radius + 400);
    const bounds = {
      x: center.x - extent,
      y: center.y - extent,
      width: extent * 2,
      height: extent * 2,
    };
    const nearby = this.universe.inBounds({
      x: bounds.x - 550,
      y: bounds.y - 550,
      width: bounds.width + 1100,
      height: bounds.height + 1100,
    });
    for (const { x, y } of visibleSpaceCells(bounds, cellSize)) {
      const sectorX = Math.floor((x * cellSize) / sectorSize);
      const sectorY = Math.floor((y * cellSize) / sectorSize);
      if (isStarterSector(sectorX, sectorY)) continue;
      if (Math.abs(x) > 8 || Math.abs(y) > 8) {
        if (!outerSpacePopulation(sectorX, sectorY, 790, 0.72) || spaceFraction(x, y, 791) > 0.32)
          continue;
      }
      const middle = { x: (x + 0.5) * cellSize, y: (y + 0.5) * cellSize };
      if (
        nearby.some(
          (target) =>
            Math.hypot(target.position.x - middle.x, target.position.y - middle.y) <
            target.radius + 530,
        )
      )
        continue;
      add(`ambient:drift:${x}:${y}`);
    }
    for (const planet of nearby) {
      if (planet.kind !== 'planet') continue;
      const match = /^sector:(-?\d+):(-?\d+):(?:planet|outerPlanet)$/.exec(planet.id);
      if (!match) continue;
      const x = Number(match[1]);
      const y = Number(match[2]);
      for (let slot = 0; slot < planetSlots(x, y); slot++) add(`ambient:orbit:${x}:${y}:${slot}`);
    }
    for (const id of this.deflections.keys()) add(id);
    this.sources = sources;
  }

  fragments(at = this.universe.time): readonly AmbientFragment[] {
    const fragments: AmbientFragment[] = [];
    for (const source of this.sources.values()) {
      if (!this.available(source.id)) continue;
      const natural = naturalPosition(source, this.universe, at);
      if (!natural) continue;
      const offset = this.deflections.get(source.id)?.offset;
      fragments.push({
        id: source.id,
        material: source.material,
        planetId: source.planetId,
        position: offset ? { x: natural.x + offset.x, y: natural.y + offset.y } : natural,
        angle: fraction(source, 788) * twoPi + at * (fraction(source, 789) - 0.5) * 0.8,
      });
    }
    return fragments;
  }

  tick(dt: number, capture?: Capture): string[] {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    const captured: string[] = [];
    const selected = new Set(capture?.ids ?? []);
    const now = this.universe.time;
    for (const [id, pull] of this.deflections) {
      if (selected.has(id)) continue;
      const decay = Math.exp(-dt / 8);
      const offset = { x: pull.offset.x * decay, y: pull.offset.y * decay };
      if (Math.hypot(offset.x, offset.y) < 0.1) this.deflections.delete(id);
      else this.deflections.set(id, { id, offset, relative: null });
    }
    if (!capture) return captured;
    for (const id of selected) {
      if (!this.available(id)) continue;
      const source = this.source(id);
      const natural = source && naturalPosition(source, this.universe, now);
      if (!natural) continue;
      const receiver = capture.routes?.[id] ?? capture;
      const before = this.deflections.get(id);
      // Once attracted, follow the moving receiver in its local reference frame.
      // This lets the slow magnet collect while the ship is orbiting or cruising.
      const relative = before?.relative ?? {
        x: natural.x + (before?.offset.x ?? 0) - receiver.intake.x,
        y: natural.y + (before?.offset.y ?? 0) - receiver.intake.y,
      };
      const distance = Math.hypot(relative.x, relative.y);
      if (distance <= receiver.speed * dt) {
        if (this.held.size + this.cooldowns.size >= maxRecords) continue;
        this.held.add(id);
        this.deflections.delete(id);
        captured.push(id);
        continue;
      }
      if (!before && this.deflections.size >= maxRecords) continue;
      const ratio = Math.max(0, 1 - (receiver.speed * dt) / distance);
      const next = { x: relative.x * ratio, y: relative.y * ratio };
      this.deflections.set(id, {
        id,
        relative: next,
        offset: {
          x: receiver.intake.x + next.x - natural.x,
          y: receiver.intake.y + next.y - natural.y,
        },
      });
    }
    return captured;
  }

  deliver(id: string): boolean {
    if (!this.held.delete(id)) return false;
    this.deliveredCount++;
    this.cooldowns.set(id, this.universe.time + debrisRecoverySeconds);
    return true;
  }

  snapshot(): AmbientDebrisSave | undefined {
    if (!this.held.size && !this.cooldowns.size && !this.deflections.size && !this.deliveredCount)
      return undefined;
    return {
      version: 1,
      held: this.heldIds,
      cooldowns: [...this.cooldowns.entries()].sort(([a], [b]) => a.localeCompare(b)),
      deflections: [...this.deflections.values()]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((pull) => structuredClone(pull)),
      delivered: this.deliveredCount,
    };
  }

  restore(saved?: AmbientDebrisSave): void {
    const held = new Set<string>();
    const cooldowns = new Map<string, number>();
    const deflections = new Map<string, Deflection>();
    if (saved !== undefined) {
      if (
        saved?.version !== 1 ||
        !Array.isArray(saved.held) ||
        !Array.isArray(saved.cooldowns) ||
        !Array.isArray(saved.deflections) ||
        saved.held.length + saved.cooldowns.length > maxRecords ||
        saved.deflections.length > maxRecords ||
        !Number.isSafeInteger(saved.delivered) ||
        saved.delivered < saved.cooldowns.length
      )
        throw new Error('Invalid ambient debris save');
      for (const id of saved.held) {
        if (held.has(id) || !sourceFor(id, this.universe)) throw new Error('Invalid held debris');
        held.add(id);
      }
      for (const [id, ready] of saved.cooldowns) {
        if (
          held.has(id) ||
          cooldowns.has(id) ||
          !sourceFor(id, this.universe) ||
          !Number.isFinite(ready) ||
          ready < 0 ||
          ready > this.universe.time + debrisRecoverySeconds + 1e-6
        )
          throw new Error('Invalid debris recovery time');
        cooldowns.set(id, ready);
      }
      for (const pull of saved.deflections) {
        if (
          !pull ||
          !sourceFor(pull.id, this.universe) ||
          held.has(pull.id) ||
          cooldowns.has(pull.id) ||
          deflections.has(pull.id) ||
          !validPoint(pull.offset, 20_000) ||
          (pull.relative !== null && !validPoint(pull.relative, 5000))
        )
          throw new Error('Invalid debris movement');
        deflections.set(pull.id, structuredClone(pull));
      }
    }
    this.held = held;
    this.cooldowns = cooldowns;
    this.deflections = deflections;
    this.deliveredCount = saved?.delivered ?? 0;
    this.sources.clear();
    this.lastCenter = null;
    this.nextRefresh = 0;
  }
}
