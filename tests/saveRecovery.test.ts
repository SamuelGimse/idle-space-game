import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  type Checkpoint,
  nextCheckpoint,
  restoreCheckpoint,
  SessionPersistence,
} from '../src/sim/saveSlot.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function sessionWithOre(ore: number): CrewSession {
  return new CrewSession(createHome(), undefined, ore);
}

test('an in-memory walking preview never opens persistence or adopts the normal checkpoint', async () => {
  const preview = sessionWithOre(0);
  const store = new SessionPersistence(preview, false);
  expect(await store.open()).toBe(false);
  expect(await store.load()).toBe(false);
  expect(store.writable).toBe(false);
  await expect(store.save()).rejects.toThrow('Local save is locked');
  expect(preview.ironOre.total).toBe(0);
});

function checkpoint(revision: number, ore: number, backup: number | null = null): Checkpoint {
  return {
    version: 1,
    revision,
    current: sessionWithOre(ore).snapshot(),
    previous: backup === null ? null : sessionWithOre(backup).snapshot(),
  };
}

function corrupt(record: Checkpoint): Checkpoint {
  Object.assign(record.current.production.stock, { ironOre: -1 });
  return record;
}

test('valid current checkpoint wins over a backup at the same effective revision', () => {
  const journal = corrupt(checkpoint(5, 9, 3));
  const database = checkpoint(4, 8, 2);
  for (const reverse of [false, true]) {
    const records = reverse ? [database, journal] : [journal, database];
    const live = sessionWithOre(0);
    const restored = restoreCheckpoint(live, records);
    expect(live.ironOre.total).toBe(8);
    expect(restored?.revision).toBe(5);
    expect(restored?.previous).toEqual(database.previous);
    if (!restored) throw new Error('Expected valid recovery');
    expect(nextCheckpoint(restored, live.snapshot()).revision).toBe(6);
  }
});

test('newer valid backup wins over a genuinely older current snapshot', () => {
  const live = sessionWithOre(0);
  const restored = restoreCheckpoint(live, [checkpoint(2, 7), corrupt(checkpoint(5, 9, 6))]);
  expect(live.ironOre.total).toBe(6);
  expect(restored?.revision).toBe(5);
  expect(restored?.previous).toBeNull();
});

test('normal recovery retains the existing backup', () => {
  const live = sessionWithOre(0);
  const newest = checkpoint(4, 8, 7);
  const restored = restoreCheckpoint(live, [newest]);
  expect(restored?.previous).toEqual(newest.previous);
  expect(live.snapshot()).toEqual(newest.current);
});

test('all corrupt candidates leave the running game unchanged', () => {
  const live = sessionWithOre(4);
  const before = live.snapshot();
  const records = [corrupt(checkpoint(4, 8)), corrupt(checkpoint(3, 7))];
  expect(restoreCheckpoint(live, records)).toBeNull();
  expect(live.snapshot()).toEqual(before);
});
