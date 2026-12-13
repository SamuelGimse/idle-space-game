import {
  expect,
  it,
} from 'vitest';

import {
  createStarterHome,
  expansionPorts,
  physicalRoomId,
  stationsFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  evaAirlockCandidate,
} from '../src/sim/evaAirlockGeometry.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

it('keeps one physical room for each shared service and four reachable expansion hatches', () => {
  const ship = createStarterHome(false);
  expect(ship.rooms.filter(({ width, height }) => width === 5 && height === 5)).toHaveLength(6);
  expect(physicalRoomId(ship, 'collection')).toBe('storage');
  expect(physicalRoomId(ship, 'greenhouse')).toBe('kitchen');
  expect(physicalRoomId(ship, 'researchLab')).toBe('makerLab');
  expect(physicalRoomId(ship, 'probeBay')).toBe('airlock');
  const ports = expansionPorts(ship);
  expect(ports).toHaveLength(4);
  expect(ports.every((port) => port.undeveloped)).toBe(true);
  expect(ship.rooms.filter((room) => room.id.startsWith('cross-'))).toHaveLength(4);
  expect(ship.rooms.find((room) => room.id === 'cockpit')?.x).toBe(30);
  for (const { approach, tile } of ports) {
    const route = shortestRoute(ship, ship.astronaut.position, new Set([tileKey(approach)]));
    expect(route).not.toBeNull();
    expect(isWalkable(ship, tile)).toBe(false);
  }
  const eva = evaAirlockCandidate({ ship, shipPosition: { x: 0, y: 0 }, targets: [] }, 3);
  expect(eva).not.toBeNull();
  expect(ports.some((port) => eva && tileKey(port.tile) === tileKey(eva.outerWall))).toBe(false);
});

it('reaches all four expansion doors from the spine while ordinary rooms are still locked', () => {
  const ship = createStarterHome();
  const forbidden = new Set(
    ship.rooms
      .filter(
        (room) =>
          !room.id.startsWith('cross-') &&
          !['main-corridor', 'cockpit', 'engine'].includes(room.id),
      )
      .flatMap((room) =>
        ship.floorTiles
          .filter(
            (point) =>
              point.x >= room.x &&
              point.x < room.x + room.width &&
              point.y >= room.y &&
              point.y < room.y + room.height,
          )
          .map(tileKey)),
  );
  for (const port of expansionPorts(ship)) {
    expect(port.roomId.startsWith('cross-')).toBe(true);
    expect(
      shortestRoute(ship, ship.astronaut.position, new Set([tileKey(port.approach)]), forbidden),
    ).not.toBeNull();
    expect(
      planConstruction(ship, {
        id: 'build-1',
        kind: 'corridor-straight',
        ...port.tile,
        rotation: 0,
        mirrored: false,
      }),
    ).not.toBeNull();
    expect(ship.doors.find((door) => door.roomIds.includes(port.roomId))?.passage).toBe(true);
  }
});

