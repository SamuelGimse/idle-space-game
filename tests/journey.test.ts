import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  stations,
} from '../src/content/home.ts';
import {
  type Destination,
  Journey,
} from '../src/sim/journey.ts';
import {
  bedAccessTiles,
  findBedRoute,
} from '../src/sim/path.ts';
import {
  buildShip,
  type FloorTile,
  isWalkable,
} from '../src/sim/ship.ts';
import {
  createRoomPair,
} from '../src/sim/world.ts';

function destination(x: number, y: number): Destination {
  return { id: 'station', tiles: [{ x, y }], facing: 'north' };
}

// A short corridor with a door at x = 4 and room to change direction.
function corridor() {
  const ship = buildShip([
    { id: 'first', x: 0, y: 0, width: 4, height: 3 },
    { id: 'second', x: 5, y: 0, width: 3, height: 3 },
  ]);
  const world = { ...createRoomPair(), ...ship };
  world.astronaut.position = { x: 0, y: 1 };
  const [door] = world.doors;
  if (!door) throw new Error('Expected a door between the rooms');
  return { world, door, trip: new Journey(world) };
}

function expectWalkable(world: ReturnType<typeof createRoomPair>, feet: FloorTile) {
  for (const x of [Math.floor(feet.x), Math.ceil(feet.x)]) {
    for (const y of [Math.floor(feet.y), Math.ceil(feet.y)]) {
      expect(isWalkable(world, { x, y })).toBe(true);
    }
  }
}

test('Callum follows the furnace detour to the bedside and faces the bed', () => {
  const world = createRoomPair();
  const trip = new Journey(world);
  const bed = world.fixtures.find((item) => item.id === 'bed');
  if (!bed) throw new Error('Expected a bed');
  expect(trip.state).toBe('idle');
  expect(trip.direction).toBe('south');
  expect(trip.stride).toBe(0);
  const route = findBedRoute(world, world.astronaut.position);
  if (!route) throw new Error('Expected an accessible bedside');
  const rest: Destination = { id: 'bed', tiles: bedAccessTiles(bed), facing: 'west' };
  trip.go(rest);
  expect(trip.active).toBe(rest);
  expect(trip.route).toEqual(route);
  const strides = new Set<number>();
  for (let i = 1; i < route.length; i++) {
    for (let frame = 0; frame < 10; frame++) {
      trip.tick(1 / 30);
      expectWalkable(world, trip.feet);
      strides.add(trip.stride);
    }
    expect(world.astronaut.position).toEqual(route[i]);
    expect(trip.feet).toEqual(route[i]);
    expect(trip.route).toEqual(route.slice(i));
  }
  expect(strides).toEqual(new Set([-1, 0, 1]));
  expect(trip.state).toBe('arrived');
  expect(trip.direction).toBe('west');
  expect(trip.stride).toBe(0);
  trip.tick(900);
  expect(trip.feet).toEqual(route.at(-1));
});

test('the simulation only commits integer tiles as a step finishes', () => {
  const { trip, world } = corridor();
  trip.go(destination(7, 1));
  expect(trip.direction).toBe('east');
  trip.tick(1 / 6);
  expect(trip.feet).toEqual({ x: 0.5, y: 1 });
  expect(world.astronaut.position).toEqual({ x: 0, y: 1 });
  trip.tick(1);
  expect(trip.feet).toEqual({ x: 3.5, y: 1 });
  expect(world.astronaut.position).toEqual({ x: 3, y: 1 });
  trip.tick(10);
  expect(trip.feet).toEqual({ x: 7, y: 1 });
  expect(trip.state).toBe('arrived');
  expect(trip.direction).toBe('north');
});

test('a door is reserved on approach, traversal and departure', () => {
  const { trip, door } = corridor();
  trip.go(destination(7, 1));
  expect(trip.canClose(door)).toBe(true);
  trip.tick(1);
  expect(trip.canClose(door)).toBe(false);
  for (let frame = 0; frame < 3; frame++) {
    trip.tick(1 / 6);
    expect(trip.canClose(door)).toBe(false);
  }
  trip.tick(1 / 6);
  expect(trip.canClose(door)).toBe(true);
});

test('a door closing ahead leaves the original order waiting and reopening resumes it', () => {
  const { trip, door } = corridor();
  const goal = destination(7, 1);
  trip.go(goal);
  trip.tick(0.5);
  const before = trip.feet;
  door.open = false;
  trip.refresh();
  expect(trip.feet).toEqual(before);
  expect(trip.state).toBe('blocked');
  expect(trip.active).toBe(goal);
  expect(trip.route).toBeNull();
  trip.tick(1);
  expect(trip.feet).toEqual({ x: 1, y: 1 });
  door.open = true;
  trip.refresh();
  expect(trip.state).toBe('walking');
  trip.tick(2);
  expect(trip.state).toBe('arrived');
});

