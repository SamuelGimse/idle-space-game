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
  buildSeconds,
} from '../src/sim/buildQueue.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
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
  miningMounts,
} from '../src/sim/shipGeometry.ts';

function finishBuild(queue, travel) {
  for (let stage = 0; stage < 4; stage++) {
    const goal = queue.destination(travel);
    assert.ok(goal);
    travel.go(goal);
    travel.tick(1000);
    assert.equal(travel.state, 'arrived');
    queue.work(travel, buildDuration);
  }
}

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
  const inventory = new Inventory({ ironOre: 0, ironBar: 4, metalRod: 2 });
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
    const corridorId = 'build-' + (index * 2 + 1);
    if (index === 0) assert.ok(expansionPorts(world).every((port) => port.undeveloped));
    queue.add('corridor-straight');
    const corridor = queue.suggested(corridorId);
    assert.ok(corridor && queue.place(corridorId, corridor));
    finishBuild(queue, travel);

    const orderId = 'build-' + (index * 2 + 2);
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
      queue.work(travel, buildSeconds(kind, true));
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
  assert.equal(expansionPorts(world).filter((port) => port.undeveloped).length, 1);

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
  assert.ok(session.requestBuild('corridor-straight'));
  const corridor = session.buildRows[0];
  assert.ok(corridor);
  const corridorPlacement = session.suggestBlueprint(corridor.id);
  assert.ok(corridorPlacement && session.placeBlueprint(corridor.id, corridorPlacement));
  until(() => !session.buildRows.length);
  assert.ok(session.requestBuild('robotBay'));
  const row = session.buildRows[0];
  assert.ok(row);
  assert.equal(session.components.metalRod.reserved, 1);
  const placement = session.suggestBlueprint(row.id);
  assert.ok(placement && session.placeBlueprint(row.id, placement));
  until(() => !!stationFor('bayRobotDock', world));
  assert.equal(session.components.metalRod.total, 0);
  assert.equal(session.ironBars.total, 1);

  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  assert.deepEqual(restored.snapshot(), session.snapshot());
});

test('level ten smelter unlocks copper and preserves the original queued iron batch', () => {
  const setup = () => new CrewSession(createStarterHome(false), undefined, 0);
  let session = setup();
  const seed = session.snapshot();
  seed.equipmentLevels.smelter = 9;
  seed.production.stock.ironBar = 4;
  seed.production.stock.ironOre = 2;
  seed.production.stock.copperOre = 2;
  session.restore(seed);
  session.director.setClock(60);
  const until = (done) => {
    for (let step = 0; step < 4500 && !done(); step++) session.tick(1 / 30);
    assert.ok(done(), session.status);
  };

  assert.equal(session.director.phase, 'sleep');
  assert.equal(session.requestSmelting('smeltCopper'), false);
  assert.ok(session.requestSmeltIron('pre-evolution-iron'));
  assert.ok(session.setProductionPaused('pre-evolution-iron', true));
  const paused = session.production.get('pre-evolution-iron');
  assert.equal(paused.status, 'reserved');
  assert.equal(session.ironOre.reserved, 1);
  assert.ok(session.requestUpgrade('smelter'));
  until(() => session.furnaceReadout.batch === 2);
  assert.equal(session.ironBars.total, 0);
  assert.deepEqual(session.production.get('pre-evolution-iron'), paused);
  assert.equal(session.ironOre.reserved, 1);
  assert.equal(session.requestSmelting('smeltTitanium'), false);
  assert.ok(session.requestSmelting('smeltCopper'));
  until(() => session.furnaceReadout.progress > 0.3);
  assert.equal(session.metals.copperOre.total, 0);
  assert.equal(session.metals.copperBar.total, 0);

  const checkpoint = session.snapshot();
  session = setup();
  session.restore(checkpoint);
  assert.equal(session.furnaceReadout.batch, 2);
  until(() => session.metals.copperBar.total === 2);
  assert.equal(session.metals.copperOre.total, 0);
  assert.equal(session.metals.copperBar.total, 2);

  assert.deepEqual(session.production.get('pre-evolution-iron'), paused);
  assert.equal(session.ironOre.total, 2);
  assert.equal(session.ironOre.reserved, 1);
  assert.ok(session.setProductionPaused('pre-evolution-iron', false));
  until(() => session.production.get('pre-evolution-iron')?.status === 'completed');
  assert.equal(session.ironOre.total, 1);
  assert.equal(session.ironOre.reserved, 0);
  assert.equal(session.ironBars.total, 1);
});

