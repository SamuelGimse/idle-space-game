import {
  svaleLogContent,
  svaleLogEntries,
  type SvaleLogEntry,
} from '../content/svaleLog.ts';
import type {
  FloorTile,
  Rectangle,
  Ship,
} from './ship.ts';
import {
  collisionParts,
  distanceToHull,
} from './shipGeometry.ts';
import {
  type SpaceTarget,
  type SpaceTargetId,
  spaceTargets,
  Universe,
} from './universe.ts';

export { type SpaceTarget, type SpaceTargetId, spaceTargets } from './universe.ts';
export const dockingGap = 24;
export const interactionGap = 36;
const collisionEpsilon = 1e-5;
const miningDuration = 8;
const probeDuration = 120;
const initialOre = 8;
export const wreckOre = 1;

export function spaceTarget(id: SpaceTargetId, targets: readonly SpaceTarget[] = spaceTargets) {
  return targets.find((target) => target.id === id);
}

/** Surface-to-surface distance in source pixels, using the same fixed anchor as the renderer. */
export function targetGap(
  position: FloorTile,
  id: SpaceTargetId,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
): number {
  const target = spaceTarget(id, targets);
  if (!target) return Infinity;
  return (
    distanceToHull(
      { x: target.position.x - position.x, y: target.position.y - position.y },
      parts,
    ) - target.radius
  );
}

export function inInteractionRange(
  position: FloorTile,
  id: SpaceTargetId,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
  range = interactionGap,
): boolean {
  const gap = targetGap(position, id, parts, targets);
  return gap >= -collisionEpsilon && gap <= range + collisionEpsilon;
}

export function canOccupy(
  position: FloorTile,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
): boolean {
  return targets.every(
    (target) => targetGap(position, target.id, parts, targets) >= -collisionEpsilon,
  );
}

// A moving circle against a rectangle is equivalent to a moving point against
// two expanded edge strips and four rounded corners. This prevents tunneling.
function boxContact(start: FloorTile, delta: FloorTile, bounds: Rectangle): number {
  let entry = 0;
  let exit = 1;
  for (const axis of ['x', 'y'] as const) {
    const minimum = bounds[axis];
    const maximum = minimum + (axis === 'x' ? bounds.width : bounds.height);
    const speed = delta[axis];
    if (speed === 0) {
      if (start[axis] < minimum || start[axis] > maximum) return Infinity;
      continue;
    }
    const first = (minimum - start[axis]) / speed;
    const second = (maximum - start[axis]) / speed;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (exit < entry) return Infinity;
  }
  return exit <= 0 ? Infinity : entry;
}

function circleContact(
  start: FloorTile,
  delta: FloorTile,
  center: FloorTile,
  radius: number,
): number {
  const x = start.x - center.x;
  const y = start.y - center.y;
  const lengthSquared = delta.x ** 2 + delta.y ** 2;
  if (lengthSquared === 0) return Infinity;
  const dot = x * delta.x + y * delta.y;
  const outside = x ** 2 + y ** 2 - radius ** 2;
  if (outside <= 0) return outside < -collisionEpsilon || dot < 0 ? 0 : Infinity;
  if (dot >= 0) return Infinity;
  const discriminant = dot ** 2 - lengthSquared * outside;
  if (discriminant < 0) return Infinity;
  const fraction = (-dot - Math.sqrt(discriminant)) / lengthSquared;
  return fraction >= 0 && fraction <= 1 ? fraction : Infinity;
}

function roundedContact(
  start: FloorTile,
  delta: FloorTile,
  part: Rectangle,
  radius: number,
): number {
  const right = part.x + part.width;
  const bottom = part.y + part.height;
  const endX = start.x + delta.x;
  const endY = start.y + delta.y;
  if (
    Math.max(start.x, endX) < part.x - radius ||
    Math.min(start.x, endX) > right + radius ||
    Math.max(start.y, endY) < part.y - radius ||
    Math.min(start.y, endY) > bottom + radius
  )
    return Infinity;
  return Math.min(
    boxContact(start, delta, {
      x: part.x - radius,
      y: part.y,
      width: part.width + 2 * radius,
      height: part.height,
    }),
    boxContact(start, delta, {
      x: part.x,
      y: part.y - radius,
      width: part.width,
      height: part.height + 2 * radius,
    }),
    circleContact(start, delta, part, radius),
    circleContact(start, delta, { x: right, y: part.y }, radius),
    circleContact(start, delta, { x: part.x, y: bottom }, radius),
    circleContact(start, delta, { x: right, y: bottom }, radius),
  );
}

