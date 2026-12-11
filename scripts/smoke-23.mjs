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
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

const dt = 1 / 30;

function setup() {
  const world = createHome();
  return { world, session: new CrewSession(world) };
}

function tick(world, session) {
  session.tick(dt);
  const reserved = new Set();
  for (const journey of [session.travel, session.ellie.travel, session.bot.travel]) {
    for (const point of journey.reservedTiles) {
      assert.ok(isWalkable(world, point), 'Actor outside walkable floor');
      const key =
        journey === session.bot.travel ? `bot:${tileKey(point)}` : `human:${tileKey(point)}`;
      assert.ok(!reserved.has(key), 'Overlapping actor reservation: ' + key);
      reserved.add(key);
    }
  }
  const stock = session.snapshot().production;
  const inFlight = stock.orders.filter((order) =>
    ['carrying-ore', 'smelting', 'ready-output', 'carrying-bar'].includes(order.status));
  assert.equal(session.ironOre.total + session.ironBars.total + inFlight.length, 1);
}

function until(world, session, done, seconds = 180) {
  for (let index = 0; index < seconds / dt; index++) {
    if (done()) return;
    tick(world, session);
  }
  assert.fail('Timed out: ' + JSON.stringify(session.snapshot()));
}

function restored(session) {
  const next = setup();
  next.session.restore(JSON.parse(JSON.stringify(session.snapshot())));
  return next;
}

test('20: reload during every physical production stage, no wall-clock or material duplication', () => {
  let { world, session } = setup();
  assert.equal(session.requestSmeltIron('A'), true);
  assert.equal(session.requestSmeltIron('B'), true);
  const milestones = [
    () => session.callumCargo === 'ironOre',
    () => session.furnaceWorking,
    () => session.productionRows[0]?.status === 'Iron bar ready for collection',
    () => session.callumCargo === 'ironBar',
  ];
  for (const milestone of milestones) {
    until(world, session, milestone);
    const before = session.snapshot();
    const clock = session.director.clock;
    ({ world, session } = restored(session));
    assert.equal(session.director.clock, clock);
    assert.deepEqual(session.snapshot().production, before.production);
    assert.deepEqual(session.travel.feet, {
      x:
        before.callum.position.x +
        before.callum.progress *
          ((before.callum.stepEnd?.x ?? before.callum.position.x) - before.callum.position.x),
      y:
        before.callum.position.y +
        before.callum.progress *
          ((before.callum.stepEnd?.y ?? before.callum.position.y) - before.callum.position.y),
    });
  }
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.productionRows[0].id, 'B');
  assert.equal(session.requestSmeltIron('A'), true);
  assert.equal(session.productionRows.length, 1);
});

test('20: mid-edge restore preserves coordinates and reopens the same saved doors', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  until(world, session, () => session.callumCargo === 'ironOre');
  until(world, session, () => session.travel.snapshot().progress > 0.15);
  const door = world.doors.find((item) => item.roomIds.includes('engine'));
  assert.equal(session.toggleDoor(door), true);
  const feet = session.travel.feet;
  const next = restored(session);
  assert.deepEqual(next.session.travel.feet, feet);
  assert.deepEqual(
    next.world.doors.map((item) => item.open),
    world.doors.map((item) => item.open),
  );
  until(next.world, next.session, () => next.session.ironBars.total === 1);
});

test('20: unsupported and overlapping saves leave current session unchanged', () => {
  const { session } = setup();
  const valid = session.snapshot();
  assert.throws(() => session.restore({ ...valid, version: 99 }));
  const corrupt = JSON.parse(JSON.stringify(valid));
  corrupt.ellie.travel.position = corrupt.callum.position;
  assert.throws(() => session.restore(corrupt));
  assert.deepEqual(session.snapshot(), valid);
});

test('21–23: shared PC capacity and build reservations follow queue priority after reload', () => {
  let { session } = setup();
  assert.equal(session.requestSmeltIron('A'), true);
  assert.equal(session.requestBuild('workshop'), true);
  assert.equal(session.requestBuild('storage'), true);
  assert.equal(session.usedCapacity, 3);
  assert.equal(session.requestBuild('storage'), false);
  assert.equal(session.director.enqueue('tools'), false);
  assert.deepEqual(
    session.buildRows.map((order) => order.reserved),
    [false, false],
  );
  session.moveBuild('build-2', 0);
  const reloaded = restored(session);
  const { world } = reloaded;
  session = reloaded.session;
  assert.deepEqual(
    session.buildRows.map((order) => order.id),
    ['build-2', 'build-1'],
  );
  until(world, session, () => session.ironBars.total === 1);
  assert.deepEqual(
    session.buildRows.map((order) => order.reserved),
    [true, false],
  );
  assert.equal(session.ironBars.reserved, 1);
  assert.equal(session.ironBars.available, 0);
  session.moveBuild('build-1', 0);
  assert.deepEqual(
    session.buildRows.map((order) => [order.id, order.reserved]),
    [
      ['build-1', true],
      ['build-2', false],
    ],
  );
  session = restored(session).session;
  assert.equal(session.ironBars.total, 1);
  assert.equal(session.ironBars.reserved, 1);
  assert.equal(session.buildRows[0].id, 'build-1');
  assert.equal(session.cancelBuild('build-1'), true);
  assert.equal(session.buildRows[0].reserved, true);
  assert.equal(session.cancelBuild('build-2'), true);
  assert.deepEqual(session.ironBars, { total: 1, reserved: 0, available: 1 });
});

test('23b: Pip transports the single load and can continue while Callum sleeps, including save/load', () => {
  let { world, session } = setup();
  assert.equal(session.toggleBot(), true);
  session.director.setClock(0);
  session.requestSmeltIron('A');
  until(world, session, () => session.botCargo === 'ironOre');
  assert.equal(session.callumCargo, null);
  assert.equal(session.toggleBot(), false);
  ({ world, session } = restored(session));
  assert.equal(session.bot.enabled, true);
  assert.equal(session.botCargo, 'ironOre');
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.director.phase, 'sleep');
  assert.equal(session.director.transport, null);
  assert.equal(session.botCargo, null);
  assert.equal(session.toggleBot(), true);
});

test('23b: blocked Pip route, cancellation and reassign never consume the reserved ore twice', () => {
  const { world, session } = setup();
  const door = world.doors.find(
    (item) => item.roomIds.includes('smelter') && item.roomIds.includes('storage'),
  );
  assert.equal(session.toggleDoor(door), true);
  session.toggleBot();
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  for (let i = 0; i < 300; i++) tick(world, session);
  assert.equal(session.botCargo, null);
  assert.equal(session.ironOre.reserved, 1);
  assert.equal(session.cancelProduction('A'), true);
  assert.equal(session.toggleDoor(door), true);
  until(world, session, () => session.botCargo === 'ironOre');
  assert.equal(session.productionRows[0].id, 'B');
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.productionRows.length, 0);
});
