import {
  expect,
  test,
} from 'vitest';

import {
  buildShip,
  contains,
  isWalkable,
  tileKey,
  tilesIn,
} from '../src/sim/ship.ts';
import {
  createRoomPair,
} from '../src/sim/world.ts';

test('the center cross in the cabin and all four sides of the furnace stay clear', () => {
  const ship = createRoomPair();
  const cabin = ship.rooms.find((room) => room.id === 'cabin');
  const furnace = ship.fixtures.find((item) => item.id === 'furnace');
  if (!cabin || !furnace) {
    throw new Error('The test scene requires a cabin and a furnace');
  }
  const cross = tilesIn(cabin).filter(({ x, y }) => Math.abs(x - 6) <= 1 || Math.abs(y - 4) <= 1);
  const ring = tilesIn({ x: 16, y: 2, width: 5, height: 5 }).filter(
    (tile) => !contains(furnace, tile),
  );
  expect(cross).toHaveLength(57);
  expect(ring).toHaveLength(16);
  for (const tile of [...cross, ...ring, ship.astronaut.position]) {
    expect(isWalkable(ship, tile)).toBe(true);
  }
});

test('the bed has an exposed long side and every fixture blocks its own footprint', () => {
  const ship = createRoomPair();
  for (const item of ship.fixtures) {
    expect(tilesIn(item).every((tile) => !isWalkable(ship, tile))).toBe(true);
  }
  const bed = ship.fixtures.find((item) => item.id === 'bed');
  if (!bed) {
    throw new Error('Missing bed');
  }
  expect(tilesIn(bed).map(tileKey)).toContain('1,1');
  expect(tilesIn({ ...bed, x: bed.x - 1, width: 1 }).every((tile) => isWalkable(ship, tile))).toBe(
    true,
  );
});

test('equipment cannot overlap a neighbor or straddle a doorway', () => {
  const ship = createRoomPair();
  const item = { id: 'bed', x: 1, y: 0, width: 2, height: 3 } as const;
  expect(() => buildShip(ship.rooms, [item, { ...item, id: 'desk' }])).toThrow();
  expect(() => buildShip(ship.rooms, [{ ...item, x: 12, y: 3 }])).toThrow();
});
