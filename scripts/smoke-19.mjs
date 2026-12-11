import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
  stationFor,
} from '../src/content/home.ts';
import {
  smeltIron,
} from '../src/content/recipes.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

const step = 1 / 30;
const reachable = () => true;
const zero = { total: 0, reserved: 0, available: 0 };
const one = { total: 1, reserved: 0, available: 1 };
const reserved = { total: 1, reserved: 1, available: 0 };

function next(orders, action) {
  const task = orders.nextTransport(reachable);
  assert.equal(task?.action, action);
  return task;
}

function arriveOnce(orders, action) {
  const task = next(orders, action);
  assert.equal(orders.arrive(task), true);
  assert.equal(orders.arrive(task), false);
}

function assertBalance(orders, units) {
  assert.equal(
    orders.stock('ironOre').total +
      orders.stock('ironBar').total +
      Number(orders.carriedMaterial !== null) +
      orders.furnaceOre +
      orders.furnaceBars,
    units,
  );
}

function setup() {
  const world = createHome();
  const session = new CrewSession(world);
  return { world, session };
}

function tick(world, session) {
  session.tick(step);
  const callum = new Set(session.travel.reservedTiles.map(tileKey));
  for (const tile of session.travel.reservedTiles) assert.ok(isWalkable(world, tile));
  for (const tile of session.ellie.travel.reservedTiles) {
    assert.ok(isWalkable(world, tile));
    assert.ok(!callum.has(tileKey(tile)), 'Actors share ' + tileKey(tile));
  }
  const summary = session.productionSummary;
  const inFurnace = /Furnace: (\d+) ore \/ (\d+) bar/.exec(summary);
  assert.ok(inFurnace);
  const count =
    session.ironOre.total +
    session.ironBars.total +
    Number(session.carriedMaterial !== null) +
    Number(inFurnace[1]) +
    Number(inFurnace[2]);
  assert.equal(count, 1, 'Material conservation');
}

function until(world, session, condition, seconds = 180) {
  for (let index = 0; index < seconds * 30; index++) {
    if (condition()) return;
    tick(world, session);
  }
  assert.ok(condition(), 'Timed out: ' + session.status + ' / ' + session.productionSummary);
}

function run(world, session, seconds) {
  for (let index = 0; index < seconds * 30; index++) tick(world, session);
}

function between(world, a, b) {
  const door = world.doors.find(
    (candidate) => candidate.roomIds.includes(a) && candidate.roomIds.includes(b),
  );
  assert.ok(door);
  return door;
}

test('14: only a reserved order can schedule collection, and both stations must be reachable', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 0 });
  orders.submit('A');
  assert.equal(orders.nextTransport(reachable), null);
  const stocked = new ProductionOrders();
  stocked.submit('A');
  stocked.submit('B');
  assert.equal(
    stocked.nextTransport((id) => id === 'coffin'),
    null,
  );
  const task = next(stocked, 'collect-ore');
  assert.equal(task.orderId, 'A');
  assert.equal(stocked.arrive({ ...task, orderId: 'B' }), false);
  assert.equal(stocked.arrive({ ...task, stationId: 'furnace' }), false);
  assert.deepEqual(stocked.stock('ironOre'), reserved);
});

test('15–19: all transfers are exactly once and smelting uses test power and elapsed time', () => {
  const orders = new ProductionOrders();
  orders.submit('A');
  orders.submit('B');
  arriveOnce(orders, 'collect-ore');
  assert.deepEqual(orders.stock('ironOre'), zero);
  assert.equal(orders.carriedMaterial, 'ironOre');
  assert.equal(orders.cancel('A'), false);
  assertBalance(orders, 1);
  arriveOnce(orders, 'deliver-ore');
  assert.equal(orders.carriedMaterial, null);
  assert.equal(orders.furnaceOre, 1);
  assert.equal(orders.nextTransport(reachable), null);
  orders.tick(100, false);
  assert.equal(orders.get('A').progressSeconds, 0);
  orders.tick(smeltIron.durationSeconds - 0.5);
  assert.equal(orders.furnaceBars, 0);
  assert.deepEqual(orders.stock('ironBar'), zero);
  orders.tick(0.5);
  assert.equal(orders.furnaceOre, 0);
  assert.equal(orders.furnaceBars, 1);
  orders.tick(1000);
  assertBalance(orders, 1);
  arriveOnce(orders, 'collect-bar');
  assert.equal(orders.carriedMaterial, 'ironBar');
  assert.equal(orders.furnaceBars, 0);
  assertBalance(orders, 1);
  arriveOnce(orders, 'deliver-bar');
  assert.deepEqual(orders.stock('ironBar'), one);
  assert.equal(orders.completed, 1);
  assert.equal(orders.submit('A').status, 'completed');
  assert.equal(orders.get('B').status, 'waiting-materials');
  assert.equal(orders.cancel('A'), false);
  assertBalance(orders, 1);
});

