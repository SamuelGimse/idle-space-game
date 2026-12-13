import {
  type Fixture,
  type FloorTile,
  type Room,
  type Ship,
} from '../sim/ship.ts';
import type {
  Station,
} from './roomTemplates.ts';

export const starterDeckRevision = 5;
export const starterRoomStations: Readonly<Record<string, readonly Station['id'][]>> = {
  engine: ['reactor', 'warpFuelTank'],
  kitchen: ['garden'],
  smelter: ['furnace'],
  makerLab: ['craftBench'],
  advancedWorkshop: ['craftBench'],
  airlock: ['probeCradle'],
  probeBay: ['probeCradle'],
  robotBay: ['bayRobotDock'],
  alienResearchLab: ['alienResearchBench'],
};
export const starterBulkheads = [
  { id: 'port-cross-n1', roomId: 'cross-n1', column: 0, facing: 'north' },
  { id: 'port-cross-n2', roomId: 'cross-n2', column: 0, facing: 'north' },
  { id: 'port-cross-s1', roomId: 'cross-s1', column: 0, facing: 'south' },
  { id: 'port-cross-s2', roomId: 'cross-s2', column: 0, facing: 'south' },
] as const;
// Revision 4 is retained only to validate and migrate existing expeditions.
export const previousStarterBulkheads = [
  { id: 'port-cross-n1', roomId: 'kitchen', column: 2, facing: 'north' },
  { id: 'port-cross-n2', roomId: 'cabin', column: 3, facing: 'north' },
  { id: 'port-cross-s1', roomId: 'smelter', column: 4, facing: 'south' },
  { id: 'port-cross-s2', roomId: 'makerLab', column: 3, facing: 'south' },
] as const;
const northRow = 11;
const southRow = northRow + 9;
export const starterDeckRooms = [
  { id: 'engine', x: 0, y: northRow, width: 5, height: 14 },
  { id: 'cockpit', x: 30, y: northRow, width: 7, height: 14, roundedBow: true },
  { id: 'main-corridor', x: 6, y: northRow + 6, width: 23, height: 2 },
  { id: 'storage', x: 6, y: northRow, width: 5, height: 5 },
  { id: 'kitchen', x: 15, y: northRow, width: 5, height: 5 },
  { id: 'cabin', x: 24, y: northRow, width: 5, height: 5 },
  { id: 'airlock', x: 6, y: southRow, width: 5, height: 5 },
  { id: 'smelter', x: 15, y: southRow, width: 5, height: 5 },
  { id: 'makerLab', x: 24, y: southRow, width: 5, height: 5 },
  { id: 'cross-n1', x: 12, y: northRow, width: 2, height: 5 },
  { id: 'cross-n2', x: 21, y: northRow, width: 2, height: 5 },
  { id: 'cross-s1', x: 12, y: southRow, width: 2, height: 5 },
  { id: 'cross-s2', x: 21, y: southRow, width: 2, height: 5 },
] as const satisfies readonly Room[];

export const previousStarterRooms: readonly Room[] = starterDeckRooms
  .filter((room) => !room.id.startsWith('cross-'))
  .map((room) => ({
    ...room,
    x:
      room.x -
      (['cabin', 'makerLab', 'cockpit'].includes(room.id)
        ? 6
        : ['kitchen', 'smelter'].includes(room.id)
          ? 3
          : 0),
    width: room.id === 'main-corridor' ? 17 : room.width,
  }));

export const starterDeckLocks: readonly string[] = [
  'storage',
  'collection',
  'smelter',
  'sheetPress',
  'rodMachine',
  'makerLab',
  'researchLab',
  'probeBay',
];

const sharedRooms: ReadonlyMap<string, string> = new Map([
  ['collection', 'storage'],
  ['greenhouse', 'kitchen'],
  ['workshop', 'makerLab'],
  ['researchLab', 'makerLab'],
  ['probeBay', 'airlock'],
]);

