import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  importCheckpoint,
} from '../src/sim/saveSlot.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function fresh(): CrewSession {
  return new CrewSession(createHome());
}

type Snapshot = ReturnType<CrewSession['snapshot']>;

async function rejectsWithoutChangingLiveGame(saved: Snapshot): Promise<void> {
  const live = fresh();
  expect(live.director.enqueue('coffee')).toBe(true);
  const before = live.snapshot();
  const file = new File([JSON.stringify(saved)], 'invalid-orders.json');
  await expect(importCheckpoint(live, file)).rejects.toThrow('Invalid saved');
  expect(live.snapshot()).toEqual(before);
}

test.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
  'rejects malformed imported manual counter %s before changing live state',
  async (counter) => {
    const saved = fresh().snapshot();
    saved.director.nextId = counter;
    await rejectsWithoutChangingLiveGame(saved);
  },
);

test('rejects a counter which would reuse an existing queued manual ID', async () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  const saved = session.snapshot();
  saved.director.nextId = 1;
  await rejectsWithoutChangingLiveGame(saved);
});

test('rejects duplicate queued manual IDs even with a counter ahead of both', async () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  expect(session.director.enqueue('coffee')).toBe(true);
  const saved = session.snapshot();
  const first = saved.director.orders[0];
  const second = saved.director.orders[1];
  if (!first || !second) throw new Error('Expected two queued orders');
  saved.director.orders = [first, { ...second, id: first.id }];
  await rejectsWithoutChangingLiveGame(saved);
});

test('rejects zero as a queued manual ID without excluding background zero IDs', async () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  const saved = session.snapshot();
  const first = saved.director.orders[0];
  if (!first) throw new Error('Expected queued order');
  saved.director.orders = [{ ...first, id: 0 }];
  await rejectsWithoutChangingLiveGame(saved);
});

test('checks active manual IDs for counter collisions and duplicate queued IDs', async () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  session.tick(1 / 30);
  expect(session.director.enqueue('coffee')).toBe(true);
  const saved = session.snapshot();
  const active = saved.director.activeJob;
  const queued = saved.director.orders[0];
  if (!active || active.source !== 'manual' || !queued) {
    throw new Error('Expected active and queued manual orders');
  }
  const invalidCounter = structuredClone(saved);
  invalidCounter.director.nextId = active.order.id;
  await rejectsWithoutChangingLiveGame(invalidCounter);
  saved.director.orders = [{ ...queued, id: active.order.id }];
  await rejectsWithoutChangingLiveGame(saved);
});

test('a valid restored queue allocates a fresh ID and survives another checkpoint', () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  session.tick(1 / 30);
  expect(session.director.enqueue('coffee')).toBe(true);
  const restored = fresh();
  restored.restore(session.snapshot());
  expect(restored.director.enqueue('tools')).toBe(true);
  const saved = restored.snapshot();
  const ids = [
    ...saved.director.orders.map((order) => order.id),
    ...(saved.director.activeJob?.source === 'manual' ? [saved.director.activeJob.order.id] : []),
  ];
  expect(new Set(ids).size).toBe(3);
  expect(ids.every((id) => id > 0 && id < saved.director.nextId)).toBe(true);
  const reloaded = fresh();
  reloaded.restore(saved);
  expect(reloaded.snapshot()).toEqual(saved);
});

test('manual IDs cannot bypass queue validation through paused background work', async () => {
  const session = fresh();
  expect(session.director.enqueue('garden')).toBe(true);
  const saved = session.snapshot();
  const order = saved.director.orders[0];
  if (!order) throw new Error('Expected queued order');
  saved.director.pausedBackground = [['maintenance:coffee', { source: 'manual', order }]];
  await rejectsWithoutChangingLiveGame(saved);
});

test('background jobs retain their shared zero IDs independently of manual counters', () => {
  const session = fresh();
  session.tick(1 / 30);
  const saved = session.snapshot();
  expect(saved.director.activeJob?.source).toBe('maintenance');
  expect(saved.director.activeJob?.order.id).toBe(0);
  saved.director.pausedBackground = [
    [
      'maintenance:garden',
      {
        source: 'maintenance',
        order: { id: 0, stationId: 'garden', priority: 'low', progressSeconds: 0 },
      },
    ],
  ];
  const restored = fresh();
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  expect(restored.director.enqueue('coffee')).toBe(true);
  const reloaded = fresh();
  reloaded.restore(restored.snapshot());
  expect(reloaded.director.queue[0]?.id).toBe(1);
});

test('an exhausted safe counter cannot enqueue a job that poisons the next save', () => {
  const session = fresh();
  const saved = session.snapshot();
  saved.director.nextId = Number.MAX_SAFE_INTEGER;
  session.restore(saved);
  expect(session.director.enqueue('garden')).toBe(false);
  const restored = fresh();
  restored.restore(session.snapshot());
  expect(restored.snapshot()).toEqual(session.snapshot());
});
