import {
  buildShip,
  contains,
  type Fixture,
  type FloorTile,
  type HatchFacing,
  isWalkable,
  type Room,
  type Ship,
  tileKey,
} from '../sim/ship.ts';
import {
  miningRoomControls,
} from '../sim/shipGeometry.ts';
import {
  createWorld,
} from '../sim/world.ts';
import {
  expansionStations,
} from './expansionEquipment.ts';
import {
  restoredEquipment,
} from './restoredEquipment.ts';
import {
  instantiateRooms,
  type RoomPlacement,
  roomTemplates,
  type Station,
} from './roomTemplates.ts';
import {
  physicalRoomId,
  previousStarterBulkheads,
  previousStarterRooms,
  starterBulkheads,
  starterDeckDoorOffsets,
  starterDeckFixtures,
  starterDeckLocks,
  starterDeckRooms,
  starterDeckStations,
} from './starterDeck.ts';

export type { Station } from './roomTemplates.ts';
export { physicalRoomId } from './starterDeck.ts';

const deckRow = 6;
const cargoColumn = 12;

const placements = [
  { id: 'engine', x: 0, y: deckRow },
  { id: 'smelter', x: 6, y: deckRow },
  { id: 'storage', x: cargoColumn, y: deckRow },
  { id: 'workshop', x: 20, y: deckRow },
  { id: 'cockpit', x: 27, y: deckRow },
  { id: 'cabin', x: cargoColumn, y: -2 },
  { id: 'kitchen', x: cargoColumn, y: 12 },
] as const satisfies readonly RoomPlacement[];
const layout = instantiateRooms(placements);
export const rooms = layout.rooms;
const furniture = layout.furniture;

export const roomNames: Record<string, string> = {
  engine: 'Engine room',
  smelter: 'Smelter',
  storage: 'Cargo hold',
  workshop: 'Workstation',
  cockpit: 'Cockpit',
  cabin: 'Cabin',
  kitchen: 'Galley',
  'main-corridor': 'Main corridor',
  collection: 'Collection room',
  makerLab: 'Workshop',
  airlock: 'Airlock',
  robotBay: 'Robot bay',
  greenhouse: 'Greenhouse',
  researchLab: 'Research lab',
  probeBay: 'Mining probe bay',
};

const stationOrder: readonly Station['id'][] = [
  'bed',
  'ellie',
  'coffee',
  'desk',
  'constructionPc',
  'furnace',
  'coffin',
  'reactor',
  'pilotSeat',
  'sink',
  'garden',
  'bath',
  'bunk',
  'nightstand',
  'tools',
  'television',
  'armchair',
  'bookshelf',
  'stereo',
  'foodFridge',
  'foodCultivator',
  'diningTable',
  'diningChair',
  'childStool',
];
export const stations = stationOrder.map((id) => {
  const station = layout.stations.find((entry) => entry.id === id);
  if (!station) throw new Error('Missing station ' + id);
  return station;
});

export function stationsFor(ship?: Ship): readonly Station[] {
  if (ship?.starterDeck)
    return [
      ...starterDeckStations.map((station) => ({
        ...station,
        tiles: station.tiles.map((point) => starterPoint(ship.rooms, point)),
      })),
      ...expansionStations(ship),
      ...ship.fixtures.flatMap((fixture): Station[] =>
        fixture.machine
          ? [
            {
              id: fixture.id,
              name: fixture.machine.name,
              action: 'Inspect ' + fixture.machine.name,
              result: 'Working on ' + fixture.machine.name,
              tiles: [fixture.machine.approach],
              facing: fixture.machine.approach.y > fixture.y ? 'north' : 'south',
            },
          ]
          : []),
    ];
  return ship?.layoutId === 'home-v4' ? modularStations : stations;
}