export function physicalRoomId(ship: Ship, roomId: string): string {
  return ship.starterDeck ? (sharedRooms.get(roomId) ?? roomId) : roomId;
}

export const starterDeckDoorOffsets = {
  [JSON.stringify(['storage', 'main-corridor'])]: 9,
  [JSON.stringify(['main-corridor', 'airlock'])]: 7,
};

type DeckRoom = (typeof starterDeckRooms)[number]['id'];
type StationId = Station['id'];
type Facing = Station['facing'];

function position(roomId: DeckRoom, x: number, y: number): FloorTile {
  const room = starterDeckRooms.find((entry) => entry.id === roomId);
  if (!room) throw new Error('Unknown starter deck room: ' + roomId);
  return { x: room.x + x, y: room.y + y };
}

function fixture(
  room: DeckRoom,
  id: StationId,
  x: number,
  y: number,
  width = 1,
  height = 1,
): Fixture {
  return { id, ...position(room, x, y), width, height };
}

export const starterDeckFixtures: readonly Fixture[] = [
  fixture('engine', 'reactor', 1, 5, 3, 3),
  fixture('engine', 'batteryBank', 1, 1, 2, 2),
  fixture('engine', 'warpFuelTank', 1, 10, 2, 2),
  { ...fixture('engine', 'humanoidDock', 4, 0), walkable: true },
  fixture('cockpit', 'desk', 0, 0, 2, 2),
  fixture('cockpit', 'constructionPc', 0, 12, 2, 2),
  fixture('cockpit', 'console', 5, 4, 1, 6),
  fixture('cockpit', 'pilotSeat', 4, 5, 1, 2),
  fixture('cockpit', 'childPilotSeat', 4, 9),
  fixture('cockpit', 'chest', 0, 3),
  fixture('cockpit', 'locker', 0, 10),
  fixture('storage', 'coffin', 1, 2, 2, 2),
  fixture('storage', 'collectorIntake', 3, 0, 2, 1),
  fixture('storage', 'robotDock', 4, 2),
  fixture('storage', 'robotDockTwo', 4, 3),
  fixture('kitchen', 'garden', 0, 1, 2, 3),
  { ...fixture('kitchen', 'stereo', 4, 0), walkable: true },
  fixture('kitchen', 'foodFridge', 4, 1),
  fixture('kitchen', 'sink', 4, 2),
  fixture('kitchen', 'foodCultivator', 4, 3, 1, 2),
  fixture('cabin', 'bed', 0, 0, 2, 2),
  fixture('cabin', 'bunk', 0, 4, 2, 1),
  fixture('cabin', 'armchair', 4, 1, 1, 2),
  fixture('cabin', 'nightstand', 0, 2),
  fixture('cabin', 'diningTable', 2, 0),
  fixture('cabin', 'television', 2, 1),
  fixture('airlock', 'evaLocker', 0, 1),
  fixture('airlock', 'probeCradle', 2, 1, 2, 3),
  fixture('smelter', 'furnace', 0, 2, 3, 3),
  fixture('smelter', 'sheetPress', 0, 0, 2, 2),
  fixture('smelter', 'rodMachine', 3, 3, 1, 2),
  fixture('makerLab', 'makerBench', 0, 1, 2, 2),
  fixture('makerLab', 'labBench', 0, 3, 2, 2),
  fixture('makerLab', 'craftBench', 4, 2, 1, 2),
  fixture('makerLab', 'tools', 4, 4),
];

function station(
  room: DeckRoom,
  id: StationId,
  x: number,
  y: number,
  facing: Facing,
  name: string,
  action = 'Inspect ' + name.toLowerCase(),
  result = 'Inspecting ' + name.toLowerCase(),
): Station {
  return { id, tiles: [position(room, x, y)], facing, name, action, result };
}

