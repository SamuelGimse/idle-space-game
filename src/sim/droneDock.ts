import {
  evaTravelClear,
} from './evaRoute.ts';
import {
  type FloorTile,
  type Ship,
} from './ship.ts';
import {
  rotateShipPoint,
  shipAnchorFor,
  type ShipTurn,
  sourceTileSize,
  tilePosition,
} from './shipGeometry.ts';

export const starterDroneSettings = {
  speed: 100,
  range: 720,
  clearance: 3,
  miningSeconds: 8,
} as const;

export function droneDockExterior(
  ship: Ship,
  shipPosition: FloorTile,
  heading: ShipTurn = 0,
  roomId?: string,
) {
  const room = ship.rooms.find((entry) =>
    roomId
      ? entry.id === roomId
      : entry.moduleKind === 'droneDock' || entry.moduleKind === 'industry-drone-hangar');
  if (!room) return null;
  const entrance = ship.doors.find((door) => door.roomIds.includes(room.id))?.tiles[0];
  if (!entrance) return null;
  const x = entrance.x < room.x ? 1 : entrance.x >= room.x + room.width ? -1 : 0;
  const y = entrance.y < room.y ? 1 : entrance.y >= room.y + room.height ? -1 : 0;
  if (Math.abs(x) + Math.abs(y) !== 1) return null;
  const hatch = {
    x: x > 0 ? room.x + room.width : x < 0 ? room.x - 1 : room.x + Math.floor(room.width / 2),
    y: y > 0 ? room.y + room.height : y < 0 ? room.y - 1 : room.y + Math.floor(room.height / 2),
  };
  const tile = tilePosition(hatch);
  const anchor = shipAnchorFor(ship);
  const center = sourceTileSize / 2;
  const gap = center + starterDroneSettings.clearance + 1;
  const at = rotateShipPoint(
    {
      x: tile.x - anchor.x + center + x * gap,
      y: tile.y - anchor.y + center + y * gap,
    },
    heading,
  );
  const forward = rotateShipPoint({ x, y }, heading);
  const position = { x: shipPosition.x + at.x, y: shipPosition.y + at.y };
  const exit = {
    x: position.x + forward.x * sourceTileSize,
    y: position.y + forward.y * sourceTileSize,
  };
  const space = { ship, shipPosition, heading, targets: [] };
  return evaTravelClear(space, [position, exit], 0, sourceTileSize, starterDroneSettings.clearance)
    ? { hatch, position }
    : null;
}