export function stationFor(id: Fixture['id'], ship?: Ship): Station | undefined {
  if (id === 'miningCannon') {
    if (ship?.starterDeck) {
      const console = stationsFor(ship).find((station) => station.id === 'pilotSeat');
      if (!console) return undefined;
      return {
        ...console,
        id,
        name: 'Mining Cannons',
        action: 'Inspect mining cannons',
        result: 'Inspecting the bow mining cannons',
      };
    }
    const controls = ship && miningRoomControls(ship);
    if (!controls) return undefined;
    return {
      id,
      name: 'Mining Cannon',
      action: 'Inspect mining cannon',
      result: 'Inspecting the mining cannon',
      tiles: [controls.approach],
      facing: 'south',
    };
  }
  const key = id === 'console' ? 'pilotSeat' : id;
  return stationsFor(ship).find((item) => item.id === key);
}

export function createHome() {
  // All five main-deck rooms share a top and bottom line. Both residential
  // rooms share the cargo hold's side walls and central north/south hatches.
  const ship = buildShip(rooms, furniture, 1);
  for (const station of stations) {
    if (!station.tiles.some((point) => isWalkable(ship, point))) {
      throw new Error('Blocked interaction point: ' + station.id);
    }
  }
  const model = createWorld(ship, { x: 28, y: 9 });
  return {
    ...model,
    daughter: { id: 'ellie', name: 'Ellie', speed: 1.5, position: { x: 14, y: 14 } },
  };
}

export const modularRoomIds = [
  'storage',
  'smelter',
  'makerLab',
  'researchLab',
  'cabin',
  'workshop',
  'robotBay',
  'collection',
  'airlock',
  'probeBay',
  'greenhouse',
  'kitchen',
] as const;
export const starterRooms = ['cabin', 'kitchen', 'workshop'] as const;
const roomColumns = [6, 14, 25, 33, 44, 52] as const;
const crossColumns = [22, 41, 60] as const;
const spine: Room = { id: 'main-corridor', x: 6, y: 12, width: 56, height: 2 };
const endPlacements = [
  { id: 'engine', x: 0, y: 10 },
  { id: 'cockpit', x: 63, y: 10 },
] as const satisfies readonly RoomPlacement[];
function roomColumn(index: number): number {
  const column = roomColumns[index % roomColumns.length];
  if (column === undefined) throw new Error('Invalid modular room column');
  return column;
}

const modularPlacements = modularRoomIds.flatMap((id, index) => {
  const x = roomColumn(index);
  const y = index < 6 ? 4 : 15;
  if (!Object.hasOwn(roomTemplates, id)) return [];
  return [{ id: id as RoomPlacement['id'], x, y }];
});
const modularEquipment = instantiateRooms([...endPlacements, ...modularPlacements]);
const fullBridge: Room = { id: 'cockpit', x: 63, y: 4, width: 7, height: 18, roundedBow: true };
const bridgeTerminals: readonly Fixture[] = [
  { id: 'desk', x: 64, y: 6, width: 2, height: 2 },
  { id: 'constructionPc', x: 64, y: 18, width: 1, height: 2 },
];
const bridgeTerminalGoals = {
  desk: { x: 65, y: 8 },
  constructionPc: { x: 64, y: 20 },
} as const;
const modularSlots: Room[] = modularRoomIds.map((id, index) => ({
  id,
  x: roomColumn(index),
  y: index < 6 ? 4 : 15,
  width: 7,
  height: 7,
}));
const installedEquipment = restoredEquipment.map((definition) => {
  const room = modularSlots.find((entry) => entry.id === definition.roomId);
  if (!room) throw new Error('Missing restoration slot: ' + definition.roomId);
  const fixture: Fixture = {
    id: definition.id,
    x: room.x + definition.x,
    y: room.y + definition.y,
    width: definition.width,
    height: definition.height,
  };
  const station: Station = {
    id: definition.id,
    name: definition.name,
    action: 'Inspect ' + definition.name.toLowerCase(),
    result: 'Inspecting ' + definition.name.toLowerCase(),
    tiles: [{ x: room.x + definition.approachX, y: room.y + definition.approachY }],
    facing: definition.facing,
  };
  return { fixture, station };
});
const crossPassages: Room[] = crossColumns.flatMap((x, index) => [
  { id: `cross-n${index + 1}`, x, y: 4, width: 2, height: 7 },
  { id: `cross-s${index + 1}`, x, y: 15, width: 2, height: 7 },
]);
export const modularRooms = [
  ...modularEquipment.rooms.filter((room) => room.id === 'engine'),
  fullBridge,
  spine,
  ...modularSlots,
  ...crossPassages,
];
// Smaller second seat, distinct from the adult's pilot interaction target.
const childSeat: Fixture = { id: 'childPilotSeat', x: 67, y: 13, width: 1, height: 1 };
export const modularStations: readonly Station[] = [
  ...stationOrder.map((id) => {
    const station = modularEquipment.stations.find((entry) => entry.id === id);
    if (!station) throw new Error('Missing modular station ' + id);
    if (id === 'desk' || id === 'constructionPc')
      return { ...station, tiles: [bridgeTerminalGoals[id]] };
    return id === 'garden'
      ? {
        ...station,
        name: 'Tomato garden',
        action: 'Harvest tomato',
        result: 'Harvesting a tomato',
      }
      : station;
  }),
  ...installedEquipment.map((entry) => entry.station),
  {
    id: 'childPilotSeat',
    name: 'Ellie’s observation seat',
    action: 'Check observation seat',
    result: 'Looking into space',
    tiles: [{ x: 66, y: 13 }],
    facing: 'east',
  },
];

