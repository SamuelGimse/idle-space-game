import {
  type Fixture,
  type FloorTile,
  isWalkable,
  type Rectangle,
  type Ship,
  shipIndex,
  tileKey,
} from './ship.ts';

// Fixed order makes equal-length choices independent of the fixture list.
const directions = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
] as const;

type Visit = {
  readonly tile: FloorTile;
  readonly parent: Visit | null;
  readonly distance: number;
  readonly estimate: number;
  readonly sequence: number;
};

type RouteCache = {
  index: ReturnType<typeof shipIndex>;
  topology: string;
  routes: Map<string, FloorTile[] | null>;
};
const routeCaches = new WeakMap<Ship, RouteCache>();
const maxCachedRoutes = 512;

function routeCache(ship: Ship): Map<string, FloorTile[] | null> {
  const topology =
    ship.doors.map((door) => Number(door.open)).join('') +
    ':' +
    [...(ship.lockedRooms ?? [])].sort().join(',');
  const index = shipIndex(ship);
  const cached = routeCaches.get(ship);
  if (cached?.index === index && cached.topology === topology) return cached.routes;
  const routes = new Map<string, FloorTile[] | null>();
  routeCaches.set(ship, { index, topology, routes });
  return routes;
}

function before(left: Visit, right: Visit): boolean {
  return (
    left.estimate < right.estimate ||
    (left.estimate === right.estimate && left.sequence < right.sequence)
  );
}

class Frontier {
  private readonly entries: Visit[] = [];

  push(visit: Visit): void {
    let index = this.entries.length;
    this.entries.push(visit);
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      const other = this.entries[parent];
      if (!other || !before(visit, other)) break;
      this.entries[index] = other;
      index = parent;
    }
    this.entries[index] = visit;
  }

  pop(): Visit | undefined {
    const first = this.entries[0];
    const last = this.entries.pop();
    if (!first || !last || this.entries.length === 0) return first;
    let index = 0;
    while (index * 2 + 1 < this.entries.length) {
      let child = index * 2 + 1;
      const left = this.entries[child];
      const right = this.entries[child + 1];
      if (left && right && before(right, left)) child++;
      const next = this.entries[child];
      if (!next || !before(next, last)) break;
      this.entries[index] = next;
      index = child;
    }
    this.entries[index] = last;
    return first;
  }
}

function heuristic(tile: FloorTile, goals: readonly FloorTile[]): number {
  let distance = Infinity;
  for (const goal of goals) {
    distance = Math.min(distance, Math.abs(goal.x - tile.x) + Math.abs(goal.y - tile.y));
  }
  return distance;
}

function cloneRoute(route: FloorTile[] | null): FloorTile[] | null {
  return route?.map((tile) => ({ ...tile })) ?? null;
}

// These are potential interaction positions. Furniture, hull and doors can
// block any of them, so the search still checks the actual ship.
export function bedAccessTiles(bed: Rectangle): FloorTile[] {
  const { x, y, width, height } = bed;
  const sides: FloorTile[] = [];
  if (height > width) {
    for (let row = y; row < y + height; row++) {
      sides.push({ x: x - 1, y: row }, { x: x + width, y: row });
    }
  } else {
    for (let column = x; column < x + width; column++) {
      sides.push({ x: column, y: y - 1 }, { x: column, y: y + height });
    }
  }
  return sides;
}

function traceRoute(end: Visit): FloorTile[] {
  const route: FloorTile[] = [];
  let visit: Visit | null = end;
  while (visit) {
    route.push(visit.tile);
    visit = visit.parent;
  }
  return route.reverse();
}

function searchRoute(
  ship: Ship,
  start: FloorTile,
  goals: ReadonlySet<string>,
  avoid: ReadonlySet<string> = new Set(),
  restorationRoom?: string | null,
): FloorTile[] | null {
  const targets = [...goals].flatMap((key) => {
    const [x, y] = key.split(',').map(Number);
    return x !== undefined &&
      y !== undefined &&
      !avoid.has(key) &&
      isWalkable(ship, { x, y }, restorationRoom)
      ? [{ x, y }]
      : [];
  });
  if (targets.length === 0) return null;
  const frontier = new Frontier();
  let sequence = 0;
  frontier.push({
    tile: { ...start },
    parent: null,
    distance: 0,
    estimate: heuristic(start, targets),
    sequence,
  });
  const best = new Map([[tileKey(start), 0]]);
  for (let visit = frontier.pop(); visit; visit = frontier.pop()) {
    const { tile, distance } = visit;
    if (distance !== best.get(tileKey(tile))) continue;
    if (goals.has(tileKey(tile)) && !avoid.has(tileKey(tile))) return traceRoute(visit);
    for (const direction of directions) {
      const next = { x: tile.x + direction.x, y: tile.y + direction.y };
      const key = tileKey(next);
      const cost = distance + 1;
      if (
        cost >= (best.get(key) ?? Infinity) ||
        avoid.has(key) ||
        !isWalkable(ship, next, restorationRoom)
      )
        continue;
      best.set(key, cost);
      frontier.push({
        tile: next,
        parent: visit,
        distance: cost,
        estimate: cost + heuristic(next, targets),
        sequence: ++sequence,
      });
    }
  }
  return null;
}

export function shortestRoute(
  ship: Ship,
  start: FloorTile,
  goals: ReadonlySet<string>,
  avoid?: ReadonlySet<string>,
  restorationRoom?: string | null,
): FloorTile[] | null {
  if (!goals.size || !isWalkable(ship, start, restorationRoom)) return null;
  if (avoid?.size) return searchRoute(ship, start, goals, avoid, restorationRoom);
  const cache = routeCache(ship);
  const key = tileKey(start) + '|' + [...goals].sort().join(';') + '|' + (restorationRoom ?? '');
  if (cache.has(key)) return cloneRoute(cache.get(key) ?? null);
  const route = searchRoute(ship, start, goals, undefined, restorationRoom);
  if (cache.size >= maxCachedRoutes) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, route);
  return cloneRoute(route);
}

// Inclusive endpoints: a one-tile route means the actor is already there.
export function findBedRoute(ship: Ship, start: FloorTile, bed?: Fixture): FloorTile[] | null {
  const goals = ship.fixtures
    .filter((item) => item.id === 'bed' && (bed === undefined || item === bed))
    .flatMap(bedAccessTiles)
    .filter((tile) => isWalkable(ship, tile))
    .map(tileKey);
  return shortestRoute(ship, start, new Set(goals));
}