export function firstContact(
  start: FloorTile,
  end: FloorTile,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[],
  margin = 0,
): number {
  const delta = { x: start.x - end.x, y: start.y - end.y };
  let fraction = Infinity;
  for (const target of targets) {
    const local = { x: target.position.x - start.x, y: target.position.y - start.y };
    for (const part of parts)
      fraction = Math.min(fraction, roundedContact(local, delta, part, target.radius + margin));
  }
  return fraction;
}

/** Clip continuous flight against the live, non-convex hull rather than its outer bounds. */
export function safeFlight(
  start: FloorTile,
  end: FloorTile,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
): FloorTile {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  if (distance === 0) return { ...start };
  const contact = firstContact(start, end, parts, targets);
  if (contact > 1) return { ...end };
  const fraction = Math.max(0, contact - collisionEpsilon / distance);
  return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction };
}

export function hullRadius(parts: readonly Rectangle[]): number {
  return Math.max(
    0,
    ...parts.map((part) =>
      Math.hypot(
        Math.max(Math.abs(part.x), Math.abs(part.x + part.width)),
        Math.max(Math.abs(part.y), Math.abs(part.y + part.height)),
      )),
  );
}

/** Legacy saves could overlap after building beyond the old fixed-radius collider. */
export function nearestSafePosition(
  position: FloorTile,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
): FloorTile {
  if (canOccupy(position, parts, targets)) return { ...position };
  const maximum =
    2 * (hullRadius(parts) + Math.max(0, ...targets.map((target) => target.radius))) + 4;
  for (let distance = 1; distance <= maximum; distance += 1) {
    for (let index = 0; index < 32; index++) {
      const angle = (index * Math.PI) / 16;
      const point = {
        x: position.x + Math.cos(angle) * distance,
        y: position.y + Math.sin(angle) * distance,
      };
      if (canOccupy(point, parts, targets)) return point;
    }
  }
  throw new Error('No collision-free position for saved ship');
}

export type ExplorationSave = {
  readonly expedition: boolean;
  readonly coffinFound: boolean;
  readonly starterCoffin?: true;
  readonly wreckSalvaged?: boolean;
  readonly asteroidOre: number;
  readonly mining: boolean;
  readonly miningSeconds: number;
  readonly miningTarget?: SpaceTargetId | null;
  readonly orbitalProbe?: true;
  readonly svaleRead?: readonly SvaleLogEntry[];
};

export class Exploration {
  private expeditionStarted = false;
  private recovered = true;
  private starterCoffin = false;
  private activeTarget: SpaceTargetId | null = null;
  private orbitalProbe = false;
  private miningSeconds = 0;
  private svaleRead = new Set<SvaleLogEntry>();
  private readonly ship: Ship;
  private readonly universe: Universe;

  constructor(ship: Ship, universe = new Universe()) {
    this.ship = ship;
    this.universe = universe;
  }

  get coffinFound(): boolean {
    return this.recovered;
  }
  get wreckSalvaged(): boolean {
    return this.universe.remaining('wreck') === 0;
  }
  get asteroidOre(): number {
    return this.universe.remaining('asteroid');
  }
  get mining(): boolean {
    return this.activeTarget !== null;
  }
  get miningTarget(): SpaceTargetId | null {
    return this.activeTarget;
  }
  get progress(): number {
    return this.miningSeconds / (this.orbitalProbe ? probeDuration : miningDuration);
  }
  get probe() {
    return this.orbitalProbe
      ? {
        elapsed: this.miningSeconds,
        duration: probeDuration,
        remaining: Math.ceil(probeDuration - this.miningSeconds),
      }
      : null;
  }
  get expedition(): boolean {
    return this.expeditionStarted;
  }

  begin(withCoffin = false): void {
    this.expeditionStarted = true;
    this.recovered = withCoffin;
    this.starterCoffin = withCoffin;
    this.svaleRead.clear();
    this.stopMining();
    this.universe.restore();
  }

  private inRange(position: FloorTile, id: SpaceTargetId): boolean {
    const target = this.universe.target(id);
    return !!target && inInteractionRange(position, id, collisionParts(this.ship), [target]);
  }

  svaleLog(position: FloorTile, stopped: boolean) {
    if (!this.expeditionStarted || !this.universe.isKnown('wreck')) return null;
    const nearby = stopped && this.inRange(position, 'wreck');
    const archive = this.coffinFound && this.wreckSalvaged;
    return svaleLogEntries.map((id) => {
      const read = this.svaleRead.has(id);
      const available = read || id === 'signal' || (id === 'inspection' ? nearby : archive);
      return { id, read, available, ...svaleLogContent[id] };
    });
  }

  readSvaleLog(id: SvaleLogEntry, position: FloorTile, stopped: boolean): boolean {
    if (!this.svaleLog(position, stopped)?.some((entry) => entry.id === id && entry.available))
      return false;
    this.svaleRead.add(id);
    return true;
  }