export type ExpansionPort = {
  id: string;
  roomId: string;
  tile: FloorTile;
  approach: FloorTile;
  facing: HatchFacing;
  undeveloped?: true;
};

export const hatchDirections = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
} as const satisfies Record<HatchFacing, FloorTile>;

function starterPorts(ship: Ship): ExpansionPort[] {
  const walls = new Set(ship.walls.map(tileKey));
  const definitions = ship.rooms.some((room) => room.id.startsWith('cross-'))
    ? starterBulkheads
    : previousStarterBulkheads;
  const bulkheads = definitions.flatMap(({ id, roomId, column, facing }): ExpansionPort[] => {
    const room = ship.rooms.find((entry) => entry.id === roomId);
    if (!room) return [];
    const x = room.x + column;
    const y = facing === 'north' ? room.y - 1 : room.y + room.height;
    const tile = { x, y };
    return walls.has(tileKey(tile))
      ? [
        {
          id,
          roomId,
          tile,
          approach: { x, y: y - hatchDirections[facing].y },
          facing,
          undeveloped: true,
        },
      ]
      : [];
  });
  const built = ship.rooms.flatMap((room) =>
    (room.corridor?.exits ?? []).flatMap((exit, index) =>
      walls.has(tileKey(exit.tile))
        ? [{ id: `port-${room.id}-${index}`, roomId: room.id, ...exit }]
        : []));
  return [...bulkheads, ...built];
}
export function expansionPorts(ship: Ship): readonly ExpansionPort[] {
  if (ship.layoutId !== 'home-v4') return [];
  if (ship.starterDeck) return starterPorts(ship);
  return ship.rooms
    .filter((room) => room.id.startsWith('cross-'))
    .flatMap((room) => {
      const north = room.id.startsWith('cross-n');
      const tile = { x: room.x, y: north ? room.y - 1 : room.y + room.height };
      if (!ship.walls.some((wall) => tileKey(wall) === tileKey(tile))) return [];
      return [
        {
          id: 'port-' + room.id,
          roomId: room.id,
          tile,
          approach: { x: room.x, y: tile.y + (north ? 1 : -1) },
          facing: north ? 'north' : 'south',
        },
      ];
    });
}

export function createModularHome(locked = true): ReturnType<typeof createHome> {
  const ship = buildShip(
    modularRooms,
    [
      ...modularEquipment.furniture.filter(
        (fixture) => fixture.id !== 'desk' && fixture.id !== 'constructionPc',
      ),
      ...bridgeTerminals,
      ...installedEquipment.map((entry) => entry.fixture),
      childSeat,
    ],
    1,
  );
  const start = modularStations.find((entry) => entry.id === 'pilotSeat')?.tiles[0];
  const daughter = modularStations.find((entry) => entry.id === 'ellie')?.tiles[0];
  if (!start || !daughter) throw new Error('Missing starting positions');
  for (const station of modularStations) {
    if (!station.tiles.some((point) => isWalkable(ship, point)))
      throw new Error('Blocked modular interaction point: ' + station.id);
  }
  const lockedRooms = new Set<string>(
    locked ? modularRoomIds.filter((id) => !(starterRooms as readonly string[]).includes(id)) : [],
  );
  for (const door of ship.doors)
    if (door.roomIds.some((id) => lockedRooms.has(id))) door.open = false;
  return {
    ...createWorld({ ...ship, lockedRooms }, start),
    daughter: { id: 'ellie', name: 'Ellie', speed: 1.5, position: { ...daughter } },
  };
}

