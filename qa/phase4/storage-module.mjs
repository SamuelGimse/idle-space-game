import {
  deepStrictEqual,
  equal,
  rejects,
} from 'node:assert/strict';
import {
  File,
} from 'node:buffer';
import {
  createHash,
} from 'node:crypto';
import {
  readFile,
} from 'node:fs/promises';
import {
  resolve,
} from 'node:path';
import {
  default as process,
} from 'node:process';
import {
  test,
} from 'node:test';
import {
  pathToFileURL,
} from 'node:url';

const recoveryRoot = resolve(process.env.IDLE_SPACE_RECOVERY_ROOT ?? 'recovery');
const expectedHashes = {
  '42d': '95c5f7c96907074f85fb3504679435619de8d7cc',
  '42e': '6d76e595ccbd8a482d6a15b1eccaeacd93dee109',
};

function snapshot(value, layout = 'home-v4') {
  return { version: 1, layout, value };
}

function fixtureSession(layoutId = 'home-v4') {
  return {
    layoutId,
    value: 0,
    snapshot() {
      return snapshot(this.value, this.layoutId);
    },
    restore(saved) {
      if (
        saved.version !== 1 ||
        saved.layout !== this.layoutId ||
        !Number.isSafeInteger(saved.value) ||
        saved.value < 0
      ) {
        throw new Error('Invalid fixture state');
      }
      this.value = saved.value;
    },
  };
}

for (const [build, expectedHash] of Object.entries(expectedHashes)) {
  const path = resolve(recoveryRoot, build, 'sim/saveSlot.mjs');
  const bytes = await readFile(path);
  const hash = createHash('sha1')
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest('hex');
  equal(hash, expectedHash, `Unexpected recovery bytes for ${build}`);
  const {
    SessionPersistence,
    importCheckpoint,
    nextCheckpoint,
    parseCheckpoint,
    restoreCheckpoint,
  } = await import(pathToFileURL(path).href);

  test(`${build}: checkpoint revision and backup`, () => {
    const first = nextCheckpoint(null, snapshot(1));
    const second = nextCheckpoint(first, snapshot(2));
    deepStrictEqual(second, {
      version: 1,
      revision: 2,
      current: snapshot(2),
      previous: snapshot(1),
    });
    deepStrictEqual(parseCheckpoint(second), second);
  });

  test(`${build}: reject invalid checkpoint envelopes`, () => {
    for (const value of [
      null,
      'invalid',
      {},
      { version: 2, revision: 1, current: snapshot(1) },
      { version: 1, revision: 0, current: snapshot(1) },
      { version: 1, revision: 1.5, current: snapshot(1) },
      { version: 1, revision: 1, current: null },
    ]) {
      equal(parseCheckpoint(value), null);
    }
  });

  test(`${build}: newer valid checkpoint wins regardless of input order`, () => {
    const session = fixtureSession();
    const first = nextCheckpoint(null, snapshot(1));
    const second = nextCheckpoint(first, snapshot(2));
    const restored = restoreCheckpoint(session, [first, second]);
    equal(session.value, 2);
    equal(restored.revision, 2);
  });

  test(`${build}: corrupt newest state recovers previous`, () => {
    const session = fixtureSession();
    const first = nextCheckpoint(null, snapshot(4));
    const second = nextCheckpoint(first, { ...snapshot(5), version: 99 });
    const restored = restoreCheckpoint(session, [first, second]);
    equal(session.value, 4);
    deepStrictEqual(restored.current, snapshot(4));
    equal(restored.previous, null);
  });

  test(`${build}: all-invalid fixture states preserve running state`, () => {
    const session = fixtureSession();
    session.value = 7;
    const invalid = nextCheckpoint(null, snapshot(-1));
    equal(restoreCheckpoint(session, [invalid]), null);
    equal(session.value, 7);
  });

  test(`${build}: import valid portable fixture`, async () => {
    const session = fixtureSession();
    const file = new File([JSON.stringify(snapshot(8))], 'valid.json');
    await importCheckpoint(session, file);
    equal(session.value, 8);
  });

  test(`${build}: reject invalid and oversized portable imports`, async () => {
    const session = fixtureSession();
    session.value = 9;
    for (const payload of [
      'not json',
      'null',
      JSON.stringify({ ...snapshot(3), version: 99 }),
      JSON.stringify(snapshot(-1)),
      JSON.stringify(snapshot(3, 'home-v3')),
      ' '.repeat(5_000_001),
    ]) {
      await rejects(importCheckpoint(session, new File([payload], 'invalid.json')));
      equal(session.value, 9);
    }
  });

  test(`${build}: modular and legacy slot, journal and lock names`, () => {
    const modular = new SessionPersistence(fixtureSession());
    const legacy = new SessionPersistence(fixtureSession('home-v3'));
    const prefix = build === '42e' ? 'idle-space-game:42e-meals' : 'idle-space-game';
    equal(modular.slot, 'home-checkpoint-v1:modular');
    equal(legacy.slot, 'home-checkpoint-v1');
    equal(modular.journal, `${prefix}:home-checkpoint-v1:modular`);
    equal(legacy.journal, `${prefix}:home-checkpoint-v1`);
    equal(modular.lock, `${prefix}:home-writer:modular`);
    equal(legacy.lock, `${prefix}:home-writer`);
    equal(modular.writable, false);
  });
}
