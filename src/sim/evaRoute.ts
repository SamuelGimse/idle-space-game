import type {
  FloorTile,
  Rectangle,
  Ship,
} from './ship.ts';
import {
  orientedHull,
  type ShipTurn,
} from './shipGeometry.ts';
import type {
  SpaceTarget,
} from './universe.ts';

export type EvaSpace = {
  readonly ship: Ship;
  readonly shipPosition: FloorTile;
  readonly heading?: ShipTurn;
  readonly targets: readonly SpaceTarget[];
};

export type EvaRoute = readonly FloorTile[];

type Circle = {
  readonly position: FloorTile;
  readonly radius: number;
};

type Obstacles = {
  readonly hull: readonly Rectangle[];
  readonly circles: readonly Circle[];
};

const detourGap = 1;
const circleSides = 16;
const maximumTargets = 24;
const maximumPoints = 512;
const tolerance = 1e-8;
// Engineering bound above the current universe's +/- 4096 * 1,000,000 px.
const coordinateLimit = 10_000_000_000;

export function validEvaPoint(point: FloorTile): boolean {
  return (
    Number.isFinite(point?.x) &&
    Number.isFinite(point?.y) &&
    Math.abs(point.x) <= coordinateLimit &&
    Math.abs(point.y) <= coordinateLimit
  );
}

export function evaDistance(first: FloorTile, second: FloorTile): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function interpolate(first: FloorTile, second: FloorTile, fraction: number): FloorTile {
  return {
    x: first.x + (second.x - first.x) * fraction,
    y: first.y + (second.y - first.y) * fraction,
  };
}

function obstacles(space: EvaSpace, clearance: number): Obstacles | null {
  if (
    !Number.isFinite(clearance) ||
    clearance <= 0 ||
    clearance > coordinateLimit ||
    !validEvaPoint(space.shipPosition) ||
    space.targets.length > maximumTargets ||
    new Set(space.targets.map((target) => target.id)).size !== space.targets.length ||
    space.targets.some(
      (target) =>
        !validEvaPoint(target.position) ||
        !Number.isFinite(target.radius) ||
        target.radius <= 0 ||
        target.radius > coordinateLimit,
    )
  )
    return null;
  return {
    hull: orientedHull(space.ship, space.heading ?? 0).map((part) => ({
      x: part.x + space.shipPosition.x - clearance,
      y: part.y + space.shipPosition.y - clearance,
      width: part.width + 2 * clearance,
      height: part.height + 2 * clearance,
    })),
    circles: [...space.targets]
      .sort((first, second) => first.id.localeCompare(second.id))
      .map((target) => ({
        position: target.position,
        radius: target.radius + clearance,
      })),
  };
}

// Closed slabs: contact with the clearance envelope is rejected.
function hitsRectangle(start: FloorTile, end: FloorTile, rectangle: Rectangle): boolean {
  let entry = 0;
  let exit = 1;
  for (const axis of ['x', 'y'] as const) {
    const minimum = rectangle[axis];
    const maximum = minimum + (axis === 'x' ? rectangle.width : rectangle.height);
    const delta = end[axis] - start[axis];
    if (delta === 0) {
      if (start[axis] < minimum || start[axis] > maximum) return false;
      continue;
    }
    const first = (minimum - start[axis]) / delta;
    const second = (maximum - start[axis]) / delta;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (entry > exit) return false;
  }
  return true;
}

function hitsCircle(start: FloorTile, end: FloorTile, circle: Circle): boolean {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection =
    lengthSquared === 0
      ? 0
      : ((circle.position.x - start.x) * dx + (circle.position.y - start.y) * dy) / lengthSquared;
  const point = interpolate(start, end, Math.max(0, Math.min(1, projection)));
  return evaDistance(point, circle.position) <= circle.radius;
}

function clear(start: FloorTile, end: FloorTile, blocked: Obstacles): boolean {
  return (
    !blocked.hull.some((part) => hitsRectangle(start, end, part)) &&
    !blocked.circles.some((circle) => hitsCircle(start, end, circle))
  );
}

