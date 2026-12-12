import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  expansionPorts,
} from '../src/content/home.ts';
import {
  BuildQueue,
} from '../src/sim/buildQueue.ts';
import {
  type CorridorBuildKind,
  corridorKinds,
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  contains,
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';
import {
  collisionParts,
  distanceToHull,
  shipAnchorFor,
  tilePosition,
} from '../src/sim/shipGeometry.ts';

const kinds = Object.keys(corridorKinds) as CorridorBuildKind[];

test.each(kinds)('builds %s with one reserved bar and sealed mouths, then replays it', (kind) => {
  const world = createModularHome(false);
  const inventory = new Inventory({ ironOre: 0, ironBar: 1 });
  const queue = new BuildQueue(inventory, world);
  const travel = new Journey(world);
  queue.add(kind);
  const placement = queue.suggested('build-1');
  if (!placement) throw new Error('No hatch placement');
  const blueprint = { ...placement, kind, id: 'build-1' };
  const plan = planConstruction(world, blueprint);
  if (!plan?.room.corridor) throw new Error('No live corridor plan');
  expect(queue.place('build-1', placement)).toBe(true);
  expect(inventory.view('ironBar')).toEqual({ total: 1, reserved: 1, available: 0 });
  expect(world.rooms.some((room) => room.id === plan.room.id)).toBe(false);

  for (let step = 0; step < 3; step++) {
    const goal = queue.destination(travel);
    if (!goal) throw new Error('No reachable construction destination');
    travel.go(goal);
    travel.tick(200);
    expect(travel.state).toBe('arrived');
    queue.work(travel, 10);
  }

  expect(queue.rows).toHaveLength(0);
  expect(inventory.view('ironBar').total).toBe(0);
  expect(queue.snapshot().completed).toEqual([blueprint]);
  const room = world.rooms.find((entry) => entry.id === plan.room.id);
  if (!room?.corridor) throw new Error('Corridor was not installed');
  expect(expansionPorts(world)).toHaveLength(5);
  const door = world.doors.find((entry) => entry.id === plan.door.id);
  if (!door) throw new Error('No attachment hatch');
  for (const point of room.corridor.floor) {
    expect(isWalkable(world, point)).toBe(true);
    expect(shortestRoute(world, plan.approach, new Set([tileKey(point)]))).not.toBeNull();
  }
  for (const point of room.corridor.walls) {
    expect(isWalkable(world, point)).toBe(false);
    expect(contains(room, point)).toBe(false);
  }
  const center = { x: room.x + 3, y: room.y + 3 };
  door.open = false;
  expect(shortestRoute(world, plan.approach, new Set([tileKey(center)]))).toBeNull();
  expect(planConstruction(world, { ...blueprint, id: 'duplicate' })).toBeNull();

  const loaded = createModularHome(false);
  const restored = new BuildQueue(inventory, loaded);
  const saved = queue.snapshot();
  restored.restoreGeometry(saved);
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  expect(loaded.floorTiles).toEqual(world.floorTiles);
  expect(loaded.walls).toEqual(world.walls);
  expect(planConstruction(createHome(), blueprint)).toBeNull();
});

test('masked collision geometry leaves vacuum outside a straight corridor', () => {
  const world = createModularHome(false);
  const placement = suggestedPlacement(world, 'corridor-straight', 'straight');
  if (!placement) throw new Error('No straight placement');
  const plan = planConstruction(world, { ...placement, kind: 'corridor-straight', id: 'straight' });
  if (!plan?.room.corridor) throw new Error('No corridor plan');
  replaceGeometry(world, plan.ship);
  const anchor = shipAnchorFor(world);
  const parts = collisionParts(world);
  const center = (x: number, y: number) => {
    const position = tilePosition({ x, y });
    return { x: position.x + 8 - anchor.x, y: position.y + 8 - anchor.y };
  };
  expect(distanceToHull(center(plan.room.x, plan.room.y), parts)).toBeGreaterThan(0);
  expect(distanceToHull(center(plan.room.x + 3, plan.room.y + 3), parts)).toBe(0);
  const next = suggestedPlacement(world, 'storage', 'storage-after-corridor');
  if (!next) throw new Error('No remaining room placement');
  const extended = planConstruction(world, {
    ...next,
    kind: 'storage',
    id: 'storage-after-corridor',
  });
  expect(extended?.ship.rooms.find((room) => room.id === plan.room.id)).toEqual(plan.room);
});
