import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
  createModularHome,
  stationFor,
} from '../src/content/home.ts';
import {
  restorationRecipes,
} from '../src/content/restorationCatalog.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  cultureCapacity,
  cultureSeconds,
  cultureWatts,
  DomesticFood,
  fridgeCapacity,
} from '../src/sim/domesticFood.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  RoomRestoration,
} from '../src/sim/roomRestoration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function arrive(travel, goal) {
  assert.ok(goal);
  travel.go(goal);
  travel.tick(1000);
  assert.equal(travel.state, 'arrived', goal.id);
}

function finish(restoration, travel, id) {
  travel.setRestorationAccess(() => restoration.accessRoom);
  assert.equal(restoration.request(id), true, id);
  const recipe = restorationRecipes[id];
  if (recipe.quantity) {
    const collection = restoration.destination(travel);
    assert.ok(collection?.id.endsWith(':collect'));
    assert.equal(restoration.work(travel, 1), false);
    arrive(travel, collection);
    assert.equal(restoration.work(travel, 1), true);
    assert.equal(restoration.cargo, recipe.material);
    assert.equal(restoration.cancel(id), false);
  }
  if (id !== 'pip') {
    const entry = restoration.destination(travel);
    assert.ok(entry?.id.endsWith(':door'));
    arrive(travel, entry);
    assert.equal(restoration.work(travel, 1), true);
    assert.equal(restoration.readout(id).progress, 0);
    assert.equal(restoration.welding(travel), null);
  }
  const work = restoration.destination(travel);
  assert.ok(work?.id.endsWith(id === 'pip' ? ':work' : ':weld'));
  arrive(travel, work);
  assert.equal(restoration.work(travel, recipe.seconds), true);
  assert.equal(restoration.readout(id).locked, false);
  assert.equal(restoration.cargo, null);
}

function until(session, condition, seconds = 180) {
  for (let step = 0; step < seconds / simulationStep; step++) {
    if (condition()) return;
    session.tick(simulationStep);
  }
  assert.ok(condition(), 'Simulation did not reach expected state');
}

test('42d: all nine room recipes and separate Pip commissioning', () => {
  const ship = createModularHome();
  const inventory = new Inventory({ ironOre: 0, ironBar: 15 });
  const restoration = new RoomRestoration(ship, inventory);
  const travel = new Journey(ship);

  assert.equal(ship.lockedRooms.size, 9);
  assert.equal(restoration.robotInstalled, false);
  assert.equal(restoration.request('pip'), false);
  assert.equal(restoration.request('makerLab'), false);
  assert.equal(restoration.request('collection'), false);

  finish(restoration, travel, 'storage');
  assert.equal(restoration.recoverScrap(), true);
  assert.equal(restoration.recoverScrap(), false);
  assert.equal(inventory.view('scrap').total, 5);

  finish(restoration, travel, 'smelter');
  finish(restoration, travel, 'collection');
  assert.equal(inventory.view('scrap').total, 0);

  for (const id of ['makerLab', 'airlock', 'robotBay', 'greenhouse', 'researchLab', 'probeBay']) {
    finish(restoration, travel, id);
  }
  assert.equal(ship.lockedRooms.size, 0);
  assert.equal(restoration.robotInstalled, false);
  finish(restoration, travel, 'pip');
  assert.equal(restoration.robotInstalled, true);
  assert.equal(restoration.request('pip'), false);
  assert.equal(inventory.view('ironBar').total, 0);
  assert.ok(
    stationFor('robotDock', ship).tiles.some(
      (tile) => tile.x === travel.position.x && tile.y === travel.position.y,
    ),
  );
});

test('42d: reservation prevents double spending and is released before pickup', () => {
  const ship = createModularHome();
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const restoration = new RoomRestoration(ship, inventory);
  const travel = new Journey(ship);
  finish(restoration, travel, 'storage');
  inventory.deposit('scrap', 3);
  assert.equal(restoration.request('smelter'), true);
  assert.equal(restoration.request('smelter'), false);
  assert.equal(restoration.request('collection'), false);
  assert.equal(inventory.view('scrap').reserved, 3);
  assert.equal(restoration.cancel('smelter'), true);
  assert.equal(inventory.view('scrap').available, 3);
  finish(restoration, travel, 'collection');
  assert.equal(inventory.view('scrap').total, 1);
});

