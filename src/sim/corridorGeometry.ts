import {
  expansionPorts,
  hatchDirections,
  stationsFor,
} from '../content/home.ts';
import {
  type BlueprintPlacement,
  validPlacement,
} from './blueprintPlacement.ts';
import {
  shortestRoute,
} from './path.ts';
import {
  type Door,
  type FloorTile,
  isWalkable,
  type Rectangle,
  type Room,
  type Ship,
  shipIndex,
  tileKey,
  tilesIn,
} from './ship.ts';
import {
  solarPositionFor,
  sourceTileSize,
  tilePosition,
} from './shipGeometry.ts';

export type CorridorKind = 'straight' | 'corner' | 'tee' | 'cross';
export type CorridorSide = 'north' | 'east' | 'south' | 'west';
type Orientation = Pick<BlueprintPlacement, 'rotation' | 'mirrored'>;

export type HatchCorridorBlueprint = Orientation & {
  readonly id: string;
  readonly portId: string;
  readonly kind: CorridorKind;
  readonly lane: 0 | 1;
};

export type CorridorConnector = {
  readonly side: CorridorSide;
  readonly tiles: readonly FloorTile[];
};

export type CorridorShape = {
  readonly floor: readonly FloorTile[];
  readonly walls: readonly FloorTile[];
  readonly connectors: readonly CorridorConnector[];
};

export type HatchCorridorPlan = CorridorShape & {
  readonly blueprint: HatchCorridorBlueprint;
  readonly origin: FloorTile;
  readonly door: Door;
  readonly approach: FloorTile;
  readonly entry: FloorTile;
  // Route-only projection. Do not use as persistent construction geometry yet.
  readonly routePreview: Ship;
};

const size = 6;
const sides: readonly CorridorSide[] = ['north', 'east', 'south', 'west'];
const baseSides: Readonly<Record<CorridorKind, readonly CorridorSide[]>> = {
  straight: ['north', 'south'],
  corner: ['north', 'east'],
  tee: ['north', 'east', 'south'],
  cross: sides,
};
const neighbors = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
] as const;

function transformSide(side: CorridorSide, orientation: Orientation): CorridorSide {
  const mirrored =
    orientation.mirrored && side === 'east'
      ? 'west'
      : orientation.mirrored && side === 'west'
        ? 'east'
        : side;
  const rotated = sides[(sides.indexOf(mirrored) + orientation.rotation / 90) % sides.length];
  if (!rotated) throw new Error('Invalid corridor orientation');
  return rotated;
}

function edge(side: CorridorSide, point: FloorTile): boolean {
  if (side === 'north') return point.y === 0;
  if (side === 'east') return point.x === size - 1;
  if (side === 'south') return point.y === size - 1;
  return point.x === 0;
}

function isLane(value: number): boolean {
  return value === 2 || value === 3;
}

function translate(point: FloorTile, origin: FloorTile): FloorTile {
  return { x: point.x + origin.x, y: point.y + origin.y };
}

/** The reviewed draft catalog footprint: a two-tile spine and two-tile arms. */
export function corridorShape(kind: CorridorKind, orientation: Orientation): CorridorShape | null {
  if (
    !Object.hasOwn(baseSides, kind) ||
    ![0, 90, 180, 270].includes(orientation.rotation) ||
    typeof orientation.mirrored !== 'boolean'
  ) {
    return null;
  }
  const active = new Set(baseSides[kind].map((side) => transformSide(side, orientation)));
  const cells = tilesIn({ x: 0, y: 0, width: size, height: size });
  const floor = cells.filter(({ x, y }) => {
    const middleX = isLane(x);
    const middleY = isLane(y);
    return (
      (middleX && middleY) ||
      (middleX && y < 2 && active.has('north')) ||
      (middleX && y > 3 && active.has('south')) ||
      (middleY && x < 2 && active.has('west')) ||
      (middleY && x > 3 && active.has('east'))
    );
  });
  const keys = new Set(floor.map(tileKey));
  const walls = cells.filter(
    (point) =>
      !keys.has(tileKey(point)) &&
      neighbors.some((direction) => keys.has(tileKey(translate(point, direction)))),
  );
  const connectors = sides
    .filter((side) => active.has(side))
    .map((side) => ({ side, tiles: floor.filter((point) => edge(side, point)) }));
  return { floor, walls, connectors };
}

export function corridorTileBounds(point: FloorTile): Rectangle {
  return { ...tilePosition(point), width: sourceTileSize, height: sourceTileSize };
}

function intersects(first: Rectangle, second: Rectangle): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

const footprintCache = new WeakMap<
  Ship,
  { index: ReturnType<typeof shipIndex>; walls: Ship['walls']; occupied: Set<string> }
