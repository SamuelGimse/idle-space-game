import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  expansionPorts,
  stationFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  contains,
  isWalkable,
  roundedBowRight,
  tileKey,
} from '../src/sim/ship.ts';
import {
  collisionParts,
  shipAnchorFor,
  tilePosition,
} from '../src/sim/shipGeometry.ts';

test('full beam bridge has physical rounded corners, separate terminals and a clear corridor', () => {
  const world = createModularHome();
  const bridge = world.rooms.find((room) => room.id === 'cockpit');
  if (!bridge) throw new Error('Missing bridge');
  expect(bridge).toMatchObject({ x: 63, y: 4, width: 7, height: 18, roundedBow: true });
  expect(expansionPorts(world)).toHaveLength(6);
  expect(world.doors.filter((door) => door.roomIds.includes('cockpit'))).toHaveLength(1);
  expect(world.doors.find((door) => door.roomIds.includes('cockpit'))?.tiles).toEqual([
    { x: 62, y: 12 },
    { x: 62, y: 13 },
  ]);
  expect(isWalkable(world, { x: 69, y: 4 })).toBe(false);
  expect(isWalkable(world, { x: 69, y: 21 })).toBe(false);
  expect(isWalkable(world, { x: 63, y: 4 })).toBe(true);
  for (const id of ['desk', 'constructionPc', 'pilotSeat', 'childPilotSeat'] as const) {
    const fixtures = world.fixtures.filter((item) => item.id === id);
    expect(fixtures).toHaveLength(1);
    const fixture = fixtures[0];
    if (!fixture) throw new Error('Missing fixture');
    expect(contains(bridge, fixture)).toBe(true);
    const station = stationFor(id, world);
    if (!station) throw new Error('Missing terminal/seat');
    expect(
      shortestRoute(world, world.astronaut.position, new Set(station.tiles.map(tileKey))),
    ).not.toBeNull();
  }
  expect(world.fixtures.find((item) => item.id === 'desk')?.y).toBeLessThan(12);
  expect(world.fixtures.find((item) => item.id === 'constructionPc')?.y).toBeGreaterThan(13);
  expect(createHome().rooms.find((room) => room.id === 'cockpit')).toMatchObject({
    width: 7,
    height: 5,
  });
  const origin = tilePosition(bridge);
  const anchor = shipAnchorFor(world);
  const collision = collisionParts(world);
  for (const row of [-16, 0, 70, 160, 287, 303]) {
    const edge = roundedBowRight(bridge, row);
    expect(
      collision.some((part) =>
        contains(part, { x: origin.x + edge - 1 - anchor.x, y: origin.y + row - anchor.y })),
    ).toBe(true);
    expect(
      collision.some((part) =>
        contains(part, { x: origin.x + edge - anchor.x, y: origin.y + row - anchor.y })),
    ).toBe(false);
  }
});

test('PCs are offline on new game, Cargo hold enables Work PC and Workshop gates Build PC', () => {
  const session = new CrewSession(createModularHome());
  expect(session.workPcAvailable).toBe(false);
  expect(session.constructionAvailable).toBe(false);
  expect(session.canUpgrade).toBe(false);
  expect(session.director.enqueue('desk')).toBe(false);
  expect(session.director.enqueue('constructionPc')).toBe(false);
  expect(session.director.upgradeComputer()).toBe(3);
  expect(session.requestBuild('storage')).toBe(false);
  session.setComputerOpen(true);
  expect(session.director.snapshot().computerRequested).toBe(false);
  session.director.setClock(480);
  expect(session.requestRestoration('storage')).toBe(true);
  for (let i = 0; i < 180 / simulationStep && !session.cargoRestored; i++)
    session.tick(simulationStep);
  expect(session.cargoRestored).toBe(true);
  expect(session.workPcAvailable).toBe(true);
  expect(session.constructionAvailable).toBe(false);
  expect(session.director.enqueue('desk')).toBe(true);
  expect(session.director.upgradeComputer()).toBe(3);
  expect(session.requestUpgrade('computer')).toBe(false);
  expect(session.upgradeRadar()).toBe(false);
  expect(session.upgradeCollector()).toBe(false);
  const saved = session.snapshot();
  expect(saved.bridgeRevision).toBe(2);
  const restored = new CrewSession(createModularHome());
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  expect(restored.workPcAvailable).toBe(true);
  const old = structuredClone(saved);
  delete old.bridgeRevision;
  expect(() => restored.restore(old)).toThrow('Previous modular bridge layout');
  expect(restored.snapshot()).toEqual(saved);
  expect(new CrewSession(createModularHome(false)).constructionAvailable).toBe(true);
  expect(new CrewSession(createHome()).workPcAvailable).toBe(true);
});
