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
  contains,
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
  readonly roomId?: string;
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
function legacyAirlockCandidate(space: EvaSpace, clearance: number): EvaAirlockCandidate | null {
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

/** Installed expansion chambers share the original pressure cycle and tether routes. */
export function evaAirlockCandidate(
  space: EvaSpace,
  clearance: number,
  preferred?: FloorTile,
): EvaAirlockCandidate | null {
  const legacy = legacyAirlockCandidate(space, clearance);
  const candidates: EvaAirlockCandidate[] = legacy ? [legacy] : [];
  if (!Number.isFinite(clearance) || clearance <= 0 || clearance >= sourceTileSize / 2) return null;
  const { ship } = space;
  const anchor = shipAnchorFor(ship);
  for (const fixture of ship.fixtures) {
    if (
      fixture.machine?.name !== 'Airlock Chamber' ||
      !fixture.machine.installed ||
      fixture.machine.enabled === false ||
      fixture.machine.health <= 0
    )
      continue;
    const room = ship.rooms.find(
      (entry) => entry.moduleKind === 'industry-airlock' && contains(entry, fixture),
    );
    const innerDoor =
      room && ship.doors.find((door) => !door.passage && door.roomIds.includes(room.id));
    if (!room || !innerDoor || ship.lockedRooms?.has(room.id)) continue;
    const locker = fixture.machine.approach;
    for (const side of ['north', 'east', 'south', 'west'] as const)
      for (
        let index = 0;
        index < (side === 'north' || side === 'south' ? room.width : room.height);
        index++
      ) {
        const dx = side === 'west' ? -1 : side === 'east' ? 1 : 0;
        const dy = side === 'north' ? -1 : side === 'south' ? 1 : 0;
        const chamber = {
          x: side === 'west' ? room.x : side === 'east' ? room.x + room.width - 1 : room.x + index,
          y:
            side === 'north'
              ? room.y
              : side === 'south'
                ? room.y + room.height - 1
                : room.y + index,
        };
        const outerWall = { x: chamber.x + dx, y: chamber.y + dy };
        if (
          !ship.walls.some((point) => tileKey(point) === tileKey(outerWall)) ||
          !isWalkable(ship, chamber)
        )
          continue;
        const interiorRoute = shortestRoute(ship, locker, new Set([tileKey(chamber)]));
        if (!interiorRoute) continue;
        const wall = tilePosition(outerWall);
        const exit = rotateShipPoint(
          {
            x: wall.x - anchor.x + sourceTileSize / 2 + dx * (sourceTileSize / 2 + clearance + 1),
            y: wall.y - anchor.y + sourceTileSize / 2 + dy * (sourceTileSize / 2 + clearance + 1),
          },
          space.heading ?? 0,
        );
        const outward = rotateShipPoint(
          { x: dx * sourceTileSize, y: dy * sourceTileSize },
          space.heading ?? 0,
        );
        const guide = { x: space.shipPosition.x + exit.x, y: space.shipPosition.y + exit.y };
        const outside = { x: guide.x + outward.x, y: guide.y + outward.y };
        if (!evaTravelClear(space, [guide, outside], 0, sourceTileSize, clearance)) continue;
        candidates.push({
          roomId: room.id,
          innerDoorId: innerDoor.id,
          locker: { ...locker },
          chamber,
          outerWall,
          guide,
          interiorRoute,
        });
      }
  }
  if (preferred)
    candidates.sort(
      (a, b) =>
        Math.hypot(a.guide.x - preferred.x, a.guide.y - preferred.y) -
        Math.hypot(b.guide.x - preferred.x, b.guide.y - preferred.y),
    );
  return candidates[0] ?? null;
}
