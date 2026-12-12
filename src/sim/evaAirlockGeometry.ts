import {
  stationFor,
} from '../content/home.ts';
import {
  type EvaSpace,
  evaTravelClear,
} from './evaRoute.ts';
import {
  shortestRoute,
} from './path.ts';
import {
  type FloorTile,
  isWalkable,
  tileKey,
} from './ship.ts';
import {
  shipAnchorFor,
  sourceTileSize,
  tilePosition,
} from './shipGeometry.ts';

export type EvaAirlockCandidate = {
  readonly innerDoorId: string;
  readonly locker: FloorTile;
  readonly chamber: FloorTile;
  readonly outerWall: FloorTile;
  readonly guide: FloorTile;
  readonly interiorRoute: readonly FloorTile[];
};

/** Proposed south-facing opening in the actual modular Airlock.
 * No hull/wall mutation: review the opening and actor clearance before live use.
 */
export function evaAirlockCandidate(
  space: EvaSpace,
  clearance: number,
): EvaAirlockCandidate | null {
  const { ship } = space;
  if (
    ship.layoutId !== 'home-v4' ||
    ship.lockedRooms?.has('airlock') ||
    !Number.isFinite(clearance) ||
    clearance <= 0 ||
    clearance >= sourceTileSize / 2
  ) return null;
  const room = ship.rooms.find((entry) => entry.id === 'airlock');
  const locker = stationFor('evaLocker', ship)?.tiles[0];
  const innerDoor = ship.doors.find(
    (door) =>
      !door.passage &&
      door.roomIds.includes('airlock') &&
      door.roomIds.includes('main-corridor'),
  );
  if (!room || !locker || !innerDoor) return null;
  const chamber = {
    x: room.x + Math.floor(room.width / 2),
    y: room.y + room.height - 1,
  };
  const outerWall = { x: chamber.x, y: chamber.y + 1 };
  if (
    !isWalkable(ship, chamber) ||
    !ship.walls.some((wall) => tileKey(wall) === tileKey(outerWall)) ||
    ship.doors.some((door) => door.tiles.some((tile) => tileKey(tile) === tileKey(outerWall)))
  ) return null;
  const interiorRoute = shortestRoute(ship, locker, new Set([tileKey(chamber)]));
  if (!interiorRoute) return null;
  const anchor = shipAnchorFor(ship);
  const wall = tilePosition(outerWall);
  const guide = {
    x: space.shipPosition.x + wall.x - anchor.x + sourceTileSize / 2,
    y: space.shipPosition.y + wall.y - anchor.y + sourceTileSize + clearance + 1,
  };
  const outside = { x: guide.x, y: guide.y + sourceTileSize };
  // The reserved exit segment must be outside all existing solid hull/targets.
  if (!evaTravelClear(space, [guide, outside], 0, sourceTileSize, clearance)) return null;
  return {
    innerDoorId: innerDoor.id,
    locker: { ...locker },
    chamber,
    outerWall,
    guide,
    interiorRoute,
  };
}