export function createSelectedHome(): ReturnType<typeof createHome> {
  const legacy =
    (typeof location !== 'undefined' && location.hash === '#legacy') ||
    (typeof document !== 'undefined' && document.documentElement.dataset.layout === 'legacy');
  const starter =
    (typeof location !== 'undefined' &&
      new URLSearchParams(location.search).get('starter') === '1') ||
    (typeof document !== 'undefined' && document.documentElement.dataset.layout === 'starter');
  return legacy ? createHome() : starter ? createStarterHome() : createModularHome();
}

function starterPoint(rooms: readonly Room[], point: FloorTile): FloorTile {
  const source = starterDeckRooms.find((room) => contains(room, point));
  const target = rooms.find((room) => room.id === source?.id);
  return source && target
    ? { x: point.x + target.x - source.x, y: point.y + target.y - source.y }
    : point;
}

export function createStarterHome(
  locked = true,
  revision: 4 | 5 = 5,
): ReturnType<typeof createHome> {
  const rooms = revision === 4 ? previousStarterRooms : starterDeckRooms;
  const fixtures = starterDeckFixtures.map((fixture) => ({
    ...fixture,
    ...starterPoint(rooms, fixture),
  }));
  const ship = {
    ...buildShip(rooms, fixtures, 1, starterDeckDoorOffsets),
    starterDeck: true as const,
    starterRevision: revision,
  };
  const stations = stationsFor(ship);
  const start = stations.find((station) => station.id === 'pilotSeat')?.tiles[0];
  const daughter = stations.find((station) => station.id === 'ellie')?.tiles[0];
  if (!start || !daughter) throw new Error('Missing starter deck starting positions');
  for (const station of stations) {
    if (!station.tiles.some((point) => isWalkable(ship, point))) {
      throw new Error('Blocked starter deck interaction point: ' + station.id);
    }
  }
  const lockedRooms = new Set(locked ? starterDeckLocks : []);
  for (const door of ship.doors) {
    if (door.roomIds.some((id) => lockedRooms.has(id))) door.open = false;
  }
  return {
    ...createWorld({ ...ship, starterDeck: true, lockedRooms }, start),
    daughter: { id: 'ellie', name: 'Ellie', speed: 1.5, position: { ...daughter } },
  };
}

export function createHomeLike(ship: Ship): ReturnType<typeof createHome> {
  if (ship.starterDeck) return createStarterHome(true, ship.starterRevision);
  return ship.layoutId === 'home-v4' ? createModularHome() : createHome();
}

export function roomNameFor(ship: Ship, roomId: string): string {
  const physicalId = physicalRoomId(ship, roomId);
  if (ship.starterDeck) {
    if (physicalId === 'storage') return 'Cargo + Collection';
    if (physicalId === 'kitchen') return 'Greenhouse galley';
    if (physicalId === 'cabin') return 'Living quarters';
    if (physicalId === 'airlock') return 'EVA + Probe bay';
    if (physicalId === 'engine') return 'Engine bay';
  }
  return roomNames[physicalId] ?? physicalId;
}

export function homePoint(ship: Ship, roomId: string, point: FloorTile): FloorTile {
  if (ship.layoutId !== 'home-v4') return point;
  const original = rooms.find((room) => room.id === roomId);
  const target = ship.rooms.find((room) => room.id === roomId);
  if (!original || !target) throw new Error('Unknown room for activity: ' + roomId);
  return { x: point.x + target.x - original.x, y: point.y + target.y - original.y };
}
