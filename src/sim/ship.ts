// The origin of a room is the top-left interior tile. The hull lies outside it.
export type FloorTile = {
  readonly x: number;
  readonly y: number;
};

export type Rectangle = FloorTile & {
  readonly width: number;
  readonly height: number;
};

export type HatchFacing = 'north' | 'east' | 'south' | 'west';

export type CorridorExit = {
  readonly facing: HatchFacing;
  readonly tile: FloorTile;
  readonly approach: FloorTile;
};

export type Room = Rectangle & {
  readonly id: string;
  readonly moduleKind?:
    | 'advancedWorkshop'
    | 'robotBay'
    | 'probeBay'
    | 'droneDock'
    | 'alienResearchLab'
    | import('../content/industryRooms.ts').IndustryRoomKind;
  readonly roundedBow?: true;
  readonly corridor?: {
    readonly floor: readonly FloorTile[];
    readonly walls: readonly FloorTile[];
    readonly attachment: Door;
    readonly exits?: readonly CorridorExit[];
    readonly connections?: readonly Door[];
  };
};

export type Fixture = Rectangle & {
  /** Wall-mounted equipment can be interacted with without obstructing the floor. */
  readonly walkable?: true;
  readonly machine?: {
    readonly name: string;
    readonly approach: FloorTile;
    readonly installed: boolean;
    readonly level: number;
    readonly health: number;
    readonly enabled?: boolean;
    readonly pipeRoute?: readonly FloorTile[];
    readonly exhibit?: {
      kind: string;
      name: string;
      appearance: number;
      rarity: string;
      definitionId?: string;
    };
  };
  readonly id:
    | 'bed'
    | 'nightstand'
    | 'bath'
    | 'desk'
    | 'constructionPc'
    | 'garden'
    | 'furnace'
    | 'pilotSeat'
    | 'reactor'
    | 'coffin'
    | 'ellie'
    | 'coffee'
    | 'sink'
    | 'console'
    | 'locker'
    | 'chest'
    | 'bunk'
    | 'tools'
    | 'television'
    | 'armchair'
    | 'bookshelf'
    | 'stereo'
    | 'foodFridge'
    | 'foodCultivator'
    | 'diningTable'
    | 'diningChair'
    | 'childStool'
    | 'childPilotSeat'
    | 'collectorIntake'
    | 'miningCannon'
    | 'makerBench'
    | 'craftBench'
    | 'evaLocker'
    | 'robotDock'
    | 'greenhouseBed'
    | 'labBench'
    | 'probeCradle'
    | 'toilet'
    | 'batteryBank'
    | 'warpFuelTank'
    | 'robotDockTwo'
    | 'sheetPress'
    | 'rodMachine'
    | 'advancedWorkbench'
    | 'bayRobotDock'
    | 'advancedProbeCradle'
    | 'droneDock'
    | 'alienResearchBench'
    | 'humanoidDock'
    | `module-machine:${string}`
    | `machine:${string}`;
};

export type Door = {
  readonly id: string;
  readonly roomIds: readonly [string, string];
  readonly tiles: readonly FloorTile[];
  open: boolean;
  readonly passage?: boolean;
};

export type Ship = {
  readonly rooms: readonly Room[];
  readonly fixtures: readonly Fixture[];
  readonly floorTiles: readonly FloorTile[];
  readonly walls: readonly FloorTile[];
  readonly doors: readonly Door[];
  readonly layoutId?: 'home-v4';
  readonly starterDeck?: true;
  readonly starterRevision?: 4 | 5;
  readonly lockedRooms?: Set<string>;
  readonly exteriorEquipment?: readonly (Rectangle & {
    readonly id: string;
    readonly kind: string;
    readonly side: HatchFacing;
    readonly installed?: boolean;
    readonly enabled?: boolean;
    readonly level?: number;
    readonly health?: number;
  })[];
};

export function tileKey(tile: FloorTile): string {
  return `${tile.x},${tile.y}`;
}

/** Shared source-pixel envelope of the full-beam east-facing bridge. */
export function roundedBowRight(room: Room, row: number): number {
  const height = room.height * 16;
  const distance = Math.min(row + 16.5, height + 15.5 - row);
  const curve = Math.max(0, Math.min(1, 1 - distance / 64));
  return room.width * 16 + 16 - Math.ceil(48 * (1 - Math.sqrt(1 - curve * curve)));
}

export function roundedBowFloorWidth(room: Room, row: number): number {
  if (row < 0 || row >= room.height) return 0;
  if (!room.roundedBow) return room.width;
  const edge = Math.min(roundedBowRight(room, row * 16), roundedBowRight(room, row * 16 + 15));
  return Math.max(0, Math.min(room.width, Math.floor((edge - 16) / 16)));
}

