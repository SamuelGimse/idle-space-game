import {
  expect,
  test,
} from 'vitest';

import {
  bridgeEquipment,
  bridgeLayout,
} from '../src/content/roomPair.ts';
import {
  cancelRest,
  refreshRest,
  requestRest,
} from '../src/sim/activity.ts';
import {
  findBedRoute,
} from '../src/sim/path.ts';
import {
  buildShip,
  type Fixture,
} from '../src/sim/ship.ts';
import {
  createBridgeWorld,
  createRoomPair,
  createTestWorld,
  type GameState,
} from '../src/sim/world.ts';

function fixture(world: GameState, id: Fixture['id'], x?: number) {
  const result = world.fixtures.find((item) => item.id === id && (x === undefined || item.x === x));
  if (!result) {
    throw new Error('Missing fixture ' + id);
  }
  return result;
}

function twoBeds() {
  const ship = buildShip(bridgeLayout, [
    ...bridgeEquipment,
    { id: 'bed', x: 24, y: 1, width: 1, height: 2 },
  ]);
  const world = { ...createBridgeWorld(), ...ship };
  return {
    world,
    cabinBed: fixture(world, 'bed', 1),
    cockpitBed: fixture(world, 'bed', 24),
  };
}

test('all new worlds start idle, and a request only plans the trip', () => {
  const world = createBridgeWorld();
  for (const simulation of [world, createRoomPair(), createTestWorld()]) {
    expect(simulation.astronaut.activity).toBeNull();
  }
  const bed = fixture(world, 'bed');
  const start = { ...world.astronaut.position };
  expect(requestRest(world, bed)).toBe(true);
  expect(world.astronaut.activity?.kind).toBe('rest');
  expect(world.astronaut.activity?.target).toBe(bed);
  expect(world.astronaut.activity?.route).toHaveLength(30);
  expect(world.astronaut.activity?.route?.[0]).toEqual(start);
  expect(world.astronaut.position).toEqual(start);
  expect(world.astronaut.name).toBe('Callum');
});

test('a chosen bed overrides the closest bed and survives previewing a different one', () => {
  const { world, cabinBed, cockpitBed } = twoBeds();
  const start = world.astronaut.position;
  const nearest = findBedRoute(world, start);
  expect(nearest?.at(-1)).toEqual({ x: 25, y: 2 });
  expect(requestRest(world, cabinBed)).toBe(true);
  const planned = world.astronaut.activity;
  expect(planned?.target).toBe(cabinBed);
  expect(planned?.route?.at(-1)).toEqual({ x: 3, y: 0 });
  expect(findBedRoute(world, start, cockpitBed)).toEqual(nearest);
  expect(world.astronaut.activity).toBe(planned);
  expect(requestRest(world, cockpitBed)).toBe(true);
  expect(world.astronaut.activity?.target).toBe(cockpitBed);
  expect(world.astronaut.activity?.route).toEqual(nearest);
});

test('a blocked request waits for its own bed, including after each door changes', () => {
  const { world, cabinBed } = twoBeds();
  const [door] = world.doors;
  if (!door) {
    throw new Error('Missing cabin door');
  }
  door.open = false;
  expect(findBedRoute(world, world.astronaut.position)).not.toBeNull();
  expect(requestRest(world, cabinBed)).toBe(true);
  expect(world.astronaut.activity?.route).toBeNull();
  door.open = true;
  refreshRest(world);
  expect(world.astronaut.activity?.route).toHaveLength(30);
  for (const current of world.doors) {
    current.open = false;
    refreshRest(world);
    expect(world.astronaut.activity?.target).toBe(cabinBed);
    expect(world.astronaut.activity?.route).toBeNull();
    current.open = true;
    refreshRest(world);
    expect(world.astronaut.activity?.target).toBe(cabinBed);
    expect(world.astronaut.activity?.route?.at(-1)).toEqual({ x: 3, y: 0 });
  }
});

test('a repeated request for the same bed leaves the existing plan untouched', () => {
  const world = createRoomPair();
  const bed = fixture(world, 'bed');
  expect(requestRest(world, bed)).toBe(true);
  const planned = world.astronaut.activity;
  const route = planned?.route;
  expect(requestRest(world, bed)).toBe(false);
  expect(world.astronaut.activity).toBe(planned);
  expect(world.astronaut.activity?.route).toBe(route);
});

test('invalid fixtures and beds from another world never replace the activity', () => {
  const world = createBridgeWorld();
  const bed = fixture(world, 'bed');
  const other = createBridgeWorld();
  expect(requestRest(world, bed)).toBe(true);
  const planned = world.astronaut.activity;
  for (const invalid of [fixture(world, 'furnace'), fixture(other, 'bed'), { ...bed }]) {
    expect(findBedRoute(world, world.astronaut.position, invalid)).toBeNull();
    expect(requestRest(world, invalid)).toBe(false);
    expect(world.astronaut.activity).toBe(planned);
  }
  expect(other.astronaut.activity).toBeNull();
});

test('a cancelled activity stays cancelled after a blocked route reopens', () => {
  const world = createRoomPair();
  const [door] = world.doors;
  if (!door) {
    throw new Error('Missing cabin door');
  }
  door.open = false;
  expect(requestRest(world, fixture(world, 'bed'))).toBe(true);
  cancelRest(world);
  cancelRest(world);
  door.open = true;
  refreshRest(world);
  expect(world.astronaut.activity).toBeNull();
});

test('refresh plans from the current tile without moving the actor or starting sleep', () => {
  const world = createBridgeWorld();
  const bed = fixture(world, 'bed');
  expect(requestRest(world, bed)).toBe(true);
  world.astronaut.position = { x: 0, y: 1 };
  refreshRest(world);
  expect(world.astronaut.activity).toEqual({
    kind: 'rest',
    target: bed,
    route: [{ x: 0, y: 1 }],
  });
  expect(world.astronaut.position).toEqual({ x: 0, y: 1 });
});