test('single furnace serialises multiple reserved units, without double loading', () => {
  const orders = new ProductionOrders({ ironOre: 5, ironBar: 0 });
  for (const id of ['A', 'B', 'C', 'D', 'E', 'F']) orders.submit(id);
  for (const id of ['A', 'B', 'C', 'D', 'E']) {
    assert.equal(next(orders, 'collect-ore').orderId, id);
    arriveOnce(orders, 'collect-ore');
    arriveOnce(orders, 'deliver-ore');
    orders.tick(smeltIron.durationSeconds);
    arriveOnce(orders, 'collect-bar');
    arriveOnce(orders, 'deliver-bar');
    assertBalance(orders, 5);
  }
  assert.equal(orders.completed, 5);
  assert.equal(orders.stock('ironBar').total, 5);
  assert.equal(orders.get('F').status, 'waiting-materials');
  assert.equal(orders.nextTransport(reachable), null);
});

test('14–19: physical pickup, dropoff, processing, output pickup and return at use points', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  tick(world, session);
  assert.equal(session.director.transport?.action, 'collect-ore');
  assert.deepEqual(session.ironOre, reserved);
  until(world, session, () => session.carriedMaterial === 'ironOre');
  assert.deepEqual(world.astronaut.position, stationFor('coffin').tiles[0]);
  assert.deepEqual(session.ironOre, zero);
  until(world, session, () => session.furnaceWorking);
  assert.deepEqual(world.astronaut.position, stationFor('furnace').tiles[0]);
  assert.equal(session.carriedMaterial, null);
  until(world, session, () => session.carriedMaterial === 'ironBar');
  assert.deepEqual(world.astronaut.position, stationFor('furnace').tiles[0]);
  assert.deepEqual(session.ironBars, zero);
  until(world, session, () => session.ironBars.total === 1);
  assert.deepEqual(world.astronaut.position, stationFor('coffin').tiles[0]);
  assert.equal(session.carriedMaterial, null);
  assert.equal(session.productionRows.length, 1);
  assert.equal(session.productionRows[0].id, 'B');
  run(world, session, 100);
  assert.deepEqual(session.ironBars, one);
});

test('14: closed door blocks collection without monopolising Callum; reopening resumes', () => {
  const { world, session } = setup();
  const door = between(world, 'workshop', 'storage');
  assert.ok(session.toggleDoor(door));
  session.requestSmeltIron('A');
  session.director.enqueue('pilotSeat', 'high');
  run(world, session, 20);
  assert.deepEqual(session.ironOre, reserved);
  assert.equal(session.carriedMaterial, null);
  assert.ok(session.director.finished > 0);
  assert.equal(session.director.transport, null);
  assert.ok(session.toggleDoor(door));
  until(world, session, () => session.ironBars.total === 1);
});

test('13–15: cancelling during walk promotes B, never consumes A twice', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  run(world, session, 1);
  assert.equal(session.director.transport?.orderId, 'A');
  assert.equal(session.cancelProduction('A'), true);
  assert.equal(session.director.transport, null);
  assert.equal(session.productionRows[0].id, 'B');
  assert.equal(session.requestSmeltIron('A'), true);
  until(world, session, () => session.carriedMaterial === 'ironOre');
  assert.equal(session.cancelProduction('B'), false);
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.productionRows.length, 0);
});

test('16: closing a route after collection and a family break preserve the same carried unit', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  until(world, session, () => session.carriedMaterial === 'ironOre');
  const door = between(world, 'smelter', 'storage');
  assert.ok(session.toggleDoor(door));
  session.director.setClock(750);
  run(world, session, 20);
  assert.equal(session.director.phase, 'play-break');
  assert.equal(session.carriedMaterial, 'ironOre');
  assert.equal(session.furnaceWorking, false);
  assert.ok(session.toggleDoor(door));
  until(world, session, () => session.ironBars.total === 1);
});

test('18–19: furnace finishes during bedtime and output is not collected until work resumes', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  until(world, session, () => session.furnaceWorking);
  session.director.setClock(1080);
  run(world, session, 12);
  assert.equal(session.furnaceWorking, false);
  assert.equal(session.director.phase, 'ellie-bedtime');
  assert.equal(session.productionRows[0].status, 'Iron bar ready for collection');
  assert.deepEqual(session.ironBars, zero);
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.director.childSleeping, true);
});

test('overnight: stored load survives sleep and completes after wake-up', () => {
  const { world, session } = setup();
  session.requestSmeltIron('A');
  until(world, session, () => session.carriedMaterial === 'ironOre');
  session.director.setClock(0);
  run(world, session, 60);
  assert.equal(session.carriedMaterial, 'ironOre');
  assert.equal(session.director.phase, 'sleep');
  assert.equal(session.travel.active?.id, 'bed');
  session.director.setClock(420);
  until(world, session, () => session.ironBars.total === 1);
});
