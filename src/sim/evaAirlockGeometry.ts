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
  type Ship,
  tileKey,
} from './ship.ts';
import {
  rotateShipPoint,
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

/** The renderer and the mission share the same existing south hull tile. */
export function evaOuterWall(ship: Ship): FloorTile | null {
  if (ship.layoutId !== 'home-v4') return null;
  const room = ship.rooms.find((entry) => entry.id === 'airlock');
  if (!room) return null;
  const wall = {
    x: room.x + (ship.starterDeck ? 1 : Math.floor(room.width / 2)),
    y: room.y + room.height,
  };
  return ship.walls.some((point) => tileKey(point) === tileKey(wall)) &&
    !ship.doors.some((door) => door.tiles.some((point) => tileKey(point) === tileKey(wall)))
    ? wall
    : null;
}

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
  )
    return null;
  const room = ship.rooms.find((entry) => entry.id === 'airlock');
  const locker = stationFor('evaLocker', ship)?.tiles[0];
  const innerDoor = ship.doors.find(
    (door) =>
      !door.passage && door.roomIds.includes('airlock') && door.roomIds.includes('main-corridor'),
  );
  if (!room || !locker || !innerDoor) return null;
  const chamber = {
    x: room.x + (ship.starterDeck ? 1 : Math.floor(room.width / 2)),
    y: room.y + room.height - 1,
  };
  const outerWall = evaOuterWall(ship);
  if (!outerWall || !isWalkable(ship, chamber)) return null;
  const interiorRoute = shortestRoute(ship, locker, new Set([tileKey(chamber)]));
  if (!interiorRoute) return null;
  const anchor = shipAnchorFor(ship);
  const wall = tilePosition(outerWall);
  const turn = space.heading ?? 0;
  const toWorld = (point: FloorTile) => {
    const offset = rotateShipPoint(point, turn);
    return { x: space.shipPosition.x + offset.x, y: space.shipPosition.y + offset.y };
  };
  const exit = {
    x: wall.x - anchor.x + sourceTileSize / 2,
    y: wall.y - anchor.y + sourceTileSize + clearance + 1,
  };
  const guide = toWorld(exit);
  const outside = toWorld({ x: exit.x, y: exit.y + sourceTileSize });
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