test('automatic smelting honors fixed materials, follows available ores, and saves the choice', () => {
  const setup = () => new CrewSession(createStarterHome(false), undefined, 0);
  let session = setup();
  const seed = session.snapshot();
  seed.equipmentLevels.smelter = 20;
  Object.assign(seed.production.stock, { ironOre: 1, copperOre: 3, titaniumOre: 2, scrap: 2 });
  session.restore(seed);
  session.director.setClock(540);
  const until = (done) => {
    for (let step = 0; step < 4500 && !done(); step++) session.tick(1 / 30);
    assert.ok(done(), session.status);
  };
  const automaticOrder = () =>
    session.production.pending.find((order) => isAutomaticOrder(order.id));

  assert.equal(session.furnaceReadout.automaticMaterial, 'smeltIron');
  session.setMachinePriority('normal');
  session.tick(1 / 30);
  const iron = automaticOrder();
  assert.equal(iron?.recipeId, 'smeltIron');
  assert.equal(iron?.status, 'reserved');
  assert.equal(session.ironOre.reserved, 1);

  session.setAutomaticSmeltingMaterial('smeltCopper');
  assert.equal(session.production.get(iron.id)?.status, 'cancelled');
  assert.equal(session.ironOre.available, 1);
  until(() => session.furnaceReadout.charge?.input === 'copperOre');
  assert.equal(automaticOrder()?.recipeId, 'smeltCopper');
  const checkpoint = session.snapshot();
  session = setup();
  session.restore(checkpoint);
  assert.equal(session.furnaceReadout.automaticMaterial, 'smeltCopper');

  session.setAutomaticSmeltingMaterial('smeltIron');
  assert.equal(automaticOrder()?.recipeId, 'smeltCopper');
  until(() => session.ironBars.total === 1);
  assert.equal(session.metals.copperBar.total, 3);
  assert.equal(session.metals.titaniumOre.total, 2);
  for (let step = 0; step < 30; step++) session.tick(1 / 30);
  assert.equal(automaticOrder(), undefined);

  session.setAutomaticSmeltingMaterial('auto');
  until(() => session.metals.titaniumBar.total === 2);
  assert.equal(session.scrap.total, 2);
  for (let step = 0; step < 30; step++) session.tick(1 / 30);
  assert.equal(automaticOrder(), undefined);
  assert.equal(session.snapshot().automaticSmeltingMaterial, 'auto');

  const early = setup();
  early.setAutomaticSmeltingMaterial('smeltCopper');
  assert.equal(early.furnaceReadout.automaticMaterial, 'smeltIron');
  assert.throws(
    () =>
      early.restore({
        ...early.snapshot(),
        automaticSmeltingMaterial: 'smeltCopper',
      }),
    /Invalid automatic smelting material/,
  );
  assert.equal(early.furnaceReadout.automaticMaterial, 'smeltIron');
});

test('manual flight wakes Callum at night and he returns to bed after leaving the controls', () => {
  const session = new CrewSession(createStarterHome(false), undefined, 0);
  session.director.setClock(60);
  const until = (done) => {
    for (let step = 0; step < 2700 && !done(); step++) session.tick(1 / 30);
    assert.ok(done(), session.status);
  };
  until(() => session.travel.active?.id === 'bed' && session.travel.state === 'arrived');
  session.toggleManualFlight();
  until(() => session.manualFlightReady);
  assert.ok(session.systems.setKey('KeyW', true));
  until(() => session.systems.speed > 0);
  session.toggleManualFlight();
  until(() => session.travel.active?.id === 'bed' && session.travel.state === 'arrived');
  assert.equal(session.director.phase, 'sleep');
});