it('migrates an old deck, a finished corridor and laboratory, and a partially assembled module', () => {
  const previous = createStarterHome(false, 4);
  const oldSession = new CrewSession(previous);
  const completed = [];
  for (const [id, kind] of [
    ['build-1', 'corridor-straight'],
    ['build-2', 'alienResearchLab'],
    ['build-3', 'corridor-straight'],
  ] as const) {
    const placement = suggestedPlacement(previous, kind, id);
    if (!placement) throw new Error('Missing previous build site');
    const blueprint = { ...placement, id, kind };
    const plan = planConstruction(previous, blueprint);
    if (!plan) throw new Error('Missing previous build plan');
    completed.push(blueprint);
    replaceGeometry(previous, plan.ship);
  }
  const pending = suggestedPlacement(previous, 'hullRoom', 'build-4');
  expect(pending).not.toBeNull();
  if (!pending) throw new Error('Missing pending module');
  const saved = oldSession.snapshot();
  saved.crewXp = {
    mechanics: 800,
    engineering: 1000,
    crafting: 700,
    robotics: 600,
    farming: 500,
    piloting: 400,
    alienResearch: 300,
  };
  saved.production.stock = { ironOre: 4, ironBar: 5, metalPlate: 7 };
  saved.construction = {
    nextId: 5,
    completed,
    orders: [
      { id: 'build-4', kind: 'hullRoom', placement: pending, stage: 'building', progress: 37 },
    ],
  };
  const world = createStarterHome();
  const session = new CrewSession(world);
  session.restore(saved);
  const migrated = session.snapshot();
  expect(migrated.bridgeRevision).toBe(5);
  expect(migrated.construction.completed?.map(({ kind }) => kind)).toEqual([
    'corridor-straight',
    'alienResearchLab',
    'corridor-straight',
  ]);
  expect(migrated.construction.orders[0]?.progress).toBe(37);
  expect(migrated.production).toEqual(saved.production);
  expect(migrated.crewXp).toEqual({
    ...saved.crewXp,
    mining: 0,
    exploration: 0,
    logistics: 0,
    research: 0,
  });
  expect(migrated.restoration).toEqual(saved.restoration);
  expect(migrated.systems).toEqual(saved.systems);
  expect(migrated.callum.position.x).toBe(saved.callum.position.x + 6);
  for (const station of stationsFor(world))
    expect(
      shortestRoute(world, session.travel.position, new Set(station.tiles.map(tileKey))),
      station.id,
    ).not.toBeNull();
  const reloaded = new CrewSession(createStarterHome());
  reloaded.restore(migrated);
  expect(reloaded.snapshot()).toEqual(migrated);
  expect(saved.bridgeRevision).toBe(4);
});

it('resumes walking across an inserted lane without losing its destination', () => {
  const saved = new CrewSession(createStarterHome(false, 4)).snapshot();
  saved.callum = {
    ...saved.callum,
    position: { x: 11, y: 17 },
    stepEnd: { x: 12, y: 17 },
    progress: 0.5,
    order: { id: 'walk', tiles: [{ x: 22, y: 17 }], facing: 'east' },
  };
  const session = new CrewSession(createStarterHome());
  session.restore(saved);
  const migrated = session.snapshot();
  expect(migrated.bridgeRevision).toBe(5);
  expect(migrated.callum.stepEnd).toBeNull();
  expect(migrated.callum.progress).toBe(0);
  expect(migrated.callum.order?.tiles).toEqual([{ x: 28, y: 17 }]);
  expect(session.travel.route).not.toBeNull();
});

it('keeps an old EVA mission on its original hull, then migrates after it returns', () => {
  const previous = new CrewSession(createStarterHome(false, 4));
  previous.director.setClock(420);
  expect(previous.requestEvaCannonRepair('cannon-port')).toBe(true);
  for (let step = 0; step < 300 && !previous.snapshot().eva?.mission; step++)
    previous.tick(simulationStep);
  const outside = previous.snapshot();
  expect(outside.eva?.mission).not.toBeNull();
  const world = createStarterHome();
  const session = new CrewSession(world);
  session.restore(outside);
  expect(session.snapshot()).toEqual(outside);
  expect(world.rooms.some((room) => room.id.startsWith('cross-'))).toBe(false);
  for (let step = 0; step < 8000 && session.snapshot().eva?.mission; step++)
    session.tick(simulationStep);
  const returned = session.snapshot();
  expect(returned.eva?.mission).toBeNull();
  session.restore(returned);
  expect(session.snapshot().bridgeRevision).toBe(5);
  expect(world.rooms.filter((room) => room.id.startsWith('cross-'))).toHaveLength(4);
  const accepted = session.snapshot();
  const corrupt = structuredClone(outside);
  corrupt.callum.position = { x: 900, y: 900 };
  expect(() => session.restore(corrupt)).toThrow();
  expect(session.snapshot()).toEqual(accepted);
});

it('connects every station to the spine once rooms are restored', () => {
  const ship = createStarterHome(false);
  for (const station of stationsFor(ship)) {
    expect(
      shortestRoute(ship, ship.astronaut.position, new Set(station.tiles.map(tileKey))),
      station.id,
    ).not.toBeNull();
  }
});