test('cancel midway retracts only the partial step and never resumes the order', () => {
  const { trip } = corridor();
  trip.go(destination(7, 1));
  trip.tick(0.5);
  trip.cancel();
  expect(trip.feet.x).toBe(1.5);
  expect(trip.active).toBeNull();
  expect(trip.route).toBeNull();
  expect(trip.state).toBe('idle');
  expect(trip.direction).toBe('west');
  trip.tick(1 / 12);
  expect(trip.feet.x).toBe(1.25);
  trip.refresh();
  trip.tick(1);
  expect(trip.feet.x).toBe(1);
  expect(trip.stride).toBe(0);
});

test('replanning keeps forward progress or turns at a floor centre without a diagonal jump', () => {
  const { trip } = corridor();
  trip.go(destination(6, 1));
  trip.tick(0.5);
  trip.go(destination(7, 1));
  expect(trip.feet.x).toBe(1.5);
  trip.tick(1 / 12);
  expect(trip.feet.x).toBe(1.75);
  trip.go(destination(1, 2));
  expect(trip.feet.x).toBe(1.75);
  trip.tick(0.25);
  expect(trip.feet).toEqual({ x: 1, y: 1 });
  expect(trip.direction).toBe('south');
  trip.tick(1 / 6);
  expect(trip.feet).toEqual({ x: 1, y: 1.5 });
  trip.tick(1 / 6);
  expect(trip.state).toBe('arrived');
});

test('a request to stay at the current position completes only after a partial step settles', () => {
  const { trip } = corridor();
  trip.go(destination(0, 1));
  expect(trip.state).toBe('arrived');
  trip.go(destination(7, 1));
  trip.tick(1 / 6);
  trip.go(destination(0, 1));
  expect(trip.state).toBe('walking');
  trip.tick(1 / 6);
  expect(trip.state).toBe('arrived');
  expect(trip.feet).toEqual({ x: 0, y: 1 });
  expect(trip.direction).toBe('north');
});

test('blocked orders can be cancelled before the door opens', () => {
  const { trip, door } = corridor();
  door.open = false;
  trip.go(destination(7, 1));
  expect(trip.state).toBe('blocked');
  trip.cancel();
  door.open = true;
  trip.refresh();
  trip.tick(9);
  expect(trip.state).toBe('idle');
  expect(trip.feet.x).toBe(0);
});

test('an unexpected obstruction or an invalid time step cannot cause a teleport', () => {
  const { trip, door } = corridor();
  trip.go(destination(7, 1));
  for (const elapsed of [Number.NaN, Infinity, -100, 0]) {
    trip.tick(elapsed);
    expect(trip.feet.x).toBe(0);
  }
  door.open = false;
  trip.tick(10);
  expect(trip.state).toBe('blocked');
  expect(trip.feet.x).toBeLessThan(4);
  trip.go({ id: 'missing', tiles: [], facing: 'west' });
  expect(trip.state).toBe('blocked');
});

test('the seven-room ship allows direct orders between every pair of stations', () => {
  const world = createHome();
  expect(world.rooms).toHaveLength(7);
  for (const from of stations) {
    const start = from.tiles[0];
    if (!start) throw new Error('Missing interaction tile for ' + from.name);
    for (const to of stations) {
      world.astronaut.position = start;
      const trip = new Journey(world);
      trip.go(to);
      const route = trip.route;
      if (!route) throw new Error('No path from ' + from.name + ' to ' + to.name);
      for (const step of route.slice(1)) {
        trip.tick(1 / 3);
        expect(world.astronaut.position).toEqual(step);
      }
      expect(trip.state).toBe('arrived');
      expect(trip.direction).toBe(to.facing);
      expect(to.tiles).toContainEqual(trip.feet);
    }
  }
});

test('Callum can reach every free floor tile and every open door with Ellie aboard', () => {
  const world = createHome();
  const start = world.astronaut.position;
  const floors = world.floorTiles.filter((tile) => isWalkable(world, tile));
  const thresholds = world.doors.flatMap((door) => door.tiles);
  expect(isWalkable(world, world.daughter.position)).toBe(true);
  expect(world.doors).toHaveLength(6);
  for (const point of [...floors, ...thresholds]) {
    world.astronaut.position = start;
    const trip = new Journey(world);
    trip.go(destination(point.x, point.y));
    trip.tick(100);
    expect(trip.feet).toEqual(point);
    expect(trip.state).toBe('arrived');
  }
});
