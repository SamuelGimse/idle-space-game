import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
} from '../src/content/home.ts';
import {
  SimulationClock,
  simulationStep,
} from '../src/sim/clock.ts';
import {
  acceleration,
  maximumSpeed,
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  importCheckpoint,
  nextCheckpoint,
  parseCheckpoint,
  restoreCheckpoint,
  SessionPersistence,
} from '../src/sim/saveSlot.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  generateSector,
  sectorSize,
  Universe,
} from '../src/sim/universe.ts';

function setup(ore = 0) {
  const session = new CrewSession(createHome(), undefined, ore);
  session.setTransportPolicy('auto');
  return session;
}

function until(session, predicate, duration = 180) {
  for (let step = 0; step < duration / simulationStep; step++) {
    if (predicate()) return;
    session.tick(simulationStep);
  }
  assert.ok(
    predicate(),
    `${session.flightSummary} / ${session.navigationSummary} / ${session.status}`,
  );
}

function fly(session, id) {
  session.setCourse(id);
  until(session, () => session.systems.autoTarget === null, 240);
  assert.equal(session.systems.speed, 0);
  assert.equal(session.systems.enginesOn, false);
  assert.ok(session.systems.withinRange(id));
}

test('33: checkpoint restores exact time and position; no offline elapsed time', () => {
  const session = setup(3);
  for (let i = 0; i < 180; i++) session.tick(simulationStep);
  const saved = session.snapshot();
  const fresh = setup();
  assert.ok(restoreCheckpoint(fresh, [nextCheckpoint(null, saved)]));
  assert.deepEqual(fresh.snapshot(), saved);
});

test('34: an interrupted or corrupt latest checkpoint falls back to the previous valid state', () => {
  const session = setup(4);
  const first = nextCheckpoint(null, session.snapshot());
  session.requestSmeltIron('A');
  const second = nextCheckpoint(first, session.snapshot());
  assert.equal(second.revision, 2);
  assert.deepEqual(second.previous, first.current);
  second.current.production.stock.ironOre = -1;
  const fresh = setup();
  assert.ok(restoreCheckpoint(fresh, [second]));
  assert.deepEqual(fresh.snapshot(), first.current);
  assert.equal(parseCheckpoint({ version: 99 }), null);
  assert.equal(parseCheckpoint(null), null);
});

test('36: exported checkpoint restores a separate session; invalid input never changes the running game', async () => {
  const session = setup(12);
  session.requestSmeltIron('A');
  const saved = session.snapshot();
  const fresh = setup();
  await importCheckpoint(fresh, new File([JSON.stringify(saved)], 'save.json'));
  assert.deepEqual(fresh.snapshot(), saved);
  await assert.rejects(importCheckpoint(fresh, new File(['{broken'], 'broken.json')));
  await assert.rejects(
    importCheckpoint(fresh, new File([JSON.stringify({ ...saved, version: 99 })], 'invalid.json')),
  );
  const corrupt = structuredClone(saved);
  corrupt.production.stock.ironOre = -2;
  await assert.rejects(
    importCheckpoint(fresh, new File([JSON.stringify(corrupt)], 'invalid.json')),
  );
  assert.deepEqual(fresh.snapshot(), saved);
});

test('37: deterministic sectors in either traversal order, including negative coordinates and return', () => {
  const a = new Universe();
  const b = new Universe();
  const coordinates = [
    [2, 1],
    [-3, -4],
    [2, -2],
    [50, 60],
    [-50, 80],
  ];
  const first = coordinates.map(([x, y]) => generateSector(x, y));
  for (const [x, y] of [...coordinates].reverse())
    b.around({ x: x * sectorSize + 2048, y: y * sectorSize + 2048 }, 2048);
  for (const [index, [x, y]] of coordinates.entries()) {
    assert.deepEqual(generateSector(x, y), first[index]);
    const nearby = a.around({ x: x * sectorSize + 2048, y: y * sectorSize + 2048 }, 2048);
    assert.deepEqual(
      nearby,
      b.around({ x: x * sectorSize + 2048, y: y * sectorSize + 2048 }, 2048),
    );
    assert.equal(
      nearby.some((target) => target.id === `sector:${x}:${y}:asteroid`),
      first[index].some((target) => target.kind === 'asteroid'),
    );
  }
});

test('38: depleted asteroid disappears, remains depleted after sector eviction and reload', () => {
  const universe = new Universe();
  const asteroid = generateSector(2, 0).find((target) => target.kind === 'asteroid');
  assert.ok(asteroid);
  const total = universe.remaining(asteroid.id);
  for (let i = 0; i < total; i++) assert.ok(universe.consume(asteroid.id));
  assert.equal(universe.consume(asteroid.id), false);
  assert.ok(!universe.around(asteroid.position, 100).some((target) => target.id === asteroid.id));
  for (let i = 3; i < 290; i++) universe.around({ x: i * sectorSize, y: 500 }, 200);
  const restored = new Universe();
  restored.restore(universe.snapshot());
  assert.equal(restored.remaining(asteroid.id), 0);
  assert.ok(!restored.around(asteroid.position, 100).some((target) => target.id === asteroid.id));
});

test('39: upgrading radar reveals a distant derelict and persists its coordinates', () => {
  const session = setup();
  session.systems.universe.scan({ x: 0, y: 0 });
  const id = 'sector:0:0:wreck';
  assert.ok(!session.systems.universe.knownIds.includes(id));
  assert.ok(session.upgradeRadar());
  assert.ok(session.systems.universe.knownIds.includes(id));
  const target = session.systems.target(id);
  assert.ok(target);
  const saved = session.snapshot();
  const restored = setup();
  restored.restore(saved);
  assert.deepEqual(restored.systems.target(id), target);
  assert.ok(restored.systems.universe.knownIds.includes(id));
});

