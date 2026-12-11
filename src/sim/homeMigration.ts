import {
  stationFor,
} from '../content/home.ts';
import type {
  Journey,
} from './journey.ts';
import {
  contains,
  type FloorTile,
  isWalkable,
  type Ship,
  tileKey,
} from './ship.ts';

export type HomeLayout = 'home-v1' | 'home-v2' | 'home-v3' | 'home-v4';
type JourneySnapshot = ReturnType<Journey['snapshot']>;

const movedStations = ['armchair', 'foodFridge', 'foodCultivator', 'childStool'] as const;

function affectedRoom(point: FloorTile, layout: HomeLayout): string | null {
  const { x, y } = point;
  if (x === 14 && y === 5) return 'cabin';
  if (layout !== 'home-v2') return null;
  if ((x === 11 && y >= -2 && y <= 4) || (x === 16 && y === -2)) return 'cabin';
  if ((x === 19 && [13, 14, 16].includes(y)) || (x === 18 && y === 12) || (x === 13 && y === 17))
    return 'kitchen';
  return null;
}

function distance(first: FloorTile, second: FloorTile): number {
  return Math.abs(first.x - second.x) + Math.abs(first.y - second.y);
}

function relocation(
  ship: Ship,
  point: FloorTile,
  layout: HomeLayout,
  reserved: ReadonlySet<string>,
): FloorTile {
  const roomId = affectedRoom(point, layout);
  const room = ship.rooms.find((entry) => entry.id === roomId);
  if (!room) throw new Error('Invalid legacy actor tile');
  const available = (tile: FloorTile) => isWalkable(ship, tile) && !reserved.has(tileKey(tile));
  if (point.x === 14 && point.y === 5) {
    const hatch = ship.doors.find((door) => door.roomIds.includes('cabin'));
    if (!hatch?.open) throw new Error('Legacy actor inside a closed hatch');
    const replacement = hatch.tiles.find(available);
    if (replacement) return { ...replacement };
  }
  const candidates = ship.floorTiles.filter((tile) => contains(room, tile) && available(tile));
  candidates.sort(
    (first, second) =>
      distance(first, point) - distance(second, point) || first.y - second.y || first.x - second.x,
  );
  const nearest = candidates[0];
  if (!nearest) throw new Error('No safe legacy actor placement');
  return { ...nearest };
}

/** Retain every valid actor edge; only relocate positions changed by the aligned home layout. */
export function migrateHomeJourneys(
  ship: Ship,
  layout: HomeLayout,
  journeys: readonly JourneySnapshot[],
): void {
  if (layout === 'home-v3' || layout === 'home-v4') return;
  const previous = new Set<string>();
  const reserved = new Set<string>();
  for (const journey of journeys) {
    const { position, stepEnd, progress } = journey;
    if (
      !Number.isFinite(progress) ||
      progress < 0 ||
      progress >= 1 ||
      (!stepEnd && progress !== 0) ||
      (stepEnd && distance(position, stepEnd) !== 1)
    ) {
      throw new Error('Invalid legacy movement edge');
    }
    for (const point of stepEnd ? [position, stepEnd] : [position]) {
      if (![point.x, point.y].every(Number.isSafeInteger) || previous.has(tileKey(point))) {
        throw new Error('Invalid legacy actor reservation');
      }
      previous.add(tileKey(point));
      if (!isWalkable(ship, point) && !affectedRoom(point, layout)) {
        throw new Error('Invalid legacy actor tile');
      }
    }
    if (isWalkable(ship, position)) {
      reserved.add(tileKey(position));
      if (stepEnd && isWalkable(ship, stepEnd)) reserved.add(tileKey(stepEnd));
    }
  }
  for (const journey of journeys) {
    const positionChanged = !isWalkable(ship, journey.position);
    if (positionChanged) {
      journey.position = relocation(ship, journey.position, layout, reserved);
      reserved.add(tileKey(journey.position));
    }
    if (positionChanged || (journey.stepEnd && !isWalkable(ship, journey.stepEnd))) {
      journey.stepEnd = null;
      journey.progress = 0;
    }
    const stationId = movedStations.find((id) => id === journey.order?.id);
    const station = stationId ? stationFor(stationId) : undefined;
    if (journey.order && station) {
      journey.order = { ...journey.order, tiles: station.tiles, facing: station.facing };
    }
  }
}
