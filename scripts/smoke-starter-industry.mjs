import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createModularHome,
  createStarterHome,
  expansionPorts,
  stationFor,
} from '../src/content/home.ts';
import {
  starterCraftRecipes,
} from '../src/content/recipes.ts';
import {
  buildDuration,
  buildMaterial,
  BuildQueue,
} from '../src/sim/buildQueue.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function deliver(orders, station) {
  const task = orders.nextTransport(() => true);
  assert.equal(task?.stationId, station);
  assert.ok(orders.arrive(task));
  assert.equal(orders.arrive(task), false);
}

test('compact fabrication conserves materials across physical delivery and a partial-work save', () => {
  for (const recipe of starterCraftRecipes) {
    const inventory = new Inventory({ ironOre: 0, ironBar: 0, [recipe.input.material]: 1 });
    const orders = new ProductionOrders(undefined, inventory);
    assert.equal(orders.submit(recipe.id, recipe.id).status, 'reserved');
    deliver(orders, 'coffin');
    assert.equal(orders.carriedMaterial, recipe.input.material);
    deliver(orders, recipe.stationId);
    assert.equal(orders.workCraft(recipe.id, recipe.durationSeconds, false), false);
    orders.workCraft(recipe.id, 1);

    const restored = new ProductionOrders();
    restored.restore(orders.snapshot());
    assert.equal(restored.get(recipe.id).progressSeconds, 1);
    assert.ok(restored.workCraft(recipe.id, recipe.durationSeconds - 1));
    assert.equal(restored.stock(recipe.output.material).total, 0);
    deliver(restored, recipe.stationId);
    assert.equal(restored.carriedMaterial, recipe.output.material);
    deliver(restored, 'coffin');
    assert.equal(restored.stock(recipe.output.material).total, 1);
    assert.equal(restored.stock(recipe.input.material).total, 0);
  }
});

test('three compact expansions consume their own materials and replay single-hatch geometry', () => {
  const world = createStarterHome(false);
  const inventory = new Inventory({ ironOre: 0, ironBar: 1, metalRod: 2 });
  const queue = new BuildQueue(inventory, world);
  const legacy = new BuildQueue(inventory, createModularHome(false));
  assert.equal(legacy.canAdd('advancedWorkshop'), false);
  const travel = new Journey(world);
  const stations = [
    ['advancedWorkshop', 'advancedWorkbench'],
    ['robotBay', 'bayRobotDock'],
    ['probeBay', 'advancedProbeCradle'],
  ];
  for (const [index, [kind, stationId]] of stations.entries()) {
    const orderId = 'build-' + (index + 1);
    const doorsBefore = world.doors.length;
    assert.equal(stationFor(stationId, world), undefined);
    queue.add(kind);
    assert.equal(queue.canAdd(kind), false);
    const material = buildMaterial(kind);
    assert.equal(inventory.view(material).reserved, 1);
    const placement = queue.suggested(orderId);
    assert.ok(placement);
    assert.ok(queue.place(orderId, placement));
    for (let stage = 0; stage < 3; stage++) {
      const goal = queue.destination(travel);
      assert.ok(goal);
      travel.go(goal);
      travel.tick(1000);
      assert.equal(travel.state, 'arrived');
      queue.work(travel, buildDuration);
      if (!stage) assert.equal(queue.carriedMaterial, material);
    }
    const station = stationFor(stationId, world);
    assert.ok(station && travel.canReach(station));
    assert.equal(world.doors.length, doorsBefore + 1);
    const inspection = queue.destination(travel);
    assert.ok(inspection?.id.startsWith('inspect:'));
    travel.go(inspection);
    travel.tick(1000);
    queue.work(travel, buildDuration);
  }
  assert.equal(inventory.view('ironBar').total, 0);
  assert.equal(inventory.view('metalRod').total, 0);
  assert.equal(expansionPorts(world).length, 1);

  const loaded = createStarterHome(false);
  const restored = new BuildQueue(inventory, loaded);
  const save = queue.snapshot();
  restored.restoreGeometry(save);
  restored.restore(save);
  assert.deepEqual(loaded.rooms, world.rooms);
  assert.deepEqual(loaded.walls, world.walls);
  assert.deepEqual(loaded.fixtures, world.fixtures);
  assert.deepEqual(restored.snapshot(), save);
});

test('smelter rod output pays for a Robot Bay through CrewSession and survives reload', () => {
  const source = new CrewSession(createStarterHome(false), undefined, 0);
  const stockFixture = source.snapshot();
  stockFixture.production.stock.ironBar = 4;
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  session.restore(stockFixture);
  session.director.setClock(420);
  const until = (ready) => {
    for (let step = 0; step < 13500 && !ready(); step++) session.tick(1 / 30);
    assert.ok(ready(), session.status);
  };

  assert.ok(session.requestCraft('pressSheet'));
  until(() => session.components.metalPlate.total === 1);
  assert.ok(session.requestCraft('formRod'));
  until(() => session.components.metalRod.total === 1);
  assert.ok(session.requestBuild('robotBay'));
  const row = session.buildRows[0];
  assert.ok(row);
  assert.equal(session.components.metalRod.reserved, 1);
  const placement = session.suggestBlueprint(row.id);
  assert.ok(placement && session.placeBlueprint(row.id, placement));
  until(() => !!stationFor('bayRobotDock', world));
  assert.equal(session.components.metalRod.total, 0);
  assert.equal(session.ironBars.total, 2);

  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  assert.deepEqual(restored.snapshot(), session.snapshot());
});