export function contains(bounds: Rectangle, tile: FloorTile): boolean {
  const corridor = (bounds as Room).corridor;
  return (
    (!corridor ||
      corridor.floor.some(
        (point) => point.x === Math.floor(tile.x) && point.y === Math.floor(tile.y),
      )) &&
    tile.x >= bounds.x &&
    tile.x < bounds.x + bounds.width &&
    tile.y >= bounds.y &&
    tile.y < bounds.y + bounds.height &&
    (!('roundedBow' in bounds) ||
      bounds.roundedBow !== true ||
      tile.x < bounds.x + roundedBowFloorWidth(bounds as Room, Math.floor(tile.y - bounds.y)))
  );
}

export function tilesIn(bounds: Rectangle): FloorTile[] {
  return Array.from({ length: bounds.width * bounds.height }, (_, index) => ({
    x: bounds.x + (index % bounds.width),
    y: bounds.y + Math.floor(index / bounds.width),
  })).filter((point) => contains(bounds, point));
}

function checkRoom(room: Room, others: readonly Room[]) {
  const { id, x, y, width, height } = room;
  const validSize = width > 0 && height > 0 && [x, y, width, height].every(Number.isSafeInteger);
  if (!validSize || !id || others.some((other) => other.id === id)) {
    throw new Error(`Invalid room: ${id}`);
  }
  const touchesFloor = others.some(
    (other) =>
      x <= other.x + other.width &&
      y <= other.y + other.height &&
      other.x <= x + width &&
      other.y <= y + height,
  );
  if (touchesFloor) {
    throw new Error(`Room ${id} overlaps a floor or leaves no space for a wall`);
  }
}

function wallTiles(room: Room): readonly FloorTile[] {
  if (room.corridor) return room.corridor.walls;
  const border = {
    x: room.x - 1,
    y: room.y - 1,
    width: room.width + 2,
    height: room.height + 2,
  };
  return tilesIn(border).filter((tile) => {
    if (contains(room, tile)) return false;
    if (!room.roundedBow) return true;
    return [-1, 0, 1].some((dy) =>
      [-1, 0, 1].some((dx) => contains(room, { x: tile.x + dx, y: tile.y + dy })));
  });
}

function sharedDoor(
  first: Room,
  second: Room,
  doorWidth: number,
  doorOffsets: Readonly<Record<string, number>>,
): Door | undefined {
  const left = first.x < second.x ? first : second;
  const right = left === first ? second : first;
  const top = first.y < second.y ? first : second;
  const bottom = top === first ? second : first;
  const vertical = left.x + left.width + 1 === right.x;

  if (!vertical && top.y + top.height + 1 !== bottom.y) {
    return undefined;
  }

  const start = vertical ? bottom.y : right.x;
  const end = vertical
    ? Math.min(top.y + top.height, bottom.y + bottom.height)
    : Math.min(left.x + left.width, right.x + right.width);
  if (end - start < doorWidth) {
    return undefined;
  }

  const roomIds: [string, string] = vertical ? [left.id, right.id] : [top.id, bottom.id];
  const id = JSON.stringify(roomIds);
  const offset = doorOffsets[id] ?? start + Math.floor((end - start - doorWidth) / 2);
  if (!Number.isSafeInteger(offset) || offset < start || offset + doorWidth > end) {
    throw new Error('Door offset outside shared wall: ' + id);
  }
  const tiles = Array.from({ length: doorWidth }, (_, index) =>
    vertical ? { x: right.x - 1, y: offset + index } : { x: offset + index, y: bottom.y - 1 });
  return { id, roomIds, tiles, open: true };
}

function checkFixtures(rooms: readonly Room[], fixtures: readonly Fixture[]) {
  const used = new Set<string>();
  for (const item of fixtures) {
    if (
      ![item.x, item.y, item.width, item.height].every(Number.isSafeInteger) ||
      item.width < 1 ||
      item.height < 1
    ) {
      throw new Error('Invalid fixture size or position');
    }
    if (!rooms.some((room) => tilesIn(item).every((point) => contains(room, point)))) {
      throw new Error('Fixture must fit within one room');
    }
    for (const tile of tilesIn(item)) {
      const key = tileKey(tile);
      if (used.has(key)) {
        throw new Error('Fixtures overlap');
      }
      used.add(key);
    }
  }
}

