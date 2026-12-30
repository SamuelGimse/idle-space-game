import {
  afterEach,
  beforeEach,
  expect,
  test,
  vi,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  type Checkpoint,
  SessionPersistence,
} from '../src/sim/saveSlot.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

const journal = 'idle-space-game:home-checkpoint-v1';

function deferred() {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

class Locks {
  held = false;
  acquired = 0;
  released = 0;
  nextGrant: Promise<void> | undefined;

  async request(
    _name: string,
    _options: unknown,
    callback: (lock: object | null) => Promise<void>,
  ): Promise<void> {
    const gate = this.nextGrant;
    this.nextGrant = undefined;
    await gate;
    const lock = this.held ? null : {};
    if (lock) {
      this.held = true;
      this.acquired++;
    }
    try {
      await callback(lock);
    } finally {
      if (lock) {
        this.held = false;
        this.released++;
      }
    }
  }
}

class Database {
  readonly records = new Map<string, Checkpoint>();
  readonly writes: (() => void)[] = [];
  readonly reads: (() => void)[] = [];
  holdWrites = false;
  holdReads = false;

  open() {
    const request = {
      result: this,
      onsuccess: null as (() => void) | null,
      onerror: null,
      onblocked: null,
      onupgradeneeded: null,
    };
    queueMicrotask(() => request.onsuccess?.());
    return request;
  }

  close(): void {}

  transaction() {
    const transaction = {
      oncomplete: null as (() => void) | null,
      onabort: null,
      onerror: null,
      objectStore: () => ({
        get: (key: string) => {
          const request = { result: structuredClone(this.records.get(key)) };
          const finish = () => transaction.oncomplete?.();
          if (this.holdReads) this.reads.push(finish);
          else queueMicrotask(finish);
          return request;
        },
        put: (record: Checkpoint, key: string) => {
          const finish = () => {
            this.records.set(key, structuredClone(record));
            transaction.oncomplete?.();
          };
          if (this.holdWrites) this.writes.push(finish);
          else queueMicrotask(finish);
        },
      }),
    };
    return transaction;
  }
}

let locks: Locks;
let database: Database;
let storage: Map<string, string>;
const stores: SessionPersistence[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  locks = new Locks();
  database = new Database();
  storage = new Map();
  vi.stubGlobal('navigator', { locks });
  vi.stubGlobal('indexedDB', database);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), {
      setInterval,
      clearInterval,
    }),
  );
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
});

async function settle(): Promise<void> {
  for (let i = 0; i < 50; i++) await Promise.resolve();
}

