import type {
  ShipSystems,
} from './flight.ts';
import type {
  FloorTile,
} from './ship.ts';
import {
  sectorSize,
  type SpaceKind,
  type SpaceTarget,
  type SpaceTargetId,
} from './universe.ts';

export const radarMapRadius = 100;
export const radarMapCenter = 120;
const markerLimit = 30;

type KnownTarget = Pick<SpaceTarget, 'id' | 'name' | 'kind' | 'position' | 'radius'>;
type RadarInput = {
  readonly position: FloorTile;
  readonly velocity: FloorTile;
  readonly range: number;
  readonly known: readonly KnownTarget[];
  readonly courseId: SpaceTargetId | null;
  readonly selectedId: SpaceTargetId | null;
};
export type RadarMarker = {
  readonly id: SpaceTargetId;
  readonly name: string;
  readonly kind: SpaceKind;
  readonly point: FloorTile;
  readonly distance: number;
  readonly outsideRange: boolean;
  readonly course: boolean;
  readonly selected: boolean;
};
export type RadarMap = {
  readonly position: FloorTile | null;
  readonly sector: FloorTile | null;
  readonly range: number | null;
  readonly velocity: FloorTile | null;
  readonly heading: number | null;
  readonly velocityTip: FloorTile | null;
  readonly targets: readonly RadarMarker[];
  readonly omittedCount: number;
};

function finite(point: FloorTile): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function plot(delta: FloorTile, distance: number, range: number): FloorTile {
  // Normalize first so even very distant known objects remain on the radar rim.
  const divisor = Math.max(distance, range);
  return {
    x: radarMapCenter + (delta.x / divisor) * radarMapRadius,
    y: radarMapCenter + (delta.y / divisor) * radarMapRadius,
  };
}

function marker(input: RadarInput, target: KnownTarget): RadarMarker | null {
  const delta = {
    x: target.position.x - input.position.x,
    y: target.position.y - input.position.y,
  };
  const distance = Math.hypot(delta.x, delta.y);
  if (!Number.isFinite(distance) || !Number.isFinite(target.radius) || target.radius < 0) {
    return null;
  }
  return {
    id: target.id,
    name: target.name,
    kind: target.kind,
    point: plot(delta, distance, input.range),
    distance,
    outsideRange: distance - target.radius > input.range,
    course: target.id === input.courseId,
    selected: target.id === input.selectedId,
  };
}

/** Read-only projection of known objects; never scans, discovers or starts a course. */
export function projectRadarMap(input: RadarInput): RadarMap {
  const validPosition = finite(input.position);
  const validRange = Number.isFinite(input.range) && input.range > 0;
  const speed = Math.hypot(input.velocity.x, input.velocity.y);
  const moving = Number.isFinite(speed) && speed > 0.001;
  const heading = moving
    ? ((Math.atan2(input.velocity.x, -input.velocity.y) * 180) / Math.PI + 360) % 360
    : null;
  const velocityTip = moving
    ? {
      x: radarMapCenter + (input.velocity.x / speed) * 26,
      y: radarMapCenter + (input.velocity.y / speed) * 26,
    }
    : null;
  const seen = new Set<SpaceTargetId>();
  const targets: RadarMarker[] = [];
  if (validPosition && validRange) {
    for (const target of input.known) {
      if (seen.has(target.id)) continue;
      const entry = marker(input, target);
      if (!entry) continue;
      seen.add(target.id);
      targets.push(entry);
    }
  }
  // Keep the currently selected/course objects even when many sectors are known.
  targets.sort(
    (a, b) =>
      Number(b.course || b.selected) - Number(a.course || a.selected) ||
      a.distance - b.distance ||
      a.id.localeCompare(b.id),
  );
  return {
    position: validPosition ? { ...input.position } : null,
    sector: validPosition
      ? {
        x: Math.floor(input.position.x / sectorSize),
        y: Math.floor(input.position.y / sectorSize),
      }
      : null,
    range: validRange ? input.range : null,
    velocity: Number.isFinite(speed) ? { ...input.velocity } : null,
    heading,
    velocityTip,
    targets: targets.slice(0, markerLimit),
    omittedCount: Math.max(0, targets.length - markerLimit),
  };
}

export function readRadarMap(
  systems: Pick<ShipSystems, 'position' | 'velocity' | 'autoTarget' | 'universe'>,
  selectedId: SpaceTargetId | null = null,
): RadarMap {
  const position = systems.position;
  return projectRadarMap({
    position,
    velocity: systems.velocity,
    range: systems.universe.radarRange,
    known: finite(position) ? systems.universe.known(position) : [],
    courseId: systems.autoTarget,
    selectedId,
  });
}

export function radarRows(map: RadarMap) {
  return map.targets.map((target, index) => ({
    ...target,
    number: index + 1,
    label: target.name + ' · ' + Math.round(target.distance) + ' px from center',
    state: target.outsideRange ? 'Outside radar range' : 'Within radar range',
  }));
}
