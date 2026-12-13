import type {
  Fixture,
  FloorTile,
  Room,
  Ship,
} from '../sim/ship.ts';
import {
  industryRooms,
  isIndustryRoomKind,
} from './industryRooms.ts';
import type {
  Station,
} from './roomTemplates.ts';

export type ExpansionRoomKind = NonNullable<Room['moduleKind']>;

export const expansionModuleNames = {
  ...(Object.fromEntries(
    Object.entries(industryRooms).map(([id, room]) => [id, room.name]),
  ) as Record<keyof typeof industryRooms, string>),
  advancedWorkshop: 'Advanced Workshop',
  robotBay: 'Robot Bay',
  probeBay: 'Probe Bay',
  droneDock: 'Drone Dock',
  alienResearchLab: 'Alien Research Lab',
} as const satisfies Record<ExpansionRoomKind, string>;

export function isExpansionRoomKind(kind: string): kind is ExpansionRoomKind {
  return Object.hasOwn(expansionModuleNames, kind);
}

type ModuleEquipment = {
  readonly fixture: Fixture;
  readonly point: FloorTile;
  readonly name: string;
  readonly facing: Station['facing'];
};

const equipment = {
  alienResearchLab: {
    fixture: { id: 'alienResearchBench', x: 1, y: 1, width: 3, height: 2 },
    point: { x: 2, y: 3 },
    name: 'Alien Research Lab',
    facing: 'north',
  },
  advancedWorkshop: {
    fixture: { id: 'advancedWorkbench', x: 1, y: 3, width: 3, height: 1 },
    point: { x: 2, y: 2 },
    name: 'Advanced workbench',
    facing: 'south',
  },
  robotBay: {
    fixture: { id: 'bayRobotDock', x: 3, y: 2, width: 1, height: 2 },
    point: { x: 2, y: 2 },
    name: 'Robot service dock',
    facing: 'east',
  },
  probeBay: {
    fixture: { id: 'advancedProbeCradle', x: 1, y: 1, width: 3, height: 3 },
    point: { x: 2, y: 0 },
    name: 'Advanced probe cradle',
    facing: 'south',
  },
  droneDock: {
    fixture: { id: 'droneDock', x: 2, y: 1, width: 2, height: 2 },
    point: { x: 2, y: 3 },
    name: 'Drone Dock',
    facing: 'north',
  },
} as const satisfies Record<
  'advancedWorkshop' | 'robotBay' | 'probeBay' | 'droneDock' | 'alienResearchLab',
  ModuleEquipment
>;

export function expansionEquipment(
  room: Room,
  ship?: Ship,
): { fixture: Fixture; station: Station } | null {
  if (!room.moduleKind || isIndustryRoomKind(room.moduleKind)) return null;
  const { fixture, point, name, facing } = equipment[room.moduleKind];
  const first = ship?.rooms.find((entry) => entry.moduleKind === room.moduleKind);
  const duplicate = !!first && first.id !== room.id;
  const id: Fixture['id'] = duplicate ? `module-machine:${room.id}` : fixture.id;
  const approach = { x: room.x + point.x, y: room.y + point.y };
  return {
    fixture: {
      ...fixture,
      id,
      x: room.x + fixture.x,
      y: room.y + fixture.y,
      ...(duplicate ? { machine: { name, approach, installed: true, level: 1, health: 1 } } : {}),
    },
    station: {
      id,
      name,
      action: 'Inspect ' + name.toLowerCase(),
      result: 'Checking ' + name.toLowerCase(),
      tiles: [{ x: room.x + point.x, y: room.y + point.y }],
      facing,
    },
  };
}

export function expansionStations(ship: Ship): readonly Station[] {
  return ship.rooms.flatMap((room) => {
    const equipment = expansionEquipment(room, ship);
    return equipment ? [equipment.station] : [];
  });
}
