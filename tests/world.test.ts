import {
  deepStrictEqual,
  notStrictEqual,
} from 'node:assert';

import {
  test,
} from 'vitest';

import {
  createTestWorld,
} from '../src/sim/world.ts';

test('the astronaut starts on the only floor tile at the origin', () => {
  const world = createTestWorld();

  deepStrictEqual(world.floorTiles, [{ x: 0, y: 0 }]);
  deepStrictEqual(world.astronaut.position, world.floorTiles[0]);
});

test('new worlds have the same initial state and independent data', () => {
  const first = createTestWorld();
  const second = createTestWorld();

  deepStrictEqual(first, second);
  notStrictEqual(first, second);
  notStrictEqual(first.floorTiles, second.floorTiles);
  notStrictEqual(first.floorTiles[0], second.floorTiles[0]);
  notStrictEqual(first.astronaut, second.astronaut);
  notStrictEqual(first.astronaut.position, second.astronaut.position);

  first.astronaut.position = { x: 3, y: 2 };
  deepStrictEqual(first.floorTiles, [{ x: 0, y: 0 }]);
  deepStrictEqual(second.astronaut.position, { x: 0, y: 0 });
  deepStrictEqual(createTestWorld(), second);
});
