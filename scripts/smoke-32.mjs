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
  ActorGroup,
} from '../src/sim/actorGroup.ts';
import {
  SimulationClock,
  simulationStep,
} from '../src/sim/clock.ts';
import {
  interactionGap,
  spaceTargets,
} from '../src/sim/exploration.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  isAutomaticOrder,
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

function setup(ore = 3) {
  const world = createHome();
  const session = new CrewSession(world, undefined, ore);
  session.setTransportPolicy('auto');
  return { world, session };
}

function until(session, condition, seconds = 240) {
  for (let count = 0; count < seconds / simulationStep; count++) {
    if (condition()) return;
    session.tick(simulationStep);
  }
  assert.ok(
    condition(),
    JSON.stringify({
      status: session.status,
      navigation: session.navigationSummary,
      production: session.productionRows,
      build: session.buildRows,
    }),
  );
}

function safePosition(systems) {
  for (const target of spaceTargets) {
    assert.ok(systems.gapTo(target.id) >= -1e-5);
  }
}

function arrive(session, target) {
  session.setCourse(target);
  until(session, () => !session.systems.autoTarget, 180);
  assert.ok(session.systems.gapTo(target) <= interactionGap + 1e-5);
  safePosition(session.systems);
}

function reload(session) {
  const { session: copy } = setup();
  copy.restore(session.snapshot());
  return copy;
}

test('28b: both humans can pass a bot occupying the only destination; same-layer and door reservations remain', () => {
  const world = createHome();
  const group = new ActorGroup(world);
  const first = { x: 12, y: 6 };
  const second = { x: 13, y: 6 };
  const third = { x: 14, y: 6 };
  assert.ok([first, second, third].every((tile) => isWalkable(world, tile)));
  const callum = new Journey(world, { id: 'callum', name: 'Callum', position: first, speed: 3 });
  const pip = new Journey(world, { id: 'pip', name: 'Pip', position: second, speed: 2 });
  const ellie = new Journey(world, { id: 'ellie', name: 'Ellie', position: third, speed: 1.5 });
  group.add(callum, () => 3);
  group.add(pip, () => 0, 'bot');
  group.add(ellie, () => 1);
  callum.go({ id: 'test', tiles: [second], facing: 'east' });
  for (let index = 0; index < 90; index++) {
    group.update();
    callum.tick(simulationStep);
  }
  assert.equal(callum.state, 'arrived');
  assert.deepEqual(callum.position, pip.position);
  group.validateReservations();
  callum.go({ id: 'back', tiles: [first], facing: 'west' });
  for (let index = 0; index < 90; index++) {
    group.update();
    callum.tick(simulationStep);
  }
  ellie.go({ id: 'test', tiles: [second], facing: 'west' });
  for (let index = 0; index < 90; index++) {
    group.update();
    ellie.tick(simulationStep);
  }
  assert.equal(ellie.state, 'arrived');
  assert.deepEqual(ellie.position, pip.position);
  group.validateReservations();
  const door = world.doors[0];
  const botAtDoor = new Journey(world, {
    id: 'second-bot',
    name: 'Bot',
    position: door.tiles[0],
    speed: 2,
  });
  group.add(botAtDoor, () => 0, 'bot');
  assert.equal(group.toggleDoor(door), false);
});

test('28b: auto smelting does not consume PC capacity, pauses when off, and preserves cargo and reservations', () => {
  let { session } = setup(3);
  assert.ok(session.requestBuild('workshop'));
  assert.ok(session.requestBuild('storage'));
  assert.ok(session.requestBuild('workshop'));
  assert.equal(session.canOrder, false);
  session.setMachinePriority('normal');
  until(session, () => session.carriedMaterial === 'ironOre');
  assert.equal(session.usedCapacity, 3);
  assert.equal(session.productionRows.filter((row) => isAutomaticOrder(row.id)).length, 1);
  session.setMachinePriority('off');
  session = reload(session);
  assert.equal(session.machinePriority, 'off');
  until(session, () => session.ironBars.total === 1);
  assert.equal(session.ironOre.total, 2);
  for (let index = 0; index < 900; index++) session.tick(simulationStep);
  assert.equal(session.ironBars.total, 1);
  session.setMachinePriority('high');
  until(session, () => session.ironBars.total === 3);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.ironBars.reserved, 3);
  assert.equal(session.productionRows.length, 0);
});

test('28b: priorities order reserved work without stealing the manual reservation', () => {
  const orders = new ProductionOrders({ ironOre: 2, ironBar: 0 });
  orders.submit('manual');
  orders.submit('auto-iron-1');
  assert.equal(orders.stock('ironOre').reserved, 2);
  orders.automaticPriority = 'normal';
  assert.equal(orders.nextTransport(() => true)?.orderId, 'manual');
  orders.automaticPriority = 'high';
  const task = orders.nextTransport(() => true);
  assert.equal(task?.orderId, 'auto-iron-1');
  assert.ok(orders.arrive(task));
  orders.automaticPriority = 'low';
  assert.equal(orders.nextTransport(() => true)?.orderId, 'auto-iron-1');
  assert.equal(orders.stock('ironOre').reserved, 1);
  const { session } = setup();
  session.director.enqueue('tools');
  session.setMachinePriority('low');
  session.tick(simulationStep);
  assert.equal(session.productionRows.length, 0);
});