test('heading cruise reaches its selected speed, detours, and brakes for obstacles', () => {
  function setup() {
    const systems = new ShipSystems(createStarterHome(false));
    systems.restore({ ...systems.snapshot(), position: { x: 900, y: 700 } });
    return systems;
  }
  const avoid = setup();
  assert.ok(avoid.setCruise({ heading: 90, speed: 60, obstacles: 'avoid' }));
  let topSpeed = 0;
  for (let step = 0; step < 1500; step++) {
    avoid.tick(1 / 30, false);
    topSpeed = Math.max(topSpeed, avoid.speed);
  }
  assert.ok(avoid.position.x > 2200, JSON.stringify(avoid.position));
  assert.equal(avoid.collisions, 0);
  assert.ok(Math.abs(topSpeed - 60) < 0.001);
  assert.equal(avoid.cruiseCourse?.heading, 90);

  const stop = setup();
  assert.ok(stop.setCruise({ heading: 90, speed: 60, obstacles: 'stop' }));
  stop.tick(5, false);
  const saved = stop.snapshot();
  const resumed = setup();
  resumed.restore(saved);
  assert.deepEqual(resumed.cruiseCourse, stop.cruiseCourse);
  resumed.tick(30, false);
  assert.equal(resumed.cruiseCourse, null);
  assert.ok(resumed.stopped);
  assert.equal(resumed.collisions, 0);
  assert.ok(resumed.gapTo('asteroid') >= 27 && resumed.gapTo('asteroid') <= 29);
});

test('a welded corridor is walkable while the connected room remains an open frame', () => {
  const setup = () => new CrewSession(createStarterHome(false), undefined, 0);
  let session = setup();
  const seed = session.snapshot();
  seed.production.stock.ironBar = 1;
  seed.production.stock.metalPlate = 3;
  session.restore(seed);
  session.director.setClock(420);
  const until = (ready) => {
    for (let step = 0; step < 13500 && !ready(); step++) session.tick(1 / 30);
    assert.ok(ready(), session.status);
  };
  function place(kind) {
    assert.ok(session.requestBuild(kind));
    const row = session.buildRows[0];
    assert.ok(row);
    const placement = session.suggestBlueprint(row.id);
    assert.ok(placement && session.placeBlueprint(row.id, placement));
    return row.id;
  }

  assert.equal(session.roomExpansion.rooms, 6);
  assert.equal(session.roomExpansion.canAdd, false);
  const corridor = place('corridor-straight');
  until(() => !session.buildRows.length);
  const path = session.travel.ship.rooms.find((room) => room.id === 'module-' + corridor);
  assert.ok(
    path?.corridor?.floor.some((point) =>
      session.travel.canReach({
        id: 'walk-corridor',
        tiles: [point],
        facing: 'north',
      })),
  );
  const room = place('hullRoom');
  until(() => (session.blueprints[0]?.framing ?? 0) > 0.1);
  assert.equal(
    session.travel.ship.rooms.some((entry) => entry.id === 'module-' + room),
    false,
  );
  assert.equal(session.components.metalPlate.total, 0);
  const saved = session.snapshot();
  session = setup();
  session.restore(saved);
  assert.ok(session.blueprints[0]?.framing > 0.1);
  until(() => session.roomExpansion.rooms === 7);
  assert.equal(session.roomExpansion.limit, 12);
  assert.ok(session.travel.ship.rooms.some((entry) => entry.id === 'module-' + room));
});

test('Callum wakes for a directed smelter visit and reclaims the two remaining scrap', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world, undefined, 0);
  const station = stationFor('furnace', world);
  const hatch = world.doors.find((door) => door.roomIds.includes('smelter'));
  assert.ok(station && hatch);
  if (hatch.open) assert.ok(session.toggleDoor(hatch));
  session.director.setClock(0);
  assert.equal(session.director.phase, 'sleep');
  assert.equal(session.requestFurnaceInspection(), 'ready');
  assert.equal(hatch.open, true);
  for (
    let step = 0;
    step < 2700 && (session.travel.state !== 'arrived' || session.travel.active?.id !== station.id);
    step++
  )
    session.tick(1 / 30);
  assert.equal(session.travel.active?.id, station.id);
  assert.equal(session.travel.state, 'arrived');

  const saved = session.snapshot();
  saved.production.stock.scrap = 2;
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(saved);
  restored.director.setClock(420);
  assert.ok(restored.requestSmelting('reclaimScrap'));
  assert.equal(restored.scrap.reserved, 2);
  assert.equal(restored.requestSmelting('reclaimScrap'), false);
  const previous = restored.ironBars.total;
  for (let step = 0; step < 10800 && restored.ironBars.total === previous; step++)
    restored.tick(1 / 30);
  assert.equal(restored.ironBars.total, previous + 1, restored.status);
  assert.equal(restored.scrap.total, 0);
});