afterEach(async () => {
  database.holdWrites = false;
  for (const finish of database.writes.splice(0)) finish();
  for (const store of stores.splice(0)) store.dispose();
  for (const finish of database.reads.splice(0)) finish();
  await settle();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function create(ore = 3) {
  const session = new CrewSession(createHome(), undefined, ore);
  const persistence = new SessionPersistence(session);
  stores.push(persistence);
  return { session, persistence };
}

function transition(type: 'pagehide' | 'pageshow', persisted = true): void {
  const event = new Event(type);
  Object.defineProperty(event, 'persisted', { value: persisted });
  window.dispatchEvent(event);
}

function stored(): Checkpoint {
  return JSON.parse(storage.get(journal) ?? 'null') as Checkpoint;
}

test('a cached writer resumes manual saves and one autosave timer after Back', async () => {
  const { session, persistence } = create();
  await persistence.open();
  await persistence.save();
  expect(persistence.writable).toBe(true);
  expect(vi.getTimerCount()).toBe(1);
  transition('pagehide');
  expect(persistence.writable).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  transition('pageshow');
  await persistence.open();
  expect(persistence.writable).toBe(true);
  expect(vi.getTimerCount()).toBe(1);
  session.restore(new CrewSession(createHome(), undefined, 8).snapshot());
  await vi.advanceTimersByTimeAsync(5000);
  expect(stored().current.production.stock.ironOre).toBe(8);
  await expect(persistence.save()).resolves.toBeUndefined();
  transition('pageshow');
  await persistence.open();
  expect(vi.getTimerCount()).toBe(1);
  expect(locks.acquired - locks.released).toBe(1);
});

test('a returned writer adopts a newer tab checkpoint and stays read-only until it can reacquire', async () => {
  const first = create();
  await first.persistence.open();
  transition('pagehide');
  await settle();
  const other = create(9);
  await other.persistence.open();
  other.session.restore(new CrewSession(createHome(), undefined, 9).snapshot());
  await other.persistence.save();
  const newest = stored();
  transition('pageshow');
  await first.persistence.open();
  expect(first.persistence.writable).toBe(false);
  expect(first.session.ironOre.total).toBe(9);
  await expect(first.persistence.save()).rejects.toThrow('Local save is locked');
  expect(stored()).toEqual(newest);
  other.persistence.dispose();
  await settle();
  transition('pagehide');
  transition('pageshow');
  await first.persistence.open();
  expect(first.persistence.writable).toBe(true);
  await first.persistence.save();
  expect(stored().revision).toBeGreaterThan(newest.revision);
  expect(stored().current.production.stock.ironOre).toBe(9);
});

test('cached pages retain the old lease until every queued database write finishes', async () => {
  const { persistence } = create();
  await persistence.open();
  database.holdWrites = true;
  const saving = persistence.save();
  await settle();
  expect(database.writes).toHaveLength(1);
  transition('pagehide');
  transition('pageshow');
  const resumed = persistence.open();
  await settle();
  expect(persistence.writable).toBe(false);
  expect(locks.released).toBe(0);
  database.writes.shift()?.();
  await saving;
  await resumed;
  expect(persistence.writable).toBe(true);
  expect(locks.acquired).toBe(2);
  expect(locks.released).toBe(1);
  await settle();
  expect(locks.held).toBe(true);
  database.holdWrites = false;
  await persistence.save();
  expect(database.records.get('home-checkpoint-v1')).toEqual(stored());
});

test('late grants from an old navigation cannot release the newly acquired lease', async () => {
  const grant = deferred();
  locks.nextGrant = grant.promise;
  const { persistence } = create();
  const opening = persistence.open();
  await settle();
  transition('pagehide');
  transition('pageshow');
  const resumed = persistence.open();
  grant.resolve();
  expect(await opening).toBe(false);
  await resumed;
  await settle();
  expect(persistence.writable).toBe(true);
  expect(locks.acquired).toBe(2);
  expect(locks.released).toBe(1);
  await persistence.save();
  expect(locks.held).toBe(true);
});

test('an asynchronous load cannot revive or mutate a permanently disposed page', async () => {
  const { session, persistence } = create();
  const before = session.snapshot();
  storage.set(
    journal,
    JSON.stringify({
      version: 1,
      revision: 4,
      current: new CrewSession(createHome(), undefined, 9).snapshot(),
      previous: null,
    }),
  );
  database.holdReads = true;
  const opening = persistence.open();
  await settle();
  expect(database.reads).toHaveLength(1);
  transition('pagehide', false);
  database.reads.shift()?.();
  expect(await opening).toBe(false);
  transition('pageshow');
  expect(await persistence.open()).toBe(false);
  expect(persistence.writable).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  expect(session.snapshot()).toEqual(before);
  await settle();
  expect(locks.held).toBe(false);
});

test('a cached page keeps its final checkpoint when the synchronous journal is unavailable', async () => {
  const { session, persistence } = create();
  await persistence.open();
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new Error('Journal blocked');
  });
  session.restore(new CrewSession(createHome(), undefined, 7).snapshot());
  transition('pagehide');
  await settle();
  expect(database.records.get('home-checkpoint-v1')?.current.production.stock.ironOre).toBe(7);
  transition('pageshow');
  await persistence.open();
  expect(session.ironOre.total).toBe(7);
  expect(persistence.writable).toBe(true);
});

test('cached readers keep their own game until a writer lease is actually acquired', async () => {
  locks.held = true;
  storage.set(
    journal,
    JSON.stringify({
      version: 1,
      revision: 1,
      current: new CrewSession(createHome(), undefined, 4).snapshot(),
      previous: null,
    }),
  );
  const { session, persistence } = create();
  await persistence.open();
  expect(persistence.writable).toBe(false);
  expect(session.ironOre.total).toBe(4);
  const divergent = new CrewSession(createHome(), undefined, 11).snapshot();
  divergent.callumWorkFocus = 'construction';
  session.restore(divergent);
  transition('pagehide');
  transition('pageshow');
  await persistence.open();
  expect(persistence.writable).toBe(false);
  expect(session.ironOre.total).toBe(11);
  expect(session.crewProgress.workFocus).toBe('construction');
  expect(stored().current.production.stock.ironOre).toBe(4);

  // Hiding again while the resumed lock request is still pending must not turn
  // the reader into an initial load that replaces its independent game.
  const grant = deferred();
  locks.nextGrant = grant.promise;
  transition('pagehide');
  transition('pageshow');
  await settle();
  transition('pagehide');
  transition('pageshow');
  const resumed = persistence.open();
  grant.resolve();
  await resumed;
  expect(persistence.writable).toBe(false);
  expect(session.ironOre.total).toBe(11);
  expect(session.crewProgress.workFocus).toBe('construction');

  const newer = new CrewSession(createHome(), undefined, 8).snapshot();
  newer.callumWorkFocus = 'research';
  storage.set(journal, JSON.stringify({ version: 1, revision: 2, current: newer, previous: null }));
  locks.held = false;
  transition('pagehide');
  transition('pageshow');
  await persistence.open();
  expect(persistence.writable).toBe(true);
  expect(session.ironOre.total).toBe(8);
  expect(session.crewProgress.workFocus).toBe('research');
  await persistence.save();
  expect(stored().revision).toBeGreaterThan(2);
  expect(stored().current.production.stock.ironOre).toBe(8);
  expect(stored().current.callumWorkFocus).toBe('research');
});