test('29: autopilot navigates around obstacles, survives a save, and permits manual work', () => {
  let { session } = setup();
  session.director.enqueue('tools');
  session.setCourse('wreck');
  for (let count = 0; count < 150; count++) {
    session.tick(simulationStep);
    safePosition(session.systems);
  }
  assert.equal(session.systems.autoTarget, 'wreck');
  const before = session.systems.position;
  session = reload(session);
  assert.deepEqual(session.systems.position, before);
  until(session, () => !session.systems.autoTarget);
  assert.ok(session.systems.gapTo('wreck') <= interactionGap + 1e-5);
  assert.equal(session.systems.manualRequested, false);
  const finishedBefore = session.director.finished;
  session.setCourse('asteroid');
  for (let count = 0; count < 5400 && session.systems.autoTarget; count++) {
    session.tick(simulationStep);
    safePosition(session.systems);
  }
  assert.equal(session.systems.autoTarget, null);
  assert.ok(session.systems.gapTo('asteroid') <= interactionGap + 1e-5);
  assert.ok(session.director.finished > finishedBefore || session.director.finished > 0);
  const stopped = session.systems.position;
  session.tick(1);
  assert.deepEqual(session.systems.position, stopped);
  const manual = new ShipSystems();
  manual.manualRequested = true;
  manual.setKey('KeyD', true);
  manual.tick(100, true);
  safePosition(manual);
  assert.ok(manual.position.x < 1100);
});

test('30: fresh expedition has no coffin or test ore; recovery is range-checked and one-time across saves', () => {
  let { session } = setup(20);
  session.beginExpedition();
  assert.equal(session.exploration.coffinFound, false);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.requestSmeltIron(), false);
  assert.equal(session.requestBuild('workshop'), false);
  assert.equal(session.recoverCoffin(), false);
  arrive(session, 'wreck');
  assert.ok(session.recoverCoffin());
  assert.equal(session.recoverCoffin(), false);
  session = reload(session);
  assert.equal(session.exploration.coffinFound, true);
  assert.equal(session.recoverCoffin(), false);
  assert.equal(session.ironOre.total, 0);
});

test('31: mine with solar power, reload a partially mined unit, then auto-smelt and build an actual room', () => {
  let { session } = setup(20);
  session.beginExpedition();
  arrive(session, 'wreck');
  assert.ok(session.recoverCoffin());
  assert.equal(session.mineOre(), false);
  arrive(session, 'asteroid');
  assert.ok(session.mineOre());
  for (let count = 0; count < 90; count++) session.tick(simulationStep);
  session.systems.solarEnabled = false;
  const progress = session.exploration.progress;
  for (let count = 0; count < 300; count++) session.tick(simulationStep);
  assert.equal(session.exploration.progress, progress);
  session = reload(session);
  assert.equal(session.exploration.progress, progress);
  assert.equal(session.ironOre.total, 0);
  session.systems.solarEnabled = true;
  until(session, () => !session.exploration.mining);
  assert.equal(session.ironOre.total, 1);
  assert.equal(session.exploration.asteroidOre, 7);
  assert.ok(session.requestBuild('workshop'));
  const placement = session.suggestBlueprint('build-1');
  assert.ok(placement);
  assert.ok(session.placeBlueprint('build-1', placement));
  session.setMachinePriority('high');
  until(session, () => (session.snapshot().construction.completed?.length ?? 0) === 1, 360);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.exploration.asteroidOre, 7);
  assert.equal(
    session.snapshot().production.orders.filter((order) => order.status === 'completed').length,
    1,
  );
  session = reload(session);
  assert.equal(session.snapshot().construction.completed.length, 1);
});

test('31: mined ore reactivates a waiting manual reservation, and deposit cannot repeat at depletion', () => {
  let { session } = setup(0);
  assert.ok(session.requestSmeltIron('waiting'));
  arrive(session, 'asteroid');
  for (let index = 0; index < 8; index++) {
    assert.ok(session.mineOre());
    until(session, () => !session.exploration.mining);
  }
  assert.equal(session.exploration.asteroidOre, 0);
  assert.equal(session.mineOre(), false);
  session = reload(session);
  assert.equal(session.mineOre(), false);
  until(session, () => session.ironBars.total === 1);
  assert.equal(session.ironOre.total + session.ironBars.total, 8);
});

test('32: same 30 minutes continuously pumped versus throttled/caught-up, identical full state', () => {
  const { session: visible } = setup(6);
  visible.requestSmeltIron('A');
  visible.setMachinePriority('normal');
  visible.setCourse('asteroid');
  const hidden = reload(visible);
  const foregroundClock = new SimulationClock(0);
  const hiddenClock = new SimulationClock(0);
  let foregroundSteps = 0;
  let hiddenSteps = 0;
  for (let time = 100; time <= 1_800_000; time += 100) {
    foregroundSteps += foregroundClock.pump(time, (dt) => visible.tick(dt));
  }
  for (let time = 60_000; time <= 1_800_000; time += 60_000) {
    hiddenSteps += hiddenClock.pump(time, (dt) => hidden.tick(dt));
  }
  while (hiddenClock.backlog + 1e-9 >= simulationStep) {
    hiddenSteps += hiddenClock.pump(1_800_000, (dt) => hidden.tick(dt));
  }
  assert.equal(foregroundSteps, 54_000);
  assert.equal(hiddenSteps, foregroundSteps);
  assert.deepEqual(hidden.snapshot(), visible.snapshot());
  const frozen = hidden.snapshot();
  const newSession = reload(hidden);
  assert.deepEqual(newSession.snapshot(), frozen);
  const humans = [hidden.travel, hidden.ellie.travel].flatMap((actor) =>
    actor.reservedTiles.map(tileKey));
  assert.equal(new Set(humans).size, humans.length);
});