export const starterDeckStations: readonly Station[] = [
  station('engine', 'reactor', 4, 6, 'west', 'Drive reactor'),
  station('engine', 'batteryBank', 3, 2, 'west', 'Battery bank'),
  station('engine', 'warpFuelTank', 3, 11, 'west', 'Warp fuel reserve'),
  station('engine', 'humanoidDock', 4, 1, 'north', 'Humanoid bot'),
  station('cockpit', 'desk', 2, 1, 'west', 'Work PC', 'Use computer', 'Checking systems'),
  station('cockpit', 'constructionPc', 2, 12, 'west', 'Construction PC'),
  station('cockpit', 'pilotSeat', 3, 5, 'east', 'Pilot seat', 'Take watch', 'On watch'),
  station('cockpit', 'childPilotSeat', 3, 9, 'east', 'Ellie’s observation seat'),
  station('storage', 'coffin', 3, 3, 'west', 'Black Hole Storage Coffin'),
  station('storage', 'collectorIntake', 3, 1, 'north', 'Magnetic collector'),
  station('storage', 'robotDock', 3, 2, 'east', 'Charging dock'),
  station('storage', 'robotDockTwo', 4, 4, 'north', 'Charging dock 2'),
  station('kitchen', 'ellie', 2, 2, 'west', 'Ellie', 'Join Ellie', 'With Ellie'),
  station(
    'kitchen',
    'garden',
    2,
    1,
    'west',
    'Tomato garden',
    'Harvest tomato',
    'Harvesting a tomato',
  ),
  station('kitchen', 'stereo', 3, 0, 'east', 'Radio', 'Check the radio', 'Listening to the radio'),
  station('kitchen', 'foodFridge', 3, 1, 'east', 'Refrigerator'),
  station('kitchen', 'sink', 3, 2, 'east', 'Galley counter', 'Wash up', 'Washing up'),
  station('kitchen', 'coffee', 3, 2, 'east', 'Coffee machine', 'Brew coffee', 'Coffee break'),
  station('kitchen', 'foodCultivator', 3, 3, 'east', 'Cultured Food Machine'),
  station('cabin', 'bed', 1, 2, 'north', 'Bed', 'Rest', 'Resting'),
  station('cabin', 'bunk', 1, 3, 'south', 'Ellie’s bunk', 'Tuck in blanket', 'Folding the blanket'),
  station('cabin', 'nightstand', 1, 2, 'west', 'Nightstand', 'Read', 'Reading'),
  station('cabin', 'armchair', 3, 2, 'east', 'Sofa', 'Relax in the cabin', 'Relaxing by the sofa'),
  station('cabin', 'television', 3, 1, 'west', 'Television', 'Watch TV', 'Watching television'),
  station(
    'cabin',
    'bookshelf',
    1,
    2,
    'west',
    'Books and toys',
    'Read a book',
    'Browsing the books',
  ),
  station(
    'cabin',
    'diningTable',
    3,
    0,
    'west',
    'Lounge table',
    'Set the table',
    'Setting the table',
  ),
  station('cabin', 'diningChair', 3, 1, 'west', 'Dining seat', 'Eat a meal', 'Eating'),
  station('cabin', 'childStool', 2, 2, 'north', 'Ellie’s seat'),
  station('airlock', 'evaLocker', 1, 1, 'west', 'EVA suit station'),
  station('airlock', 'probeCradle', 3, 0, 'south', 'Probe launch cradle'),
  station('smelter', 'furnace', 3, 2, 'west', 'Smelter', 'Check furnace', 'Inspecting the furnace'),
  station('smelter', 'sheetPress', 2, 1, 'west', 'Sheet metal press'),
  station('smelter', 'rodMachine', 4, 3, 'west', 'Metal rod machine'),
  station('makerLab', 'makerBench', 2, 1, 'west', 'Fabricator'),
  station('makerLab', 'labBench', 2, 3, 'west', 'Research station'),
  station('makerLab', 'craftBench', 3, 2, 'east', 'Workbench'),
  station('makerLab', 'tools', 3, 4, 'east', 'Tool rack', 'Sort tools', 'Sorting tools'),
];