  canSalvage(
    position: FloorTile,
    id = 'wreck',
    hull = collisionParts(this.ship),
    range = interactionGap,
  ): boolean {
    const target = this.universe.target(id);
    return (
      target?.kind === 'wreck' &&
      this.universe.remaining(id) > 0 &&
      inInteractionRange(position, id, hull, [target], range) &&
      (id === 'wreck' || this.coffinFound)
    );
  }

  recover(position: FloorTile): boolean {
    return !this.coffinFound && this.salvage(position, () => {}) === 'coffin';
  }

  salvage(
    position: FloorTile,
    deposit: () => void,
    id = 'wreck',
    hull = collisionParts(this.ship),
    range = interactionGap,
  ): 'coffin' | 'ore' | null {
    if (!this.canSalvage(position, id, hull, range) || !this.universe.consume(id)) return null;
    if (!this.coffinFound) {
      this.recovered = true;
      return 'coffin';
    }
    deposit();
    return 'ore';
  }

  canMine(position: FloorTile, id: SpaceTargetId, orbiting = false): boolean {
    const target = this.universe.target(id);
    return (
      this.coffinFound &&
      !this.mining &&
      !!target &&
      (target.kind === 'asteroid' || target.kind === 'planet') &&
      this.universe.remaining(id) > 0 &&
      (orbiting ? target.kind === 'planet' : this.inRange(position, id))
    );
  }

  startMining(position: FloorTile, id = 'asteroid', orbiting = false): boolean {
    if (!this.canMine(position, id, orbiting)) return false;
    this.activeTarget = id;
    this.orbitalProbe = orbiting;
    return true;
  }

  stopMining(): void {
    this.activeTarget = null;
    this.miningSeconds = 0;
    this.orbitalProbe = false;
  }

  tick(
    dt: number,
    position: FloorTile,
    powered: boolean,
    deposit: () => void,
    orbitTarget?: SpaceTargetId | null,
  ): void {
    const id = this.activeTarget;
    if (this.orbitalProbe && id !== orbitTarget) this.stopMining();
    if (
      !id ||
      !this.activeTarget ||
      !powered ||
      (!this.orbitalProbe && !this.inRange(position, id))
    )
      return;
    const duration = this.orbitalProbe ? probeDuration : miningDuration;
    this.miningSeconds = Math.min(duration, this.miningSeconds + dt);
    if (this.miningSeconds < duration - 1e-8) return;
    if (this.universe.consume(id)) deposit();
    this.stopMining();
  }

  snapshot(): ExplorationSave {
    return {
      expedition: this.expeditionStarted,
      coffinFound: this.recovered,
      ...(this.starterCoffin ? { starterCoffin: true as const } : {}),
      wreckSalvaged: this.wreckSalvaged,
      asteroidOre: this.asteroidOre,
      mining: this.mining,
      miningSeconds: this.miningSeconds,
      miningTarget: this.activeTarget,
      ...(this.orbitalProbe ? { orbitalProbe: true } : {}),
      ...(this.svaleRead.size
        ? { svaleRead: svaleLogEntries.filter((id) => this.svaleRead.has(id)) }
        : {}),
    };
  }

  restore(saved?: ExplorationSave, migrate = true): void {
    if (!saved) return;
    const salvaged = saved.wreckSalvaged ?? (saved.expedition && saved.coffinFound);
    const read = saved.svaleRead === undefined ? [] : saved.svaleRead;
    if (
      !Array.isArray(read) ||
      new Set(read).size !== read.length ||
      read.some((entry) => !svaleLogEntries.includes(entry)) ||
      (read.length > 0 && !saved.expedition) ||
      (read.includes('logbook') && (!saved.coffinFound || !salvaged))
    )
      throw new Error('Invalid Svale log');
    const id = saved.mining ? (saved.miningTarget ?? 'asteroid') : null;
    const kind = id ? this.universe.target(id)?.kind : undefined;
    const probing = saved.orbitalProbe === true;
    if (
      typeof saved.expedition !== 'boolean' ||
      typeof saved.coffinFound !== 'boolean' ||
      typeof saved.mining !== 'boolean' ||
      !Number.isSafeInteger(saved.asteroidOre) ||
      saved.asteroidOre < 0 ||
      saved.asteroidOre > initialOre ||
      !Number.isFinite(saved.miningSeconds) ||
      saved.miningSeconds < 0 ||
      saved.miningSeconds >= (probing ? probeDuration : miningDuration) ||
      (saved.orbitalProbe !== undefined && (!probing || kind !== 'planet')) ||
      (saved.mining && !saved.coffinFound) ||
      (!saved.expedition && !saved.coffinFound) ||
      (saved.wreckSalvaged !== undefined && typeof saved.wreckSalvaged !== 'boolean') ||
      (salvaged && !saved.coffinFound) ||
      (saved.starterCoffin !== undefined &&
        (saved.starterCoffin !== true ||
          !this.ship.starterDeck ||
          !saved.expedition ||
          !saved.coffinFound)) ||
      (saved.expedition && saved.coffinFound && !salvaged && !saved.starterCoffin)
    )
      throw new Error('Invalid exploration save');
    if (migrate) this.universe.migrateStarter(salvaged, saved.asteroidOre);
    if (this.wreckSalvaged !== salvaged || this.asteroidOre !== saved.asteroidOre)
      throw new Error('Inconsistent world stock');
    if (id && ((kind !== 'asteroid' && kind !== 'planet') || this.universe.remaining(id) < 1))
      throw new Error('Invalid mining target');
    this.svaleRead = new Set(read);
    this.expeditionStarted = saved.expedition;
    this.recovered = saved.coffinFound;
    this.starterCoffin = saved.starterCoffin === true;
    this.activeTarget = id;
    this.orbitalProbe = probing;
    this.miningSeconds = id ? saved.miningSeconds : 0;
  }
}