function circlePoints(circle: Circle, radius: number): FloorTile[] {
  return Array.from({ length: circleSides }, (_, index) => {
    const angle = (index * Math.PI * 2) / circleSides;
    return {
      x: circle.position.x + Math.cos(angle) * radius,
      y: circle.position.y + Math.sin(angle) * radius,
    };
  });
}

function detourPoints(blocked: Obstacles, anchors: EvaRoute, gap: number): FloorTile[] {
  const points: FloorTile[] = [];
  if (blocked.hull.length) {
    // Conservative perimeter detour, but every actual segment is checked
    // against the existing non-convex hull and every nearby body.
    const left = Math.min(...blocked.hull.map((part) => part.x)) - gap;
    const right = Math.max(...blocked.hull.map((part) => part.x + part.width)) + gap;
    const top = Math.min(...blocked.hull.map((part) => part.y)) - gap;
    const bottom = Math.max(...blocked.hull.map((part) => part.y + part.height)) + gap;
    points.push(
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    );
    for (const anchor of anchors) {
      points.push(
        { x: anchor.x, y: top },
        { x: anchor.x, y: bottom },
        { x: left, y: anchor.y },
        { x: right, y: anchor.y },
      );
    }
  }
  for (const circle of blocked.circles) {
    const radius = (circle.radius + gap) / Math.cos(Math.PI / circleSides);
    points.push(...circlePoints(circle, radius));
  }
  return points;
}

function shortestClearRoute(
  start: FloorTile,
  goals: EvaRoute,
  blocked: Obstacles,
  drifting: boolean,
): EvaRoute | null {
  if (!validEvaPoint(start) || !clear(start, start, blocked)) return null;
  const candidates = goals.filter(
    (goal) =>
      validEvaPoint(goal) && clear(goal, goal, blocked) && evaDistance(start, goal) > tolerance,
  );
  if (!candidates.length) return null;
  const nodes = [
    start,
    ...candidates,
    ...detourPoints(blocked, [start, ...candidates], drifting ? 21 : detourGap).filter(
      (point) => validEvaPoint(point) && clear(point, point, blocked),
    ),
  ];
  if (nodes.length > maximumPoints) return null;
  const distances = nodes.map(() => Infinity);
  const previous = nodes.map(() => -1);
  const visited = new Set<number>();
  distances[0] = 0;
  while (visited.size < nodes.length) {
    let current = -1;
    for (const [index, distance] of distances.entries()) {
      if (
        !visited.has(index) &&
        Number.isFinite(distance) &&
        (current === -1 || distance < (distances[current] ?? Infinity))
      )
        current = index;
    }
    const point = nodes[current];
    if (!point) return null;
    if (current > 0 && current <= candidates.length) {
      const route: FloorTile[] = [];
      for (let index = current; index >= 0; index = previous[index] ?? -1) {
        const node = nodes[index];
        if (!node) return null;
        route.unshift({ ...node });
      }
      return drifting ? roundCorners(route, blocked) : route;
    }
    visited.add(current);
    for (const [index, next] of nodes.entries()) {
      if (visited.has(index)) continue;
      const distance = evaDistance(point, next);
      const total = (distances[current] ?? Infinity) + distance;
      if (
        distance > tolerance &&
        total < (distances[index] ?? Infinity) &&
        clear(point, next, blocked)
      ) {
        distances[index] = total;
        previous[index] = current;
      }
    }
  }
  return null;
}

function roundCorners(route: FloorTile[], blocked: Obstacles): FloorTile[] {
  const first = route[0];
  if (!first || route.length < 3) return route;
  const rounded = [first];
  for (let index = 1; index < route.length - 1; index++) {
    const before = route[index - 1];
    const corner = route[index];
    const next = route[index + 1];
    if (!before || !corner || !next) return route;
    const incoming = evaDistance(before, corner);
    const outgoing = evaDistance(corner, next);
    const trim = Math.min(23, incoming * 0.4, outgoing * 0.4);
    const start = interpolate(corner, before, trim / incoming);
    const end = interpolate(corner, next, trim / outgoing);
    const arc = Array.from({ length: 7 }, (_, step) => {
      const phase = step / 6;
      return interpolate(interpolate(start, corner, phase), interpolate(corner, end, phase), phase);
    });
    if (
      arc.slice(1).every((point, step) => {
        const previous = arc[step];
        return !!previous && clear(previous, point, blocked);
      })
    )
      rounded.push(...arc);
    else rounded.push(corner);
  }
  const last = route.at(-1);
  if (!last) return route;
  rounded.push(last);
  return validEvaRoute(rounded) &&
    rounded.slice(1).every((point, index) => {
      const before = rounded[index];
      return !!before && clear(before, point, blocked);
    })
    ? rounded
    : route;
}