test('42d: cultivator pauses for power and stops at capacity', () => {
  const food = new DomesticFood(createModularHome());
  assert.equal(food.readout(true).cultured, 2);
  assert.equal(food.readout(true).demand, cultureWatts);
  food.tick(cultureSeconds / 2, true);
  const partial = food.snapshot();
  food.tick(100, false);
  assert.deepEqual(food.snapshot(), partial);
  food.toggle();
  food.tick(100, true);
  assert.equal(food.readout(true).cultured, 2);
  assert.equal(food.readout(true).demand, 0);
  food.toggle();
  food.tick(cultureSeconds / 2, true);
  assert.equal(food.readout(true).cultured, 3);
  food.tick(100, true);
  assert.equal(food.readout(true).cultured, cultureCapacity);
  assert.equal(food.readout(true).demand, 0);
});

test('42d: physical delivery, carried save and fridge capacity', () => {
  const ship = createModularHome();
  const travel = new Journey(ship);
  const food = new DomesticFood(ship);
  assert.equal(food.harvest(), true);
  assert.equal(food.harvest(), false);
  assert.equal(food.readout(true).tomatoes, 0);
  assert.equal(food.deliver(travel), false);
  const restored = new DomesticFood(ship);
  restored.restore(food.snapshot());
  assert.deepEqual(restored.snapshot(), food.snapshot());
  for (let index = 0; index < fridgeCapacity; index++) {
    if (index > 0) assert.equal(restored.harvest(), true);
    arrive(travel, restored.destination(travel));
    assert.equal(restored.deliver(travel), true);
    assert.equal(restored.readout(true).tomatoes, index + 1);
  }
  assert.equal(restored.harvest(), false);
  assert.equal(restored.readout(true).slots.filter((slot) => slot.filled).length, fridgeCapacity);
  assert.throws(() => restored.restore({ ...restored.snapshot(), carrying: true }), /Invalid/);
});

test('42d: session harvest survives a save while carrying', () => {
  let session = new CrewSession(createModularHome());
  session.director.setClock(480);
  assert.equal(session.director.enqueue('garden'), true);
  until(session, () => session.foodReadout.carrying);
  assert.equal(session.foodReadout.tomatoes, 0);
  const saved = session.snapshot();
  session = new CrewSession(createModularHome());
  session.restore(saved);
  assert.deepEqual(session.snapshot(), saved);
  until(session, () => session.foodReadout.tomatoes === 1);
  assert.equal(session.foodReadout.carrying, false);
});

test('42d: 42c saves acquire defaults; legacy does not acquire food state', () => {
  const modular = new CrewSession(createModularHome());
  const old = modular.snapshot();
  delete old.food;
  delete old.restoration.pipCommissioned;
  modular.restore(old);
  assert.equal(modular.foodReadout.cultured, 2);
  assert.equal(modular.foodReadout.tomatoes, 0);
  assert.equal(modular.botAvailable, false);

  const legacy = new CrewSession(createHome());
  const saved = legacy.snapshot();
  assert.equal(Object.hasOwn(saved, 'food'), false);
  legacy.restore(saved);
  assert.deepEqual(legacy.snapshot(), saved);
});

test('42d: fresh ship reaches Construction PC and Pip without injected resources', () => {
  const session = new CrewSession(createModularHome());
  session.director.setClock(480);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.upgradeCollector(), false);
  assert.equal(session.requestRestoration('storage'), true);
  until(session, () => session.cargoRestored);
  assert.equal(session.recoverRoomScrap(), true);
  assert.equal(session.requestRestoration('smelter'), true);
  assert.equal(session.requestRestoration('collection'), true);
  until(session, () => session.furnaceRestored && session.collectorAvailable, 240);
  assert.equal(session.scrap.total, 0);
  assert.equal(session.constructionAvailable, false);
  session.setCourse('wreck');
  until(session, () => session.systems.autoTarget === null, 240);
  assert.equal(session.salvageWreck(), 'coffin');
  session.setCourse('asteroid');
  until(session, () => session.systems.autoTarget === null, 240);
  for (let index = 0; index < 5; index++) {
    assert.equal(session.mineOre(), true);
    until(session, () => !session.exploration.mining, 60);
    assert.equal(session.requestSmeltIron(), true);
    until(session, () => session.ironBars.total === index + 1, 600);
  }
  assert.equal(session.requestRestoration('makerLab'), true);
  until(session, () => session.constructionAvailable, 600);
  assert.equal(session.ironBars.total, 3);
  assert.equal(session.requestRestoration('robotBay'), true);
  until(session, () => !session.roomReadout('robotBay').locked, 600);
  assert.equal(session.botAvailable, false);
  assert.equal(session.requestRestoration('pip'), true);
  until(session, () => session.botAvailable, 600);
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.requestRestoration('pip'), false);
});

test('42d: reject experimental meal saves without altering the current game', () => {
  const session = new CrewSession(createModularHome());
  const before = session.snapshot();
  const experimental = session.snapshot();
  experimental.food.meals = {};
  assert.throws(() => session.restore(experimental), /Experimental meal save/);
  assert.deepEqual(session.snapshot(), before);
});