/** Visibility graph: actual docking points and safe outer detour waypoints. */
export function planFlight(
  start: FloorTile,
  destination: SpaceTargetId,
  parts: readonly Rectangle[],
  targets: readonly SpaceTarget[] = spaceTargets,
  preferredDock?: FloorTile,
): FloorTile[] {
  if (preferredDock) {
    if (Math.hypot(start.x - preferredDock.x, start.y - preferredDock.y) < 1e-7) return [];
    if (!canOccupy(preferredDock, parts, targets)) return [];
    if (firstContact(start, preferredDock, parts, targets) > 1) return [preferredDock];
  } else if (inInteractionRange(start, destination, parts, targets)) return [];
  const nodes: FloorTile[] = [{ ...start }];
  const goals = new Set<number>();
  if (preferredDock) {
    goals.add(nodes.length);
    nodes.push(preferredDock);
  }
  const extent = hullRadius(parts);
  for (const target of targets) {
    const outerRadius = (extent + target.radius + dockingGap + 4) / Math.cos(Math.PI / 16);
    for (let index = 0; index < 16; index++) {
      const angle = (index * Math.PI) / 8;
      const outer = {
        x: target.position.x + Math.cos(angle) * outerRadius,
        y: target.position.y + Math.sin(angle) * outerRadius,
      };
      if (canOccupy(outer, parts, targets)) nodes.push(outer);
      if (target.id !== destination || preferredDock) continue;
      const contact = firstContact(outer, target.position, parts, [target], dockingGap);
      if (!Number.isFinite(contact) || contact > 1) continue;
      const dock = {
        x: outer.x + (target.position.x - outer.x) * contact,
        y: outer.y + (target.position.y - outer.y) * contact,
      };
      if (!canOccupy(dock, parts, targets) || !inInteractionRange(dock, target.id, parts, targets))
        continue;
      goals.add(nodes.length);
      nodes.push(dock);
    }
  }
  const direct = [...goals]
    .flatMap((index) => {
      const point = nodes[index];
      return point && firstContact(start, point, parts, targets) > 1 ? [point] : [];
    })
    .sort(
      (a, b) => Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y),
    );
  if (direct[0]) return [direct[0]];
  const distance = nodes.map(() => Infinity);
  const previous = nodes.map(() => -1);
  const visited = new Set<number>();
  distance[0] = 0;
  while (visited.size < nodes.length) {
    let current = -1;
    for (const [index, value] of distance.entries()) {
      if (
        !visited.has(index) &&
        Number.isFinite(value) &&
        (current < 0 || value < (distance[current] ?? Infinity))
      )
        current = index;
    }
    if (current < 0) return [];
    if (goals.has(current)) {
      const route: FloorTile[] = [];
      for (let index = current; index > 0; index = previous[index] ?? -1) {
        const point = nodes[index];
        if (point) route.unshift(point);
      }
      return route;
    }
    visited.add(current);
    const from = nodes[current];
    if (!from) return [];
    for (const [index, to] of nodes.entries()) {
      if (visited.has(index)) continue;
      if (firstContact(from, to, parts, targets) <= 1) continue;
      const next = (distance[current] ?? Infinity) + Math.hypot(to.x - from.x, to.y - from.y);
      if (next < (distance[index] ?? Infinity)) {
        distance[index] = next;
        previous[index] = current;
      }
    }
  }
  return [];
}
