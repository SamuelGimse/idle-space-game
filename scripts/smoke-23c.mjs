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
  buildLighting,
} from '../src/render/light.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

const delta = 1 / 30;
function step(world, session) {
  session.tick(delta);
  const reserved = new Set();
  for (const actor of [session.travel, session.ellie.travel, session.bot.travel]) {
    for (const point of actor.reservedTiles) {
      assert.ok(isWalkable(world, point), 'Actor left the walkable deck');
      const key =
        actor === session.bot.travel ? `bot:${tileKey(point)}` : `human:${tileKey(point)}`;
      assert.ok(!reserved.has(key), 'Shared actor tile ' + key);
      reserved.add(key);
    }
  }
  const active = session
    .snapshot()
    .production.orders.filter((order) =>
      ['carrying-ore', 'smelting', 'ready-output', 'carrying-bar'].includes(order.status));
  assert.equal(session.ironOre.total + session.ironBars.total + active.length, 20);
}

test('Pip roams when idle, then prioritises material transport while Callum works', () => {
  let world = createHome();
  let session = new CrewSession(world, undefined, 20);
  const positions = new Set();
  for (let i = 0; i < 45 / delta; i++) {
    step(world, session);
    positions.add(tileKey(session.bot.travel.position));
  }
  assert.ok(positions.size > 3, 'Pip never explored the ship');
  assert.ok(session.toggleBot());
  assert.ok(session.director.enqueue('tools'));
  assert.ok(session.requestSmeltIron('A'));
  assert.ok(session.requestSmeltIron('B'));
  let sawCargo = false;
  for (let i = 0; i < 240 / delta && session.ironBars.total < 2; i++) {
    step(world, session);
    sawCargo ||= session.botCargo !== null;
    if (i === 500) {
      const saved = session.snapshot();
      world = createHome();
      session = new CrewSession(world, undefined, 20);
      session.restore(saved);
    }
  }
  assert.ok(sawCargo);
  assert.equal(session.ironOre.total, 18);
  assert.equal(session.ironBars.total, 2);
  assert.equal(session.director.finished, 1);
  assert.equal(session.productionRows.length, 0);
  const resumed = new Set();
  for (let i = 0; i < 60 / delta; i++) {
    step(world, session);
    resumed.add(tileKey(session.bot.travel.position));
  }
  assert.ok(resumed.size > 3, 'Pip did not resume roaming after delivery');
});

test('Legacy save without patrol metadata restores without refilling ore', () => {
  const old = new CrewSession(createHome());
  const snapshot = old.snapshot();
  delete snapshot.pip.idleSeconds;
  delete snapshot.pip.patrolIndex;
  delete snapshot.pip.retrySeconds;
  const current = new CrewSession(createHome(), undefined, 20);
  current.restore(snapshot);
  assert.equal(current.ironOre.total, 1);
  assert.equal(current.snapshot().pip.patrolIndex, 0);
});

test('Independent lamp drift and reduced-effects mode are deterministic', () => {
  const illuminate = buildLighting(
    32,
    16,
    [
      { x: 5, y: 8, radius: 6, rgb: [1, 0.6, 0.3], driftPhase: 0 },
      { x: 25, y: 8, radius: 6, rgb: [1, 0.6, 0.3], driftPhase: Math.PI },
    ],
    [],
  );
  const sample = (time, reduced) => {
    const pixels = new Uint8ClampedArray(32 * 16 * 4).fill(120);
    illuminate(pixels, time, 0.4, undefined, undefined, reduced);
    return pixels;
  };
  const time = Math.PI / (2 * 0.85);
  const left = (8 * 32 + 5) * 4;
  const right = (8 * 32 + 25) * 4;
  const bright = sample(time, false);
  const dim = sample(time + Math.PI / 0.85, false);
  assert.ok(bright[left] > dim[left]);
  assert.ok(bright[right] < dim[right]);
  assert.deepEqual(sample(0, true), sample(8, true));
});
