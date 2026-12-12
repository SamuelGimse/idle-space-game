import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  BuildQueue,
} from '../src/sim/buildQueue.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function setup() {
  const inventory = new Inventory({ ironOre: 0, ironBar: 2 });
  const world = createHome();
  const queue = new BuildQueue(inventory, world);
  queue.add('workshop');
  const placement = queue.suggested('build-1');
  if (!placement) throw new Error('Missing build placement');
  expect(queue.place('build-1', placement)).toBe(true);
  return { inventory, world, queue };
}

test('exported placements do not alias live construction state', () => {
  const { queue } = setup();
  const original = queue.snapshot();
  const exported = queue.snapshot();
  const placement = exported.orders[0]?.placement;
  if (!placement) throw new Error('Missing saved placement');
  Object.assign(placement, { x: 1000 });
  expect(queue.snapshot()).toEqual(original);
});

test('restored placements do not alias caller-owned save data', () => {
  const { queue } = setup();
  const original = queue.snapshot();
  const input = queue.snapshot();
  queue.restore(input);
  const placement = input.orders[0]?.placement;
  if (!placement) throw new Error('Missing saved placement');
  Object.assign(placement, { x: 1000 });
  expect(queue.snapshot()).toEqual(original);
});

test('invalid inspection leaves reservations, queue and revision unchanged', () => {
  const { queue, inventory } = setup();
  const before = queue.snapshot();
  const revision = queue.revision;
  const stock = inventory.view('ironBar');
  expect(() => queue.restore({ ...before, inspection: 'module-missing' })).toThrow(
    'Invalid inspection',
  );
  expect(queue.snapshot()).toEqual(before);
  expect(queue.revision).toBe(revision);
  expect(inventory.view('ironBar')).toEqual(stock);
});

test('malformed order identifiers and inconsistent progress are rejected atomically', () => {
  const { queue, inventory } = setup();
  const before = queue.snapshot();
  const order = before.orders[0];
  if (!order) throw new Error('Missing build order');
  const stock = inventory.view('ironBar');
  const invalid = [
    { ...order, id: 'build-01' },
    { ...order, progress: 4 },
    { ...order, stage: 'carrying' as const, progress: 1 },
    { ...order, stage: 'building' as const, progress: 10 },
  ];
  for (const candidate of invalid) {
    expect(() => queue.restore({ ...before, orders: [candidate] })).toThrow();
    expect(queue.snapshot()).toEqual(before);
    expect(inventory.view('ironBar')).toEqual(stock);
  }
});

test('valid legacy queued order and active construction stages retain their saved shape', () => {
  const { queue } = setup();
  const before = queue.snapshot();
  const order = before.orders[0];
  if (!order) throw new Error('Missing build order');
  const states = [
    { ...order, progress: 0 },
    { ...order, stage: 'carrying' as const, progress: 0 },
    { ...order, stage: 'building' as const, progress: 4 },
  ];
  for (const state of states) {
    const saved = { ...before, orders: [state] };
    queue.restore(saved);
    expect(queue.snapshot()).toEqual(saved);
  }
});

test('real session rejects malformed construction save without modifying active game', () => {
  const session = new CrewSession(createHome(), undefined, 4);
  const before = session.snapshot();
  const bad = structuredClone(before);
  bad.construction.nextId = 2;
  bad.construction.orders.push({ id: 'build-1', kind: 'storage', progress: 2 });
  expect(() => session.restore(bad)).toThrow();
  expect(session.snapshot()).toEqual(before);
});

test('construction pause keeps reservations and refuses to interrupt carried cargo', () => {
  const { queue, inventory } = setup();
  const before = inventory.view('ironBar');
  expect(queue.setPaused('build-1', true)).toBe(true);
  const saved = queue.snapshot();
  queue.restore(saved);
  expect(queue.snapshot()).toEqual(saved);
  expect(inventory.view('ironBar')).toEqual(before);
  expect(queue.setPaused('build-1', false)).toBe(true);
  const order = queue.snapshot().orders[0];
  if (!order) throw new Error('Missing build order');
  queue.restore({ ...saved, orders: [{ ...order, stage: 'carrying', progress: 0 }] });
  expect(queue.setPaused('build-1', true)).toBe(false);
  queue.restore({ ...saved, orders: [{ ...order, stage: 'building', progress: 4 }] });
  expect(queue.setPaused('build-1', true)).toBe(true);
  expect(queue.active).toBe(false);
  expect(queue.snapshot().orders[0]?.progress).toBe(4);
  expect(queue.setPaused('build-1', false)).toBe(true);
  expect(queue.active).toBe(true);
});

