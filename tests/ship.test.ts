import {
  describe,
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  stationFor,
} from '../src/content/home.ts';
import {
  roomPair,
} from '../src/content/roomPair.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  buildShip,
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';
import {
  miningMounts,
  miningRoomControls,
  shipAnchorFor,
  sourceTileSize,
  tilePosition,
} from '../src/sim/shipGeometry.ts';
import {
  createRoomPair,
} from '../src/sim/world.ts';

const threshold = [3, 4, 5].map((y) => ({ x: 13, y }));

test('the collection room has separate aft mining hardware with walkable service points', () => {
  const world = createModularHome(false);
  const room = world.rooms.find((entry) => entry.id === 'collection');
  const controls = miningRoomControls(world);
  const mounts = miningMounts(world);
  const collector = stationFor('collectorIntake', world);
  const cannon = stationFor('miningCannon', world);
  if (!room || !controls || !mounts || !collector || !cannon)
    throw new Error('Missing mining room');
  const middle = tilePosition(room).x + (room.width * sourceTileSize) / 2;
  expect(controls.collector.x + controls.collector.width).toBeLessThanOrEqual(middle);
  expect(controls.cannon.x).toBeGreaterThanOrEqual(middle);
  for (const kind of ['collector', 'cannon'] as const) {
    const outline = controls[kind];
    expect(mounts[kind].x + shipAnchorFor(world).x).toBe(outline.x + outline.width / 2);
    expect(mounts[kind].y + shipAnchorFor(world).y).toBeGreaterThan(controls.southWall);
  }
  const journey = new Journey(world);
  expect(journey.canReach(collector)).toBe(true);
  expect(journey.canReach(cannon)).toBe(true);
  expect(collector.tiles).toEqual([{ x: 17, y: 18 }]);
  expect(cannon.tiles).toEqual([controls.approach]);
  expect(isWalkable(world, { x: controls.approach.x, y: controls.approach.y + 1 })).toBe(true);
  const legacy = createHome();
  expect(miningRoomControls(legacy)).toBeNull();
  expect(stationFor('miningCannon', legacy)).toBeUndefined();
});

describe('two rooms and one shared wall', () => {
  test('the rooms share a single, open, three-tile doorway', () => {
    const ship = createRoomPair();
    expect(ship.doors).toHaveLength(1);
    expect(ship.doors[0]).toMatchObject({
      roomIds: ['cabin', 'smelter'],
      tiles: threshold,
      open: true,
    });
    for (const tile of threshold) {
      for (const x of [12, 13, 14]) {
        expect(isWalkable(ship, { x, y: tile.y })).toBe(true);
      }
    }
  });

  test('walls, floors and door tiles cover the deck exactly once', () => {
    const ship = createRoomPair();
    expect(ship.floorTiles).toHaveLength(13 * 9 + 9 * 9);
    const tiles = [...ship.floorTiles, ...ship.walls, ...ship.doors.flatMap((door) => door.tiles)];
    expect(tiles).toHaveLength(25 * 11);
    expect(new Set(tiles.map(tileKey)).size).toBe(tiles.length);
    const walls = new Set(ship.walls.map(tileKey));
    for (let y = -1; y <= 9; y += 1) {
      for (let x = -1; x <= 23; x += 1) {
        const outside = x === -1 || x === 23 || y === -1 || y === 9;
        const partition = x === 13 && (y < 3 || y > 5);
        expect(walls.has(tileKey({ x, y }))).toBe(outside || partition);
        if (outside || partition) {
          expect(isWalkable(ship, { x, y })).toBe(false);
        }
      }
    }
  });

  test('closing one door blocks all three tiles without changing the other world', () => {
    const ship = createRoomPair();
    const other = createRoomPair();
    const [door] = ship.doors;
    if (!door) {
      throw new Error('Missing shared door');
    }
    door.open = false;
    expect(threshold.some((tile) => isWalkable(ship, tile))).toBe(false);
    expect(threshold.every((tile) => isWalkable(other, tile))).toBe(true);
    door.open = true;
    expect(threshold.every((tile) => isWalkable(ship, tile))).toBe(true);
  });

  test('input order does not change the door', () => {
    expect(buildShip(roomPair.toReversed()).doors).toEqual(buildShip(roomPair).doors);
  });

  test('a north-south connection is centered on the part the two walls share', () => {
    const ship = buildShip([
      { id: 'north', x: -2, y: -10, width: 9, height: 9 },
      { id: 'south', x: 2, y: 0, width: 9, height: 7 },
    ]);
    expect(ship.doors[0]?.tiles).toEqual([3, 4, 5].map((x) => ({ x, y: -1 })));
  });

  test.each([
    { x: 14, y: 7 },
    { x: 15, y: 0 },
    { x: 14, y: 10 },
  ])('a narrow overlap or gap at $x, $y cannot become an exit', ({ x, y }) => {
    const ship = buildShip([roomPair[0], { ...roomPair[1], x, y }]);
    expect(ship.doors).toHaveLength(0);
  });

  test.each([{ x: 12 }, { x: 13 }, { id: 'cabin' }, { height: 0 }, { y: 1.5 }])(
    'rejects invalid placement %o',
    (overrides) => {
      expect(() => buildShip([roomPair[0], { ...roomPair[1], ...overrides }])).toThrow();
    },
  );
});