/** World-pixel route from a reviewed external guide to an external work point. */
export function planEvaRoute(
  space: EvaSpace,
  start: FloorTile,
  goal: FloorTile,
  clearance: number,
): EvaRoute | null {
  const blocked = obstacles(space, clearance);
  return blocked
    ? shortestClearRoute(start, [goal], blocked, space.ship.starterDeck === true)
    : null;
}

/** Use actual wreck identity and geometry; do not introduce a second world object. */
export function planWreckEvaRoute(
  space: EvaSpace,
  start: FloorTile,
  targetId: string,
  clearance: number,
): EvaRoute | null {
  const target = space.targets.find((entry) => entry.id === targetId && entry.kind === 'wreck');
  const blocked = obstacles(space, clearance);
  if (!target || !blocked) return null;
  const goals = circlePoints(target, target.radius + clearance + detourGap);
  return shortestClearRoute(start, goals, blocked, space.ship.starterDeck === true);
}

export function evaRouteLength(route: EvaRoute): number {
  let length = 0;
  for (let index = 1; index < route.length; index++) {
    const first = route[index - 1];
    const second = route[index];
    if (!first || !second) return Infinity;
    length += evaDistance(first, second);
  }
  return length;
}

export function validEvaRoute(route: EvaRoute): boolean {
  return (
    Array.isArray(route) &&
    route.length >= 2 &&
    route.length <= maximumPoints &&
    route.every(validEvaPoint) &&
    route.slice(1).every((point, index) => {
      const before = route[index];
      return !!before && evaDistance(before, point) > tolerance;
    }) &&
    Number.isFinite(evaRouteLength(route))
  );
}

/** Prefix of the actual walked route: the cable pays out and rewinds along the same anchors. */
export function evaTether(route: EvaRoute, distance: number): EvaRoute {
  if (!validEvaRoute(route) || !Number.isFinite(distance)) throw new Error('Invalid EVA route');
  const first = route[0];
  if (!first) throw new Error('Missing EVA guide');
  const result: FloorTile[] = [{ ...first }];
  let remaining = Math.max(0, Math.min(distance, evaRouteLength(route)));
  for (let index = 1; index < route.length && remaining > 0; index++) {
    const start = route[index - 1];
    const end = route[index];
    if (!start || !end) throw new Error('Missing EVA segment');
    const length = evaDistance(start, end);
    result.push(interpolate(start, end, Math.min(1, remaining / length)));
    remaining -= length;
  }
  return result;
}

export function evaPosition(route: EvaRoute, distance: number): FloorTile {
  const point = evaTether(route, distance).at(-1);
  if (!point) throw new Error('Missing EVA position');
  return point;
}

/** Validate every swept segment, not only its endpoints or the straight chord. */
export function evaTravelClear(
  space: EvaSpace,
  route: EvaRoute,
  from: number,
  to: number,
  clearance: number,
): boolean {
  const blocked = obstacles(space, clearance);
  if (!blocked || !validEvaRoute(route) || !Number.isFinite(from) || !Number.isFinite(to))
    return false;
  const total = evaRouteLength(route);
  if (Math.min(from, to) < 0 || Math.max(from, to) > total) return false;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const first = evaPosition(route, low);
  let previous = first;
  let distance = 0;
  for (let index = 1; index < route.length; index++) {
    const start = route[index - 1];
    const end = route[index];
    if (!start || !end) return false;
    distance += evaDistance(start, end);
    if (distance <= low || distance >= high) continue;
    if (!clear(previous, end, blocked)) return false;
    previous = end;
  }
  return clear(previous, evaPosition(route, high), blocked);
}