test('independent sites reserve separate bars and can finish out of order after reload', () => {
  const { queue, inventory, world } = setup();
  const first = queue.snapshot().orders[0]?.placement;
  if (!first) throw new Error('Missing first site');
  queue.add('storage');
  expect(queue.place('build-2', first)).toBe(false);
  const second = queue.suggested('build-2');
  if (!second) throw new Error('Missing second site');
  expect(queue.place('build-2', second)).toBe(true);
  expect(inventory.view('ironBar')).toEqual({ total: 2, reserved: 2, available: 0 });

  const eachTick = (buildQueue: BuildQueue, worker: Journey, condition: () => boolean) => {
    for (let elapsed = 0; elapsed < 1200 && !condition(); elapsed++) {
      const destination = buildQueue.destination(worker);
      if (destination && worker.active?.id !== destination.id) worker.go(destination);
      worker.tick(0.1);
      buildQueue.work(worker, 0.1);
    }
    expect(condition()).toBe(true);
  };
  const worker = new Journey(world, {
    id: 'test-builder',
    name: 'Builder',
    speed: 3,
    position: { x: 12, y: 6 },
  });
  eachTick(queue, worker, () => (queue.rows[0]?.progress ?? 0) > 1);
  expect(queue.setPaused('build-1', true)).toBe(true);
  const paused = queue.snapshot();

  const resumedWorld = createHome();
  const resumedInventory = new Inventory({ ironOre: 0, ironBar: 1 });
  const resumed = new BuildQueue(resumedInventory, resumedWorld);
  resumed.restoreGeometry(paused);
  resumed.restore(paused);
  const resumedWorker = new Journey(resumedWorld, {
    id: 'test-builder',
    name: 'Builder',
    speed: 3,
    position: worker.position,
  });
  resumedWorker.restore(worker.snapshot());
  eachTick(resumed, resumedWorker, () => resumed.snapshot().completed?.length === 1);
  expect(resumed.snapshot().completed?.[0]?.id).toBe('build-2');
  expect(resumed.snapshot().orders[0]).toEqual(paused.orders[0]);
  expect(resumed.setPaused('build-1', false)).toBe(true);
  eachTick(resumed, resumedWorker, () => resumed.rows.length === 0);
  expect(resumed.snapshot().completed?.map(({ id }) => id)).toEqual(['build-2', 'build-1']);
  expect(resumedInventory.view('ironBar').total).toBe(0);
});

test('reloading conflicting sites or duplicate carried loads keeps the active queue intact', () => {
  const { queue, inventory } = setup();
  queue.add('workshop');
  const before = queue.snapshot();
  const [first, second] = before.orders;
  if (!first?.placement || !second) throw new Error('Missing saved sites');
  const conflict = { ...second, placement: first.placement };
  expect(() => queue.restore({ ...before, orders: [first, conflict] })).toThrow(
    'Invalid saved construction site',
  );
  expect(() =>
    queue.restore({
      ...before,
      orders: [first, conflict].map((entry) => ({ ...entry, stage: 'carrying', progress: 0 })),
    })).toThrow('Multiple saved construction loads');
  expect(queue.snapshot()).toEqual(before);
  expect(inventory.view('ironBar').reserved).toBe(2);
});

test('relocation preserves section identity, pending sites and stock across a save', () => {
  const { queue, inventory, world } = setup();
  const placement = queue.snapshot().orders[0]?.placement;
  if (!placement) throw new Error('Missing original build');
  const previous = { ...placement, id: 'build-1', kind: 'workshop' as const };
  const built = { nextId: 2, orders: [], completed: [previous] };
  queue.restoreGeometry(built);
  queue.restore(built);
  queue.add('storage');
  const pending = queue.suggested('build-2');
  if (!pending) throw new Error('Missing pending site');
  expect(queue.place('build-2', pending)).toBe(true);
  const before = queue.snapshot();
  const stock = inventory.view('ironBar');

  const occupied = { ...placement, x: world.rooms[0]?.x ?? 0, y: world.rooms[0]?.y ?? 0 };
  expect(queue.relocate('build-1', occupied, () => true)).toBe(false);
  expect(queue.relocate('build-1', pending, () => true)).toBe(false);
  const positions = [-1, 1, -2, 2, -3, 3].flatMap((offset) => [
    { ...placement, x: placement.x + offset },
    { ...placement, y: placement.y + offset },
  ]);
  const destination = positions.find((point) => queue.relocationPreview('build-1', point));
  if (!destination) throw new Error('Missing relocation');
  expect(queue.relocate('build-1', destination, () => false)).toBe(false);
  expect(queue.snapshot()).toEqual(before);
  expect(queue.relocate('build-1', destination, () => true)).toBe(true);
  const saved = queue.snapshot();
  expect(saved.completed).toEqual([{ ...previous, ...destination }]);
  expect(saved.orders).toEqual(before.orders);
  expect(inventory.view('ironBar')).toEqual(stock);

  const loadedWorld = createHome();
  const loaded = new BuildQueue(new Inventory({ ironOre: 0, ironBar: 2 }), loadedWorld);
  loaded.restoreGeometry(saved);
  loaded.restore(saved);
  expect(loaded.snapshot()).toEqual(saved);
  expect(loadedWorld.rooms).toEqual(world.rooms);
});
