import {
  canOccupy,
  dockingGap,
  firstContact,
  hullRadius,
  inInteractionRange,
  planFlight,
} from './exploration.ts';
import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import type {
  SpaceTarget,
} from './universe.ts';

/** The deck's fixed light direction; nearby large bodies can shade solar panels. */
export function solarExposure(position: FloorTile, targets: readonly SpaceTarget[]): number {
  for (const target of targets) {
    const dx = target.position.x - position.x;
    const dy = target.position.y - position.y;
    const towardLight = -(dx + dy) / Math.SQRT2;
    if (
      towardLight > 0 &&
      towardLight < target.radius * 6 &&
      Math.abs(dx - dy) / Math.SQRT2 < target.radius
    )
      return 0.4;
  }
  return 1;
}

export type NavigationEstimate = {
  readonly route: FloorTile[];
  readonly distance: number;
  readonly energy: number;
  readonly chargingStops: number;
  readonly sunlight: number;
};

/** Dock on an exposed, unobstructed scan side while retaining actual interaction range. */
export function precisionApproach(
  start: FloorTile,
  destination: SpaceTarget,
  hull: readonly Rectangle[],
  targets: readonly SpaceTarget[],
): FloorTile[] {
  const candidates: { route: FloorTile[]; score: number }[] = [];
  const extent = hullRadius(hull) + destination.radius + dockingGap + 20;
  for (let index = 0; index < 8; index++) {
    const angle = (index * Math.PI) / 4;
    const outside = {
      x: destination.position.x + Math.cos(angle) * extent,
      y: destination.position.y + Math.sin(angle) * extent,
    };
    const contact = firstContact(outside, destination.position, hull, [destination], dockingGap);
    if (!Number.isFinite(contact) || contact > 1) continue;
    const dock = {
      x: outside.x + (destination.position.x - outside.x) * contact,
      y: outside.y + (destination.position.y - outside.y) * contact,
    };
    if (
      !canOccupy(dock, hull, targets) ||
      !inInteractionRange(dock, destination.id, hull, [destination])
    )
      continue;
    const route = planFlight(start, destination.id, hull, targets, dock);
    if (!route.length) continue;
    let previous = start;
    let distance = 0;
    for (const point of route) {
      distance += Math.hypot(point.x - previous.x, point.y - previous.y);
      previous = point;
    }
    const congestion = targets.filter(
      (target) =>
        target.id !== destination.id &&
        Math.hypot(target.position.x - dock.x, target.position.y - dock.y) < target.radius + extent,
    ).length;
    candidates.push({
      route,
      score: distance + congestion * 300 + (1 - solarExposure(dock, targets)) * 200,
    });
  }
  return candidates.sort((a, b) => a.score - b.score)[0]?.route ?? [];
}

export function economicalRoutes(
  start: FloorTile,
  shortest: readonly FloorTile[],
  hull: readonly Rectangle[],
  targets: readonly SpaceTarget[],
  tier: number,
  reserve: number,
): readonly NavigationEstimate[] {
  const end = shortest.at(-1);
  if (!end) return [];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const span = Math.hypot(dx, dy);
  const candidates: FloorTile[][] = [[...shortest]];
  if (span > 1 && tier >= 2)
    for (const side of [-1, 1]) {
      const offset = Math.min(span / 3, hullRadius(hull) + 300);
      const midway = {
        x: (start.x + end.x) / 2 - (dy / span) * offset * side,
        y: (start.y + end.y) / 2 + (dx / span) * offset * side,
      };
      const first = planFlight(start, 'navigation-stop', hull, targets, midway);
      const last = planFlight(midway, 'navigation-stop', hull, targets, end);
      if (first.length && last.length) candidates.push([...first, ...last]);
    }
  return candidates
    .flatMap((route) => {
      let previous = start;
      let distance = 0;
      let light = 0;
      for (const point of route) {
        if (firstContact(previous, point, hull, targets) <= 1) return [];
        const leg = Math.hypot(point.x - previous.x, point.y - previous.y);
        distance += leg;
        const midpoint = { x: (point.x + previous.x) / 2, y: (point.y + previous.y) / 2 };
        light += leg * solarExposure(midpoint, targets);
        previous = point;
      }
      const sunlight = light / Math.max(1, distance);
      const energy = Math.max(
        0,
        distance * (0.35 - (tier >= 3 ? sunlight * 0.15 : 0)) + Math.max(0, route.length - 1) * 60,
      );
      return [
        {
          route,
          distance,
          energy,
          sunlight,
          chargingStops:
            tier >= 2 ? Math.max(0, Math.ceil(energy / Math.max(100, reserve)) - 1) : 0,
        },
      ];
    })
    .sort((a, b) => a.energy + a.chargingStops * 80 - b.energy - b.chargingStops * 80);
}