export function buildShip(
  layout: readonly Room[],
  equipment: readonly Fixture[] = [],
  doorWidth: 1 | 2 | 3 = 3,
  doorOffsets: Readonly<Record<string, number>> = {},
  allowedDoors?: ReadonlySet<string>,
): Ship {
  const rooms: Room[] = [];
  const walls = new Map<string, FloorTile>();
  const doors: Door[] = [];
  for (const room of layout) {
    checkRoom(room, rooms);
    for (const tile of wallTiles(room)) {
      walls.set(tileKey(tile), tile);
    }
    for (const neighbor of rooms) {
      if (neighbor.corridor || room.corridor) continue;
      const modular = layout.some((entry) => entry.id === 'main-corridor');
      const pair = [neighbor.id, room.id];
      const cross = pair.some((id) => id.startsWith('cross-'));
      const spine = pair.includes('main-corridor');
      const addedModule = pair.some((id) => id.startsWith('module-'));
      // Existing rooms only connect to the spine. Expansion connects at a cross-passage end.
      if (modular && !spine && !addedModule) continue;
      const door = sharedDoor(
        neighbor,
        room,
        modular && spine && (cross || pair.includes('engine') || pair.includes('cockpit'))
          ? 2
          : doorWidth,
        doorOffsets,
      );
      if (door && (!allowedDoors || allowedDoors.has(door.id))) {
        const passage =
          modular && spine && (cross || pair.includes('engine') || pair.includes('cockpit'));
        doors.push(passage ? { ...door, passage: true } : door);
      }
    }
    rooms.push({ ...room });
  }

  for (const room of rooms) {
    if (!room.corridor) continue;
    for (const attachment of [room.corridor.attachment, ...(room.corridor.connections ?? [])]) {
      if (
        !attachment.roomIds.includes(room.id) ||
        !attachment.roomIds.every((id) => rooms.some((entry) => entry.id === id)) ||
        attachment.tiles.length !== 1 ||
        attachment.tiles.some((point) => !walls.has(tileKey(point))) ||
        doors.some(
          (door) =>
            door.id === attachment.id ||
            door.tiles.some((point) =>
              attachment.tiles.some((tile) => tileKey(tile) === tileKey(point))),
        )
      )
        throw new Error('Invalid corridor attachment: ' + room.id);
      doors.push({ ...attachment });
    }
  }

  for (const door of doors) {
    for (const tile of door.tiles) {
      walls.delete(tileKey(tile));
    }
  }

  checkFixtures(rooms, equipment);
  const fixtures = equipment.map((item) => ({ ...item }));
  return {
    rooms,
    fixtures,
    floorTiles: rooms.flatMap(tilesIn),
    walls: [...walls.values()],
    doors,
    ...(layout.some((room) => room.id === 'main-corridor') ? { layoutId: 'home-v4' as const } : {}),
  };
}

type ShipIndex = {
  readonly geometry: readonly FloorTile[];
  readonly fixtures: Ship['fixtures'];
  readonly doorList: Ship['doors'];
  readonly floor: ReadonlySet<string>;
  readonly occupied: ReadonlySet<string>;
  readonly doors: ReadonlyMap<string, Door>;
};

// Geometry is immutable for a ship instance. Rebuilding the layout creates a new index.
// Door state remains live, so opening a hatch never requires rebuilding the index.
const indices = new WeakMap<Ship, ShipIndex>();

export function shipIndex(ship: Ship): ShipIndex {
  const cached = indices.get(ship);
  if (
    cached?.geometry === ship.floorTiles &&
    cached.fixtures === ship.fixtures &&
    cached.doorList === ship.doors
  ) {
    return cached;
  }
  const doors = new Map<string, Door>();
  for (const door of ship.doors) {
    for (const tile of door.tiles) doors.set(tileKey(tile), door);
  }
  const index = {
    geometry: ship.floorTiles,
    fixtures: ship.fixtures,
    doorList: ship.doors,
    floor: new Set(ship.floorTiles.map(tileKey)),
    occupied: new Set(
      ship.fixtures
        .filter((fixture) => !fixture.walkable)
        .flatMap(tilesIn)
        .map(tileKey),
    ),
    doors,
  };
  indices.set(ship, index);
  return index;
}

export function isWalkable(ship: Ship, point: FloorTile, restorationRoom?: string | null): boolean {
  if (!Number.isInteger(point.x) || !Number.isInteger(point.y)) return false;
  const index = shipIndex(ship);
  const key = tileKey(point);
  const door = index.doors.get(key);
  if (ship.lockedRooms?.size) {
    if (
      ship.rooms.some(
        (room) =>
          room.id !== restorationRoom && ship.lockedRooms?.has(room.id) && contains(room, point),
      )
    )
      return false;
    if (
      door?.roomIds.some(
        (id) => ship.lockedRooms?.has(id) && (id !== restorationRoom || !door.open),
      )
    )
      return false;
  }
  return !index.occupied.has(key) && (index.floor.has(key) || door?.open === true);
}