>();
function clearFootprint(
  ship: Ship,
  cells: readonly FloorTile[],
  protectedTiles: readonly FloorTile[],
): boolean {
  const index = shipIndex(ship);
  let cached = footprintCache.get(ship);
  if (!cached || cached.index !== index || cached.walls !== ship.walls) {
    cached = {
      index,
      walls: ship.walls,
      occupied: new Set(
        [
          ...ship.floorTiles,
          ...ship.walls,
          ...ship.doors.flatMap((door) => door.tiles),
          ...ship.fixtures.flatMap(tilesIn),
        ].map(tileKey),
      ),
    };
    footprintCache.set(ship, cached);
  }
  const occupied = cached.occupied;
  const protectedKeys = new Set(protectedTiles.map(tileKey));
  // Same existing solar-wing envelope as constructionLayout.
  const panel = solarPositionFor(ship);
  const solar = {
    x: panel.x - 2,
    y: panel.y,
    width: 164,
    height: 61,
  };
  return cells.every(
    (point) =>
      !occupied.has(tileKey(point)) &&
      !protectedKeys.has(tileKey(point)) &&
      !intersects(corridorTileBounds(point), solar),
  );
}

/**
 * Isolated construction proposal attached to an existing one-tile expansion port.
 * The original wall threshold stays one tile wide; both lanes begin outside it.
 * Other connectors are reserved for future connections, not open EVA exits.
 */
export function planHatchCorridor(
  ship: Ship,
  blueprint: HatchCorridorBlueprint,
  protectedTiles: readonly FloorTile[] = [],
): HatchCorridorPlan | null {
  const port = expansionPorts(ship).find((entry) => entry.id === blueprint.portId);
  if (
    !port ||
    typeof blueprint.id !== 'string' ||
    blueprint.id.trim().length === 0 ||
    (blueprint.lane !== 0 && blueprint.lane !== 1) ||
    !validPlacement(
      { ...port.tile, rotation: blueprint.rotation, mirrored: blueprint.mirrored },
      ship.starterDeck,
    ) ||
    !isWalkable(ship, port.approach) ||
    isWalkable(ship, port.tile)
  ) {
    return null;
  }
  const roomId = 'module-' + blueprint.id;
  if (ship.rooms.some((room) => room.id === roomId)) return null;
  const shape = corridorShape(blueprint.kind, blueprint);
  if (!shape) return null;
  const incoming = { north: 'south', south: 'north', west: 'east', east: 'west' } as const;
  const mouth = shape.connectors.find((connector) => connector.side === incoming[port.facing]);
  const localEntry = mouth?.tiles[blueprint.lane];
  if (!localEntry) return null;
  const direction = hatchDirections[port.facing];
  const entry = { x: port.tile.x + direction.x, y: port.tile.y + direction.y };
  const origin = { x: entry.x - localEntry.x, y: entry.y - localEntry.y };
  const floor = shape.floor.map((point) => translate(point, origin));
  const walls = shape.walls.map((point) => translate(point, origin));
  const connectors = shape.connectors.map((connector) => ({
    side: connector.side,
    tiles: connector.tiles.map((point) => translate(point, origin)),
  }));
  const stationTiles = stationsFor(ship).flatMap((station) => station.tiles);
  if (!clearFootprint(ship, [...floor, ...walls], [...stationTiles, ...protectedTiles])) {
    return null;
  }

  const roomIds: [string, string] =
    direction.x + direction.y < 0 ? [roomId, port.roomId] : [port.roomId, roomId];
  const door: Door = {
    id: JSON.stringify(roomIds),
    roomIds,
    tiles: [{ ...port.tile }],
    open: true,
  };
  if (ship.doors.some((existing) => existing.id === door.id)) return null;
  const room: Room = { ...origin, id: roomId, width: size, height: size };
  // Room is a bounding box only; the explicit tile union controls route/collision
  // preview. Existing rectangle-only persistence and hull rendering must not
  // consume this projection until nonrectangular modules are integrated.
  const routePreview: Ship = {
    ...ship,
    rooms: [...ship.rooms, room],
    floorTiles: [...ship.floorTiles, ...floor],
    walls: [...ship.walls.filter((point) => tileKey(point) !== tileKey(port.tile)), ...walls],
    doors: [...ship.doors.map((existing) => ({ ...existing })), door],
    ...(ship.lockedRooms ? { lockedRooms: new Set(ship.lockedRooms) } : {}),
  };
  if (
    floor.some((point) => !shortestRoute(routePreview, port.approach, new Set([tileKey(point)])))
  ) {
    return null;
  }
  return {
    blueprint: { ...blueprint },
    origin,
    door,
    approach: { ...port.approach },
    entry,
    floor,
    walls,
    connectors,
    routePreview,
  };
}
