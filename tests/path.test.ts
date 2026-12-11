import {
  expect,
  test,
} from 'vitest';

import {
  equipment,
  roomPair,
} from '../src/content/roomPair.ts';
import {
  bedAccessTiles,
  findBedRoute,
} from '../src/sim/path.ts';
import {
  buildShip,
  type Fixture,
  type FloorTile,
  isWalkable,
  type Ship,
  tileKey,
} from '../src/sim/ship.ts';
import {
  createBridgeWorld,
  createRoomPair,
} from '../src/sim/world.ts';

const cabin = [{ id: 'cabin', x: 0, y: 0, width: 7, height: 7 }];
const verticalBed = { id: 'bed', x: 3, y: 2, width: 1, height: 3 } as const;
const horizontalBed = { id: 'bed', x: 2, y: 3, width: 3, height: 1 } as const;

function checkedRoute(ship: Ship, start: FloorTile) {
  const route = findBedRoute(ship, start);
  if (!route) {
    throw new Error('Expected a route');
  }
  expect(route[0]).toEqual(start);
  expect(new Set(route.map(tileKey)).size).toBe(route.length);
  let previous = start;
  for (const tile of route.slice(1)) {
    expect(isWalkable(ship, tile)).toBe(true);
    expect(Math.abs(tile.x - previous.x) + Math.abs(tile.y - previous.y)).toBe(1);
    previous = tile;
  }
  return route;
}

test('the shortest route clears the furnace, crosses the shared door and reaches the bedside', () => {
  const ship = createRoomPair();
  const before = structuredClone(ship);
  const route = checkedRoute(ship, ship.astronaut.position);
  const threshold = route.filter((point) => point.x === 13);
  expect(threshold).toHaveLength(1);
  expect(ship.doors[0]?.tiles).toContainEqual(threshold[0]);
  // 18 tiles left, 5 up, plus two steps to clear the furnace and door frame.
  expect(route).toHaveLength(26);
  expect(route.at(-1)).toEqual({ x: 3, y: 0 });
  expect(ship).toEqual(before);
});

test('the bridge route traverses both open doors in the correct order', () => {
  const ship = createBridgeWorld();
  const route = checkedRoute(ship, ship.astronaut.position);
  const thresholds = route.filter(({ x }) => x === 23 || x === 13);
  expect(thresholds.map(({ x }) => x)).toEqual([23, 13]);
  expect(route).toHaveLength(30);
  expect(route.at(-1)).toEqual({ x: 3, y: 0 });
});

test('closing either bridge route door blocks passage while the other stays open', () => {
  const ship = createBridgeWorld();
  const start = ship.astronaut.position;
  const route = checkedRoute(ship, start);
  expect(ship.doors).toHaveLength(2);
  for (const door of ship.doors) {
    door.open = false;
    expect(findBedRoute(ship, start)).toBeNull();
    door.open = true;
    expect(findBedRoute(ship, start)).toEqual(route);
  }
});

test('closing and reopening the door changes reachability immediately', () => {
  const ship = createRoomPair();
  const start = ship.astronaut.position;
  const route = checkedRoute(ship, start);
  const [door] = ship.doors;
  if (!door) {
    throw new Error('Missing shared door');
  }
  door.open = false;
  expect(findBedRoute(ship, start)).toBeNull();
  door.open = true;
  expect(findBedRoute(ship, start)).toEqual(route);
});

test('a blocked long side redirects to the other side, never to the accessible foot', () => {
  const start = createRoomPair().astronaut.position;
  const right: Fixture = { id: 'garden', x: 3, y: 0, width: 1, height: 1 };
  const left: Fixture = { id: 'desk', x: 0, y: 0, width: 1, height: 3 };
  const detour = buildShip(roomPair, [...equipment, right]);
  expect(checkedRoute(detour, start).at(-1)).toEqual({ x: 0, y: 2 });
  const blocked = buildShip(roomPair, [...equipment, right, left]);
  expect(blocked.doors[0]?.open).toBe(true);
  expect(isWalkable(blocked, { x: 1, y: 3 })).toBe(true);
  expect(findBedRoute(blocked, start)).toBeNull();
});

test('quarter-turn rotation moves both long sides and keeps the two ends out', () => {
  expect(bedAccessTiles(verticalBed).map(tileKey).sort()).toEqual([
    '2,2',
    '2,3',
    '2,4',
    '4,2',
    '4,3',
    '4,4',
  ]);
  expect(bedAccessTiles(horizontalBed).map(tileKey).sort()).toEqual([
    '2,2',
    '2,4',
    '3,2',
    '3,4',
    '4,2',
    '4,4',
  ]);
  const ship = buildShip(cabin, [horizontalBed]);
  const route = checkedRoute(ship, { x: 3, y: 6 });
  expect(route.at(-1)).toEqual({ x: 3, y: 4 });
  expect(route).toHaveLength(3);
});

test('equally short paths to opposite sides of a bed give a stable result', () => {
  const ship = buildShip(cabin, [verticalBed]);
  const start = { x: 3, y: 0 };
  const first = checkedRoute(ship, start);
  expect(first).toHaveLength(4);
  expect(first.at(-1)).toEqual({ x: 2, y: 2 });
  expect(findBedRoute(ship, start)).toEqual(first);
});

test('equally close beds are selected independently of fixture order', () => {
  const west = { ...verticalBed, x: 1 };
  const east = { ...verticalBed, x: 5 };
  const start = { x: 3, y: 3 };
  const route = checkedRoute(buildShip(cabin, [west, east]), start);
  expect(route).toEqual([start, { x: 2, y: 3 }]);
  expect(findBedRoute(buildShip(cabin, [east, west]), start)).toEqual(route);
});

test('an actor at a valid bedside needs zero steps', () => {
  const ship = buildShip(cabin, [verticalBed]);
  const start = { x: 4, y: 4 };
  expect(findBedRoute(ship, start)).toEqual([start]);
});

test('a corner blocked on both axes cannot be escaped diagonally', () => {
  const ship = buildShip(cabin, [
    verticalBed,
    { id: 'desk', x: 1, y: 0, width: 1, height: 1 },
    { id: 'garden', x: 0, y: 1, width: 1, height: 1 },
  ]);
  expect(isWalkable(ship, { x: 1, y: 1 })).toBe(true);
  expect(findBedRoute(ship, { x: 0, y: 0 })).toBeNull();
});

test('missing beds, occupied start tiles and positions outside the ship give no route', () => {
  expect(findBedRoute(buildShip(cabin), { x: 0, y: 0 })).toBeNull();
  const ship = buildShip(cabin, [verticalBed]);
  expect(findBedRoute(ship, { x: 3, y: 2 })).toBeNull();
  expect(findBedRoute(ship, { x: -1, y: 0 })).toBeNull();
});