test('a damaged starter cannon can be repaired at night with Cargo Hold still locked', () => {
  const world = createStarterHome();
  const session = new CrewSession(world);
  const hatch = world.doors.find((door) => door.roomIds.includes('airlock'));
  assert.ok(hatch);
  if (hatch.open) assert.ok(session.toggleDoor(hatch));
  session.director.setClock(0);
  assert.equal(session.director.phase, 'sleep');
  assert.equal(session.cargoRestored, false);
  assert.ok(session.requestEvaCannonRepair('cannon-port'), session.cannonRepairRequirement);
  assert.equal(hatch.open, true);
  assert.equal(session.evaReadout?.active, true);
  assert.equal(session.requestEvaCannonRepair('cannon-starboard'), false);
  for (let step = 0; step < 5400 && session.evaReadout?.active; step++) session.tick(1 / 30);
  assert.equal(session.evaReadout?.active, false);
  assert.deepEqual(
    session.miningReadout?.bowCannons.map((mount) => mount.damaged),
    [false, true],
  );
});

test('manual flight keeps Callum at the controls while a heading turn and repairs survive reload', () => {
  const make = () => new CrewSession(createStarterHome());
  let session = make();
  session.director.setClock(420);
  session.toggleManualFlight();
  const advance = (ready, seconds = 180) => {
    for (let step = 0; step < 30 * seconds && !ready(); step++) session.tick(1 / 30);
    assert.ok(ready(), session.status);
  };
  advance(() => session.manualFlightReady);
  assert.ok(session.requestRestoration('storage'));
  assert.ok(session.turnShip(1));
  assert.equal(session.systems.heading, 0);
  advance(() => session.systems.heading === 1, 5);
  assert.equal(session.systems.heading, 1);
  assert.equal(session.setCourse('unknown'), false);
  for (let step = 0; step < 480; step++) session.tick(1 / 30);
  assert.equal(session.manualFlightReady, true);
  assert.equal(session.roomReadout('storage').locked, true);
  const saved = session.snapshot();
  session = make();
  session.restore(saved);
  assert.equal(session.systems.heading, 1);
  assert.equal(session.manualFlightReady, true);
  session.toggleManualFlight();
  assert.ok(session.requestEvaCannonRepair('cannon-port'));
  advance(() => session.evaVisuals?.outside);
  advance(() => (session.snapshot().eva?.mission?.excursion?.driftSpeed ?? 0) > 0);
  const halfway = session.snapshot();
  assert.equal(halfway.eva?.mission?.plan.drifting, true);
  session = make();
  session.restore(halfway);
  advance(() => !session.evaReadout?.active);
  assert.equal(session.miningReadout.bowCannons[0].damaged, false);
  assert.equal(session.systems.heading, 1);
});

test('automatic course detours around an intermediate wreck and stops at the asteroid', () => {
  const ship = createStarterHome(false);
  const systems = new ShipSystems(ship, true);
  const wreck = systems.target('wreck');
  const asteroid = systems.target('asteroid');
  const mounts = miningMounts(ship);
  assert.ok(wreck && asteroid && mounts?.bow.length === 2);
  const destination = {
    x: asteroid.position.x - mounts.bow[0].muzzle.x - asteroid.radius - 80,
    y: asteroid.position.y - mounts.bow[0].muzzle.y,
  };
  const dx = destination.x - wreck.position.x;
  const dy = destination.y - wreck.position.y;
  const length = Math.hypot(dx, dy);
  const position = {
    x: wreck.position.x - (dx * 720) / length,
    y: wreck.position.y - (dy * 720) / length,
  };
  systems.restore({ ...systems.snapshot(), position });
  assert.ok(systems.setAuto(asteroid.id));
  assert.ok(systems.waypoints.length > 1);
  for (let step = 0; step < 8100 && !systems.stopped; step++) systems.tick(1 / 30, false);
  assert.equal(systems.stopped, true);
  assert.equal(systems.withinRange(asteroid.id), true);
  assert.equal(systems.collisions, 0);
  assert.equal(systems.furnaceDamaged, false);
});

test('the starter furnace survives a gentle contact, and an actual fast impact damages it', () => {
  for (const speed of [5, 48]) {
    const systems = new ShipSystems(createStarterHome(false), true);
    const asteroid = systems.target('asteroid');
    assert.ok(asteroid);
    const right = Math.max(...systems.hull.map((part) => part.x + part.width));
    const position = {
      x: asteroid.position.x - asteroid.radius - right - 2,
      y: asteroid.position.y,
    };
    systems.restore({ ...systems.snapshot(), position, velocity: { x: speed, y: 0 } });
    systems.tick(1, false);
    assert.equal(systems.collisions, 1);
    assert.equal(systems.furnaceDamaged, speed === 48);
  }
});