test('40: moving planet, orbital collection and deeper resources with collector upgrade', () => {
  const session = setup();
  const id = 'sector:0:0:planet';
  const target = session.systems.target(id);
  assert.ok(target);
  assert.notDeepEqual(session.systems.universe.target(id, 60).position, target.position);
  fly(session, id);
  const stock = session.systems.universe.remaining(id);
  assert.equal(session.mineTarget(id), false);
  assert.ok(session.enterOrbit(id));
  assert.ok(session.mineTarget(id));
  session.tick(119);
  assert.equal(session.ironOre.total, 0);
  until(session, () => !session.exploration.mining, 2);
  assert.equal(session.ironOre.total, 1);
  assert.equal(session.systems.orbitTarget, id);
  assert.equal(session.systems.universe.remaining(id), stock - 1);
  assert.ok(session.upgradeCollector());
  assert.equal(session.systems.universe.remaining(id), stock - 1 + target.deepStock);
  const copy = setup();
  copy.restore(session.snapshot());
  assert.equal(copy.ironOre.total, 1);
  assert.equal(copy.systems.universe.remaining(id), stock - 1 + target.deepStock);
  assert.deepEqual(copy.systems.target(id), session.systems.target(id));
});

test('flight: acceleration, coast, saved momentum, braking and stationary engines', () => {
  const systems = new ShipSystems(createHome());
  assert.equal(systems.enginesOn, false);
  systems.manualRequested = true;
  systems.setKey('KeyD', true);
  systems.tick(1, true);
  assert.ok(Math.abs(systems.speed - acceleration) < 1e-6);
  assert.ok(Math.abs(systems.position.x - acceleration / 2) < 1e-6);
  assert.ok(systems.enginesOn);
  systems.setKey('KeyD', false);
  const start = systems.position.x;
  const speed = systems.speed;
  systems.tick(2, true);
  assert.ok(Math.abs(systems.position.x - start - speed * 2) < 1e-6);
  assert.ok(!systems.enginesOn);
  const fresh = new ShipSystems(createHome());
  fresh.restore(systems.snapshot());
  assert.deepEqual(fresh.velocity, systems.velocity);
  assert.deepEqual(fresh.position, systems.position);
  fresh.brake();
  fresh.tick(2, true);
  assert.equal(fresh.speed, 0);
  assert.equal(fresh.enginesOn, false);
  assert.ok(fresh.stopped);
});

function crashSetup() {
  const session = setup();
  const saved = session.snapshot();
  saved.systems.position = { x: 600, y: -120 };
  saved.systems.velocity = { x: maximumSpeed, y: 0 };
  session.restore(saved);
  return session;
}

test('41: collision damages furnace, empty storage does not prevent Callum repairing it', () => {
  const session = crashSetup();
  until(session, () => session.systems.furnaceDamaged, 15);
  assert.ok(!session.systems.furnacePowered);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.ironBars.total, 0);
  assert.ok(session.systems.collisions >= 1);
  const copy = setup();
  copy.restore(session.snapshot());
  assert.ok(copy.systems.furnaceDamaged);
  until(copy, () => !copy.systems.furnaceDamaged, 60);
  assert.ok(copy.systems.furnacePowered);
  assert.equal(copy.ironOre.total, 0);
  assert.equal(copy.ironBars.total, 0);
});

test('42: continuous and caught-up simulation detect the same impact and preserve identical state', () => {
  const continuous = crashSetup();
  const delayed = crashSetup();
  const a = new SimulationClock(0);
  const b = new SimulationClock(0);
  for (let ms = 100; ms <= 30_000; ms += 100) a.pump(ms, (dt) => continuous.tick(dt));
  while (b.pump(30_000, (dt) => delayed.tick(dt))) {
    /* drain backlog */
  }
  assert.ok(continuous.systems.collisions > 0);
  assert.deepEqual(continuous.snapshot(), delayed.snapshot());
});

test('35: simulated browser storage and exclusive lock reject a second writer; close saves without offline advancement', async () => {
  const descriptors = new Map(
    ['navigator', 'window', 'document', 'localStorage'].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  const data = new Map();
  const page = new EventTarget();
  const doc = new EventTarget();
  let occupied = false;
  const install = (key, value) =>
    Object.defineProperty(globalThis, key, { configurable: true, value });
  install('navigator', {
    locks: {
      request: async (_name, _options, work) => {
        if (occupied) return work(null);
        occupied = true;
        try {
          return await work({ name: 'home-writer' });
        } finally {
          occupied = false;
        }
      },
    },
  });
  install('window', Object.assign(page, { setInterval, clearInterval }));
  install('document', doc);
  install('localStorage', {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  });
  const first = setup(5);
  const owner = new SessionPersistence(first);
  const second = setup(1);
  const reader = new SessionPersistence(second);
  let resumed;
  try {
    assert.equal(await owner.open(), false);
    assert.equal(owner.writable, true);
    first.requestSmeltIron('A');
    await owner.save();
    assert.equal(await reader.open(), true);
    assert.equal(reader.writable, false);
    assert.deepEqual(second.snapshot(), first.snapshot());
    second.requestSmeltIron('B');
    await assert.rejects(reader.save(), /locked/);
    first.tick(1);
    const beforeClose = first.snapshot();
    owner.dispose();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(occupied, false);
    const fresh = setup();
    resumed = new SessionPersistence(fresh);
    assert.equal(await resumed.open(), true);
    assert.equal(resumed.writable, true);
    assert.deepEqual(fresh.snapshot(), beforeClose);
  } finally {
    owner.dispose();
    reader.dispose();
    resumed?.dispose();
    await new Promise((resolve) => setImmediate(resolve));
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
