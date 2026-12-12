import {
  expect,
  test,
} from 'vitest';

import {
  createModularHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  contains,
  isWalkable,
} from '../src/sim/ship.ts';

function until(session: CrewSession, condition: () => boolean, seconds = 100): void {
  for (let step = 0; step < seconds / simulationStep && !condition(); step++)
    session.tick(simulationStep);
  expect(condition()).toBe(true);
}

test('Callum opens the locked hatch, enters before welding, and can leave after pausing', () => {
  const world = createModularHome();
  const session = new CrewSession(world);
  const room = world.rooms.find(({ id }) => id === 'storage');
  const door = world.doors.find(({ roomIds }) => roomIds.includes('storage'));
  if (!room || !door) throw new Error('Missing Cargo Hold');
  session.director.setClock(420);
  expect(session.requestRestoration('storage')).toBe(true);
  expect(door.open).toBe(false);
  until(session, () => door.open);
  expect(session.travel.active?.id).toBe('restore:storage:weld');
  expect(contains(room, session.travel.position)).toBe(false);
  expect(session.restoration.readout('storage').progress).toBe(0);
  expect(session.restoration.welding(session.travel)).toBeNull();
  const hatchTile = door.tiles[0];
  if (!hatchTile) throw new Error('Missing hatch tile');
  expect(isWalkable(world, hatchTile)).toBe(false);
  expect(isWalkable(world, hatchTile, session.restoration.accessRoom)).toBe(true);

  until(session, () => (session.restoration.welding(session.travel)?.progress ?? 0) > 0);
  expect(contains(room, session.travel.position)).toBe(true);
  expect(world.lockedRooms?.has('storage')).toBe(true);
  expect(isWalkable(world, session.travel.position)).toBe(false);
  const saved = session.snapshot();
  const restored = new CrewSession(createModularHome());
  restored.restore(saved);
  expect(restored.snapshot().restoration).toEqual(saved.restoration);
  expect(restored.restoration.welding(restored.travel)).toEqual(
    session.restoration.welding(session.travel),
  );
  expect(restored.setRestorationPaused('storage', true)).toBe(true);
  expect(restored.restoration.welding(restored.travel)).toBeNull();
  restored.director.setClock(0);
  until(restored, () => restored.restoration.accessRoom === null);
  expect(contains(room, restored.travel.position)).toBe(false);
  expect(restored.snapshot().doors.find(({ id }) => id === door.id)?.open).toBe(false);
  expect(restored.restoration.readout('storage').progress).toBe(
    session.restoration.readout('storage').progress,
  );
  expect(restored.setRestorationPaused('storage', false)).toBe(true);
  restored.director.setClock(420);
  until(restored, () => !restored.restoration.readout('storage').locked);
  expect(restored.snapshot().doors.find(({ id }) => id === door.id)?.open).toBe(true);
});

test('a previous corridor restoration save resumes from the same progress inside the room', () => {
  const world = createModularHome();
  const session = new CrewSession(world);
  const room = world.rooms.find(({ id }) => id === 'storage');
  const hatch = world.doors.find(({ roomIds }) => roomIds.includes('storage'))?.tiles[0];
  if (!room || !hatch) throw new Error('Missing Cargo Hold');
  session.director.setClock(420);
  expect(session.requestRestoration('storage')).toBe(true);

  const save = session.snapshot();
  const order = save.restoration?.orders[0];
  if (!order) throw new Error('Missing restoration order');
  const approach = { x: hatch.x, y: hatch.y + 1 };
  order.progress = 4;
  save.callum.position = approach;
  save.callum.order = { id: 'restore:storage:work', tiles: [approach], facing: 'north' };
  session.restore(save);
  expect(session.restoration.welding(session.travel)).toBeNull();
  expect(session.restoration.readout('storage').progress).toBe(0.4);

  until(session, () => !!session.restoration.welding(session.travel));
  expect(contains(room, session.travel.position)).toBe(true);
  expect(session.restoration.readout('storage').progress).toBe(0.4);
  until(session, () => !session.restoration.readout('storage').locked);
});
