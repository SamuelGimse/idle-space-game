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
