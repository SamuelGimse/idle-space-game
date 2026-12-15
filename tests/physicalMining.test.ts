import {
  deepStrictEqual,
  equal,
  ok,
  throws,
} from 'node:assert';

import {
  test,
} from 'vitest';

import {
  createModularHome,
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  PhysicalMining,
} from '../src/sim/physicalMining.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  miningMounts,
  rotateShipPoint,
} from '../src/sim/shipGeometry.ts';
import {
  generateSector,
  Universe,
} from '../src/sim/universe.ts';

function fresh() {
  return new CrewSession(createModularHome(), undefined, 0, false, true);
}

function until(session: CrewSession, condition: () => boolean, seconds = 300): void {
  for (let step = 0; step < seconds / simulationStep; step++) {
    if (condition()) return;
    if (session.director.phase !== 'work') session.director.setClock(420);
    session.tick(simulationStep);
  }
  ok(
    condition(),
    'Simulation did not reach state: ' + session.status + ' · ' + session.navigationSummary,
  );
}

function restoreRoom(session: CrewSession, id: string): void {
  session.director.setClock(420);
  ok(session.requestRestoration(id), id);
  until(session, () => !session.roomReadout(id).locked);
}

test('compact bow cannon mounts move independently and survive a checkpoint', () => {
  const starter = () => new CrewSession(createStarterHome(), undefined, 0, false, true, true);
  const session = starter();
  const mining = session.mining;
  ok(mining);
  const originalPort = mining.cannonRepairPoint('cannon-port');
  const originalStarboard = mining.cannonRepairPoint('cannon-starboard');
  ok(originalPort && originalStarboard);

  ok(session.moveCannon('cannon-port'));
  const moved = mining.cannonRepairPoint('cannon-port');
  ok(moved && moved.x > originalPort.x);
  equal(moved.y, originalPort.y);
  deepStrictEqual(mining.cannonRepairPoint('cannon-starboard'), originalStarboard);
  deepStrictEqual(
    session.miningReadout?.bowCannons.map((mount) => mount.damaged),
    [true, true],
  );

  const restored = starter();
  restored.restore(session.snapshot());
  deepStrictEqual(restored.mining?.cannonRepairPoint('cannon-port'), moved);
  ok(restored.setCruise({ heading: 270, speed: 12, obstacles: 'avoid' }));
  until(restored, () => restored.systems.speed > 0, 10);
  equal(restored.moveCannon('cannon-port'), false);
  deepStrictEqual(restored.mining?.cannonRepairPoint('cannon-port'), moved);
});

test('compact mining resumes EVA repairs and timed unloading through a checkpoint', () => {
  function starter(): CrewSession {
    return new CrewSession(createStarterHome(), undefined, 0, false, true, true);
  }

  let session = starter();
  equal(session.requestCollectorTransfer(), false, 'An empty or locked collector cannot transfer');
  restoreRoom(session, 'storage');
  deepStrictEqual(
    session.miningReadout?.bowCannons.map((mount) => mount.damaged),
    [true, true],
  );
  ok(session.requestEvaCannonRepair('cannon-port'));
  until(session, () => !!session.evaVisuals?.outside, 45);
  const duringEva = session.snapshot();
  session = starter();
  session.restore(duringEva);
  until(session, () => !session.evaReadout?.active);
  deepStrictEqual(
    session.miningReadout?.bowCannons.map((mount) => mount.damaged),
    [false, true],
  );

  session.setCourse('asteroid');
  until(session, () => session.systems.stopped && session.systems.withinRange('asteroid'), 240);
  const asteroid = session.systems.target('asteroid');
  ok(asteroid);
  until(
    session,
    () => {
      const health = session.mining?.cannon.healthBar(asteroid);
      return health !== undefined && health > 0 && health < 1;
    },
    180,
  );
  until(session, () => !session.systems.universe.remaining('asteroid'), 720);
  equal(session.mining?.cannon.healthBar(asteroid), 0);
  session.setCourse('asteroid');
  until(session, () => session.systems.stopped && session.systems.withinRange('asteroid'), 240);
  until(session, () => session.canTransferCollector, 180);
  const buffered = session.miningReadout?.buffered;
  const oreBefore = session.ironOre.total;
  ok(session.requestCollectorTransfer());
  ok(session.requestCollectorTransfer(), 'Repeated requests share the existing physical transfer');
  equal(session.ironOre.total, oreBefore, 'Requesting transfer does not teleport cargo');
  equal(session.miningReadout?.buffered, buffered);
  until(session, () => (session.miningReadout?.unloadSecondsRemaining ?? Infinity) < 1.3, 180);
  equal(session.travel.state, 'arrived');
  equal(session.travel.active?.id, 'mining:ore-pickup');
  equal(session.ironOre.total, 0);
  const duringUnload = session.snapshot();
  const progress = duringUnload.mining?.unloadingProgress;
  ok(progress && progress < 2);
  session = starter();
  session.restore(duringUnload);
  deepStrictEqual(session.snapshot().mining, duringUnload.mining);
  let count = 0;
  while (session.ironOre.total === 0 && count < 60) {
    session.tick(simulationStep);
    count++;
  }
  ok(Math.abs(count * simulationStep + progress - 2) < simulationStep);
  equal(session.ironOre.total, 1);
  equal(session.miningReadout?.delivered, 1);
  equal(session.miningReadout?.carrying, 0);
  equal(session.systems.collisions, 0);
}, 30_000);

for (const mode of ['manual', 'cruise'] as const) {
  test(`armed compact bow cannon fires while flying in ${mode} mode`, () => {
    const world = createStarterHome(false);
    const session = new CrewSession(world, undefined, 0, false, true, true);
    const mining = session.mining;
    const asteroid = session.systems.target('asteroid');
    const [port, starboard] = miningMounts(world)?.bow ?? [];
    ok(mining && asteroid && port && starboard);
    session.director.setClock(420);
    session.systems.restore({
      ...session.systems.snapshot(),
      position: {
        x: asteroid.position.x - port.muzzle.x - asteroid.radius - 110,
        y: asteroid.position.y - port.muzzle.y,
      },
    });

    if (mode === 'manual') {
      session.toggleManualFlight();
      until(session, () => session.manualFlightReady, 8);
      ok(session.systems.setKey('KeyW', true));
    } else {
      session.setCourse(asteroid.id);
      equal(session.systems.autoTarget, asteroid.id);
    }

    until(session, () => session.systems.speed > 0.5, 8);
    equal(mining.cannon.shotSequence, 1);
    ok(mining.repairCannon(port.id));
    mining.cannon.setAutomatic(false);
    session.tick(simulationStep);
    equal(mining.cannon.shotSequence, 1);
    mining.cannon.setAutomatic(true);
    session.tick(simulationStep);
    ok(session.systems.speed > 0.5);
    equal(mining.cannon.shotSequence, 2);
    equal(mining.cannon.projectiles.length, 1);
    equal(mining.powerAllocation.collector, 0);
    equal(mining.powerAllocation.cannon, mining.cannon.settings.watts);
  });
}

test('a compact turret tracks a copper asteroid aft, uses the clear mount, and recharges between targets', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const mining = session.mining;
  const copper = session.systems.target('sector:6:4:mineral');
  const [port, starboard] = miningMounts(world)?.bow ?? [];
  ok(mining && copper && copper.ore === 'copperOre' && port && starboard);
  const relative = rotateShipPoint(
    { x: starboard.muzzle.x - 70, y: starboard.muzzle.y + copper.radius + 75 },
    1,
  );
  session.systems.restore({
    ...session.systems.snapshot(),
    heading: 1,
    position: { x: copper.position.x - relative.x, y: copper.position.y - relative.y },
  });
  const position = session.systems.position;
  ok(mining.repairCannon(port.id));
  equal(mining.aimVector(port.muzzle, position, port.id), undefined);
  session.tick(simulationStep);
  equal(mining.cannon.shotSequence, 1);

  ok(mining.repairCannon(starboard.id));
  const aim = mining.aimVector(starboard.muzzle, position, starboard.id);
  ok(aim && aim.x < 0 && aim.y > 0);
  session.tick(simulationStep);
  equal(mining.cannon.shotSequence, 2);
  equal(mining.cannon.settings.spreadDegrees, 16);
  ok(mining.cannon.projectiles.some((shot) => shot.targetId === copper.id && shot.velocity.y < 0));
  ok(mining.cannon.recharge < 1);
  const empty = { x: 0, y: 0 };
  for (let step = 0; step < 16 / simulationStep; step++)
    mining.tick(simulationStep, empty, { cannon: true, collector: false }, 100);
  equal(mining.cannon.recharge, 1);
  equal(mining.cannon.shotSequence, 2);
});

const seedComet = 'sector:-4:-2:biomeComet';

for (const [cannonId, forward] of [
  ['cannon-port', false],
  ['cannon-port', true],
  ['cannon-starboard', false],
] as const) {
  test(`a comet course aligns the repaired ${cannonId} in the ${forward ? 'fore' : 'aft'} mount`, () => {
    const session = new CrewSession(createStarterHome(false), undefined, 0);
    const comet = session.systems.target(seedComet);
    ok(comet);
    session.systems.restore({
      ...session.systems.snapshot(),
      position: { x: comet.position.x, y: comet.position.y - 2900 },
    });
    ok(session.mining?.repairCannon(cannonId));
    if (forward) ok(session.moveCannon(cannonId));
    session.systems.universe.observe(seedComet);
    session.setCourse(seedComet);
    equal(session.systems.autoTarget, seedComet);
    until(session, () => session.systems.universe.remaining(seedComet) === 0, 180);
    equal(session.systems.collisions, 0);
    ok(session.mining?.cannon.hasReleasedSeed(seedComet));
  });
}

test('a moving comet releases water ice and one frozen seed that survive reload and reach storage by magnet', () => {
  const make = () => new CrewSession(createStarterHome(false), undefined, 0);
  let session = make();
  const cometId = 'sector:0:0:comet';
  const systems = session.systems.snapshot();
  session.systems.restore({
    ...systems,
    universe: { ...systems.universe, discovered: [...systems.universe.discovered, cometId] },
  });
  const comet = session.systems.target(cometId);
  const [port] = miningMounts(session.travel.ship)?.bow ?? [];
  ok(comet && port && session.mining);
  session.systems.universe.observe(cometId);
  ok(session.systems.universe.consume('wreck'));
  session.exploration.restore(
    { ...session.exploration.snapshot(), expedition: true, coffinFound: true, wreckSalvaged: true },
    false,
  );
  session.systems.restore({
    ...session.systems.snapshot(),
    position: {
      x: comet.position.x - port.muzzle.x - 32,
      y: comet.position.y - port.muzzle.y + comet.radius + 46,
    },
  });
  equal(session.mining.cannon.healthBar(comet), undefined);
  ok(session.mining.repairCannon(port.id));
  session.tick(simulationStep);
  ok(session.mining.cannon.projectiles.some((shot) => shot.targetId === cometId));
  const midShot = session.snapshot();
  session = make();
  session.restore(midShot);
  until(session, () => session.mining?.cannon.healthBar(comet) === 0.5, 180);
  const chipped = session.snapshot();
  session = make();
  session.restore(chipped);
  equal(session.mining?.cannon.healthBar(comet), 0.5);
  until(session, () => session.mining?.cannon.health(cometId) === 0, 180);
  equal(session.mining?.cannon.healthBar(comet), 0);
  equal(session.systems.universe.remaining(cometId), 0);
  equal(session.frozenSeeds.total, 0);
  equal(session.mining?.cannon.fragmentCount, 9);
  ok(session.mining?.cannon.impacts.some((impact) => impact.ice && impact.shattered));
  const cracked = session.snapshot();
  session = make();
  session.restore(cracked);
  const mining = session.mining;
  const fragment = mining?.cannon.fragments[0];
  const collector = miningMounts(session.travel.ship)?.collector;
  ok(mining && fragment && collector);
  equal(mining.fragmentMaterial(fragment.id), 'frozenSeeds');
  equal(session.targetReadout(cometId)?.cometSearch?.released, true);
  equal(session.searchComet(cometId), null);

  const reach = rotateShipPoint(collector, 2);
  session.systems.restore({
    ...session.systems.snapshot(),
    heading: 2,
    position: { x: fragment.position.x - reach.x, y: fragment.position.y - reach.y - 46 },
  });
  until(session, () => mining.bufferedCount >= 1, 20);
  equal(session.frozenSeeds.total, 0);
  const captured = session.snapshot();
  session = make();
  session.restore(captured);
  until(
    session,
    () => session.frozenSeeds.total === 1 && session.materialStock.waterIce?.total === 8,
    100,
  );
  equal(session.mining?.cannon.fragmentCount, 0);
  equal(session.ironOre.total, 0);
  equal(session.searchComet(cometId), null);
}, 30_000);

test('the compact magnet keeps collecting into an unlimited buffer when Cargo is full', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world, undefined, 0, false, true, true);
  session.exploration.begin();
  const mining = session.mining;
  const asteroid = session.systems.target('asteroid');
  const mounts = miningMounts(world);
  const port = mounts?.bow[0];
  ok(mining && asteroid && mounts && port);
  ok(mining.repairCannon(port.id));
  mining.collectorEnabled = false;
  session.systems.restore({
    ...session.systems.snapshot(),
    position: {
      x: asteroid.position.x - port.muzzle.x - asteroid.radius - 82,
      y: asteroid.position.y - port.muzzle.y,
    },
  });
  until(session, () => mining.cannon.fragments.length === asteroid.stock, 240);
  const saved = session.snapshot();
  ok(saved.mining);
  const intake = {
    x: saved.systems.position.x + mounts.collector.x,
    y: saved.systems.position.y + mounts.collector.y,
  };
  session.restore({
    ...saved,
    production: { ...saved.production, stock: { ...saved.production.stock, ironBar: 8 } },
    mining: {
      ...saved.mining,
      collectorEnabled: true,
      cannon: {
        ...saved.mining.cannon,
        fragments: saved.mining.cannon.fragments.map((fragment) => ({
          ...fragment,
          position: intake,
        })),
      },
    },
  });
  session.tick(simulationStep);
  equal(mining.readout.bufferCapacity, null);
  equal(mining.readout.buffered, asteroid.stock);
  ok(mining.readout.buffered > mining.collector.capacity);
  equal(session.collectorBlocked, true);
  const full = session.snapshot();
  session.restore(full);
  deepStrictEqual(session.snapshot().mining, full.mining);
  equal(session.collectorBlocked, true);
  session.restore({
    ...full,
    production: { ...full.production, stock: { ...full.production.stock, ironBar: 7 } },
  });
  equal(session.collectorBlocked, false);
  equal(mining.readout.buffered, asteroid.stock);
});

test('compact magnet activates around loose ore while flying and respects Off', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world, undefined, 0, false, true, true);
  const mining = session.mining;
  const asteroid = session.systems.target('asteroid');
  const mounts = miningMounts(world);
  const port = mounts?.bow[0];
  ok(mining && asteroid && mounts && port);
  ok(mining.repairCannon(port.id));
  mining.collectorEnabled = false;
  session.systems.restore({
    ...session.systems.snapshot(),
    position: {
      x: asteroid.position.x - port.muzzle.x - asteroid.radius - 82,
      y: asteroid.position.y - port.muzzle.y,
    },
  });
  until(session, () => mining.cannon.fragments.length > 0, 240);
  const fragment = mining.cannon.fragments[0];
  ok(fragment);
  session.systems.restore({
    ...session.systems.snapshot(),
    position: {
      x: asteroid.position.x + 320,
      y: fragment.position.y - mounts.collector.y - 90,
    },
  });
  ok(session.setCruise({ heading: 0, speed: 8, obstacles: 'avoid' }));
  until(session, () => session.systems.speed > 2, 10);
  equal(mining.powerAllocation.collector, 0);
  mining.collectorEnabled = true;
  until(session, () => mining.powerAllocation.collector > 0, 4);
  ok(session.systems.speed > 0);
  until(session, () => mining.readout.captured > 0, 8);
  equal(session.systems.collisions, 0);
});

test('starter scrap remains available for repairs and old smelting queues can be cleared', () => {
  const session = fresh();
  restoreRoom(session, 'storage');
  ok(session.recoverRoomScrap());
  restoreRoom(session, 'smelter');
  equal(session.scrap.total, 2);
  equal(session.requestSmeltIron('empty-ore'), false);
  equal(session.productionRows.length, 0);
  const ready = session.snapshot();

  session.restore({
    ...ready,
    production: { ...ready.production, stock: { ...ready.production.stock, ironOre: 1 } },
  });
  equal(session.requestSmeltIron('real-ore'), true);
  equal(session.ironOre.reserved, 1);
  equal(session.scrap.total, 2);

  const previous = new ProductionOrders(ready.production.stock);
  for (let index = 0; index < session.director.capacity; index++) {
    previous.submit(`previous-smelt-${index}`);
  }
  const loaded = fresh();
  loaded.restore({ ...ready, production: previous.snapshot() });
  equal(loaded.requestRestoration('collection'), false);
  equal(
    loaded.roomReadout('collection').queueRequirement,
    'Cancel a waiting smelting order in Work PC to free a slot.',
  );
  equal(loaded.cancelProduction('previous-smelt-0'), true);
  restoreRoom(loaded, 'collection');
  equal(loaded.scrap.total, 0);
  equal(loaded.requestSmeltIron('preorder-after-collection'), true);
});

test('fresh physical mining candidate delivers ore and bars before coffin and pays for upgrade', () => {
  let session = fresh();
  ok(session.mining);
  equal(session.ironOre.total, 0);
  equal(session.ironBars.total, 0);
  equal(session.exploration.coffinFound, false);
  equal(session.storageReady, false);
  restoreRoom(session, 'storage');
  ok(session.recoverRoomScrap());
  equal(session.recoverRoomScrap(), false);
  restoreRoom(session, 'smelter');
  restoreRoom(session, 'collection');
  equal(session.scrap.total, 0);
  equal(session.collectorAvailable, true);
  equal(session.canMineTarget('asteroid'), false);
  equal(session.mineOre(), false);
  session.setCourse('asteroid');
  until(session, () => session.systems.stopped && session.systems.withinRange('asteroid'), 240);
  equal(session.systems.collisions, 0);
  session.systems.solarEnabled = false;
  const shots = session.mining.cannon.snapshot().nextShotId;
  for (let step = 0; step < 30 * 20; step++) session.tick(simulationStep);
  equal(session.mining.cannon.snapshot().nextShotId, shots);
  session.systems.solarEnabled = true;
  until(session, () => session.mining?.carriedMaterial === 'ironOre', 720);
  equal(session.ironOre.total, 0);
  equal(session.mining.readout.carrying, 1);
  const checkpoint = session.snapshot();
  const loaded = fresh();
  loaded.restore(checkpoint);
  deepStrictEqual(loaded.snapshot().mining, checkpoint.mining);
  session = loaded;
  until(session, () => session.ironOre.total >= 2, 300);
  equal(session.exploration.coffinFound, false);
  ok(session.mining);
  equal(session.mining.readout.delivered, session.ironOre.total);
  equal(session.systems.universe.remaining('asteroid'), 0);
  const before = session.mining.snapshot();
  equal(
    before.cannon.fragments.length +
      before.cannon.collected.length +
      session.mining.cannon.retiredDelivered,
    8,
  );
  ok(session.requestSmeltIron('first'));
  until(session, () => session.ironBars.total >= 1, 300);
  ok(session.requestSmeltIron('second'));
  until(session, () => session.ironBars.total >= 2, 300);
  equal(session.requestCannonUpgrade(), false);
  restoreRoom(session, 'makerLab');
  equal(session.constructionAvailable, true);
  ok(session.requestSmeltIron('upgrade-material-1'));
  until(session, () => session.ironBars.total >= 1, 300);
  ok(session.requestSmeltIron('upgrade-material-2'));
  until(session, () => session.ironBars.total >= 2, 300);
  ok(session.requestCannonUpgrade());
  equal(session.ironBars.reserved, 2);
  until(session, () => session.mining?.cannon.upgrade?.stage === 'working', 360);
  const upgrading = session.snapshot();
  const oldStation = stationFor('collectorIntake', session.travel.ship);
  const oldPosition = oldStation?.tiles[0];
  ok(oldStation && oldPosition);
  session.restore({
    ...upgrading,
    callum: {
      ...upgrading.callum,
      position: oldPosition,
      stepEnd: null,
      progress: 0,
      order: { ...oldStation, id: 'mining:cannon-work' },
    },
  });
  until(session, () => session.travel.active?.id === 'mining:cannon-install');
  until(session, () => session.mining?.cannon.level === 2, 360);
  equal(session.ironBars.total, 0);
  equal(session.mining.cannon.upgrade, null);
  ok(session.requestSmeltIron('airlock-material'));
  until(session, () => session.ironBars.total >= 1, 300);
  restoreRoom(session, 'airlock');
  equal(session.exploration.coffinFound, false);
  equal(session.ironBars.total, 0);
  const saved = session.snapshot();
  const normal = new CrewSession(createModularHome());
  throws(() => normal.restore(saved), /Different mining edition/);
  throws(() => session.restore(normal.snapshot()), /Different mining edition/);
}, 30_000);

test('collector reserves finite capacity, preserves power-off custody and restores its ledger', () => {
  const world = createModularHome(false);
  const universe = new Universe();
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const mining = new PhysicalMining(world, universe, inventory);
  const mounts = miningMounts(world);
  ok(mounts);
  const position = { x: 1900 - mounts.cannon.x, y: 700 - mounts.cannon.y - 136 };
  for (let step = 0; step < 30 * 720 && mining.readout.incoming < 2; step++) {
    mining.tick(simulationStep, position, true, 95);
  }
  equal(mining.readout.incoming, mining.collector.capacity);
  equal(mining.readout.captured, 0);
  equal(mining.readout.collectorActive, true);
  equal(mining.visuals?.collector.range, mining.collector.range);
  const pulling = mining.snapshot();
  mining.tick(simulationStep, position, true, 0);
  equal(mining.readout.collectorActive, false);
  equal(mining.visuals?.collector.active, false);
  deepStrictEqual(mining.snapshot().inbound, pulling.inbound);
  const restored = new PhysicalMining(world, universe, inventory);
  restored.restore(pulling);
  deepStrictEqual(restored.snapshot(), pulling);
  const firstInbound = pulling.inbound[0];
  ok(firstInbound);
  const intake = { x: position.x + mounts.collector.x, y: position.y + mounts.collector.y };
  restored.restore({
    ...pulling,
    version: 2,
    cannonFirst: true,
    inbound: firstInbound,
    cannon: {
      ...pulling.cannon,
      fragments: pulling.cannon.fragments.map((fragment) => ({ ...fragment, position: intake })),
    },
  });
  equal(restored.readout.incoming, 1);
  restored.tick(simulationStep, position, true, 95);
  equal(restored.readout.buffered, 4, 'All four fragments can arrive on the same tick');
  equal(restored.readout.captured, 4);
  equal(restored.readout.fragments, 4);
  throws(
    () => restored.restore({ ...pulling, inbound: [firstInbound, firstInbound] }),
    /Invalid mining custody/,
  );
  for (let step = 0; step < 30 * 720; step++) {
    mining.tick(simulationStep, position, true, 95);
    ok(mining.readout.buffered + mining.readout.incoming <= mining.collector.capacity);
    if (mining.readout.buffered === mining.collector.capacity) break;
  }
  mining.tick(simulationStep, position, true, 95);
  equal(mining.readout.buffered, 4);
  equal(mining.readout.incoming, 0);
  equal(mining.readout.fragments, 4);
  equal(inventory.view('ironOre').total, 0);
  mining.tick(simulationStep, position, true, 0);
  equal(mining.readout.power.collector, 0);
  const saved = mining.snapshot();
  restored.restore(saved);
  deepStrictEqual(restored.snapshot(), saved);
  throws(
    () => restored.restore({ ...saved, buffer: saved.buffer.slice(1) }),
    /Invalid mining custody/,
  );
});

test('v1 lifetime registry compacts without replaying a single delivered unit', () => {
  const world = createModularHome(false);
  const universe = new Universe();
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  const mining = new PhysicalMining(world, universe, inventory);
  const fresh = mining.snapshot();
  const emitted: [string, number][] = [];
  const delivered: string[] = [];
  for (let sector = 2; delivered.length < 4096; sector++) {
    const asteroid = generateSector(sector, 0).find((target) => target.kind === 'asteroid');
    ok(asteroid);
    const count = Math.min(asteroid.stock, 4096 - delivered.length);
    emitted.push([asteroid.id, count]);
    for (let index = 0; index < asteroid.stock; index++) ok(universe.consume(asteroid.id));
    for (let index = 0; index < count; index++)
      delivered.push('fragment:' + asteroid.id + ':' + index);
  }
  const { retired: oldRetired, ...oldCannon } = fresh.cannon;
  equal(oldRetired?.length, 0);
  const { oreCarrier: oldCarrier, ...oldMining } = fresh;
  equal(oldCarrier, null);
  mining.restore({
    ...oldMining,
    version: 1,
    cannonFirst: false,
    inbound: null,
    cannon: { ...oldCannon, version: 1, emitted, collected: delivered },
    delivered,
  });
  equal(mining.readout.delivered, 4096);
  equal(mining.readout.captured, 4096);
  equal(mining.cannon.activeFragments, 0);
  equal(mining.snapshot().delivered.length, 0);
  equal(inventory.view('ironOre').total, 0);
  const mounts = miningMounts(world);
  ok(mounts);
  const position = { x: 1900 - mounts.cannon.x, y: 700 - mounts.cannon.y - 136 };
  for (let step = 0; step < 30 * 720; step++) {
    mining.tick(simulationStep, position, true, 95);
    if (mining.readout.buffered > 0) break;
  }
  ok(mining.readout.buffered > 0);
  equal(universe.remaining('asteroid'), 0);
  const saved = mining.snapshot();
  const restored = new PhysicalMining(world, universe, inventory);
  restored.restore(saved);
  deepStrictEqual(restored.snapshot(), saved);
  equal(restored.readout.delivered, 4096);
  throws(() => {
    restored.restore({
      ...saved,
      cannon: { ...saved.cannon, retired: [['asteroid', 8], ...(saved.cannon.retired ?? [])] },
    });
  }, /Invalid emitted ore/);
});

test('commissioned Pip collects ore and retains custody after policy switch and reload', () => {
  let session = new CrewSession(createModularHome(false), undefined, 0, false, true);
  ok(session.mining);
  ok(session.botAvailable);
  ok(session.setTransportPolicy('pip'));
  session.director.setClock(420);
  session.setCourse('asteroid');
  until(session, () => session.mining?.oreCarrier === 'pip', 900);
  equal(session.botCargo, 'ironOre');
  equal(session.callumCargo, null);
  equal(session.ironOre.total, 0);
  const checkpoint = session.snapshot();
  const loaded = new CrewSession(createModularHome(false), undefined, 0, false, true);
  loaded.restore(checkpoint);
  session = loaded;
  equal(session.mining?.oreCarrier, 'pip');
  ok(session.setTransportPolicy('callum'));
  equal(session.mining?.oreCarrier, 'pip');
  until(session, () => session.ironOre.total >= 1, 300);
  equal(session.ironOre.total, 1);
  equal(session.mining?.readout.delivered, 1);
  equal(session.mining?.oreCarrier, null);
}, 30_000);

test('depleted asteroid remains reachable for outstanding physical debris', () => {
  const session = new CrewSession(createModularHome(false), undefined, 0, false, true);
  const mining = session.mining;
  ok(mining);
  session.director.setClock(420);
  mining.collectorEnabled = false;
  session.setCourse('asteroid');
  until(session, () => session.systems.universe.remaining('asteroid') === 0, 720);
  equal(mining.readout.fragments, 8);
  equal(session.miningReadout?.debrisSites[0]?.id, 'asteroid');
  session.setCourse('wreck');
  until(session, () => session.systems.stopped && session.systems.withinRange('wreck'));
  equal(mining.readout.fragments, 8);
  session.setCourse('asteroid');
  until(session, () => session.systems.stopped && session.systems.withinRange('asteroid'));
  mining.collectorEnabled = true;
  until(session, () => session.ironOre.total > 0);
  equal(session.systems.collisions, 0);
  equal(session.systems.universe.remaining('asteroid'), 0);
}, 30_000);

test('returning to an exhausted field reaches actual loose ore beyond the former docking circle, including reload', () => {
  const world = createStarterHome(false);
  world.lockedRooms?.delete('storage');
  let systems = new ShipSystems(world, true);
  const asteroid = systems.target('asteroid');
  ok(asteroid);
  const mounts = miningMounts(world);
  ok(mounts);
  const oldDock = {
    x: asteroid.position.x - mounts.collector.x,
    y: asteroid.position.y - mounts.collector.y + asteroid.radius + 44,
  };
  const saved = systems.snapshot();
  systems.restore({
    ...saved,
    position: oldDock,
    universe: { ...saved.universe, extracted: [['asteroid', asteroid.stock]] },
  });
  let mining = new PhysicalMining(
    world,
    systems.universe,
    new Inventory({ ironOre: 0, ironBar: 0 }),
    () => systems.heading,
  );
  const mine = mining.snapshot();
  mining.restore({
    ...mine,
    cannon: {
      ...mine.cannon,
      automatic: false,
      emitted: [['asteroid', 1]],
      fragments: [
        {
          id: 'fragment:asteroid:0',
          parentId: 'asteroid',
          ordinal: 0,
          quantity: 1,
          position: { x: asteroid.position.x - 720, y: asteroid.position.y + 10 },
          velocity: { x: 0, y: 0 },
        },
      ],
    },
  });
  const operational = { cannon: false, collector: true };
  systems.debrisWaypoint = (id) => mining.debrisWaypoint(id, systems.position);
  mining.tick(simulationStep, systems.position, operational, 20);
  equal(mining.readout.incoming, 0);
  equal(systems.withinRange('asteroid'), true);
  equal(systems.setAuto('asteroid'), true);
  systems.tick(simulationStep, false);
  const flight = systems.snapshot();
  const pulling = mining.snapshot();
  systems = new ShipSystems(world, true);
  systems.restore(flight);
  mining = new PhysicalMining(
    world,
    systems.universe,
    new Inventory({ ironOre: 0, ironBar: 0 }),
    () => systems.heading,
  );
  mining.restore(pulling);
  systems.debrisWaypoint = (id) => mining.debrisWaypoint(id, systems.position);
  for (let step = 0; step < 1200 && (!systems.stopped || mining.bufferedCount < 1); step++) {
    systems.tick(simulationStep, false);
    mining.tick(simulationStep, systems.position, operational, 20);
  }
  equal(systems.stopped, true);
  equal(mining.bufferedCount, 1);
  equal(mining.cannon.fragments.length, 0);
  equal(systems.collisions, 0);
});

test('compact magnet detects all directions from ship center and pulls into the side intake', () => {
  for (const turn of [0, 1, 2, 3] as const) {
    const world = createStarterHome(false);
    const universe = new Universe(true);
    const asteroid = universe.target('asteroid');
    const mounts = miningMounts(world);
    ok(asteroid && mounts);
    universe.restore({ ...universe.snapshot(), extracted: [['asteroid', asteroid.stock]] });
    const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
    const mining = new PhysicalMining(world, universe, inventory, () => turn);
    const intake = rotateShipPoint(mounts.collector, turn);
    const intakeDistance = Math.hypot(intake.x, intake.y);
    const outside = { x: (intake.x / intakeDistance) * 681, y: (intake.y / intakeDistance) * 681 };
    const points = [
      { x: -660, y: 0 },
      { x: 660, y: 0 },
      { x: 0, y: -660 },
      { x: 0, y: 660 },
      outside,
    ];
    const fragments = points.map((position, ordinal) => ({
      id: 'fragment:asteroid:' + ordinal,
      parentId: 'asteroid',
      ordinal,
      quantity: 1 as const,
      position,
      velocity: { x: 0, y: 0 },
    }));
    const saved = mining.snapshot();
    mining.restore({
      ...saved,
      cannon: {
        ...saved.cannon,
        automatic: false,
        emitted: [['asteroid', fragments.length]],
        fragments,
      },
    });
    equal(mining.collector.range, 680);
    deepStrictEqual(mining.visuals?.collector.rangeOrigin, { x: 0, y: 0 });
    equal(mining.visuals?.collector.x, mounts.collector.x);
    equal(mining.visuals?.collector.y, mounts.collector.y);
    const operational = { cannon: false, collector: true };
    mining.tick(simulationStep, { x: 0, y: 0 }, operational, 0);
    equal(mining.readout.captured, 0);
    mining.tick(simulationStep, { x: 0, y: 0 }, operational, 20);
    equal(mining.readout.incoming, 4);
    for (const fragment of mining.cannon.fragments.slice(0, 4)) {
      const before = points[fragment.ordinal];
      ok(before);
      const dx = intake.x - before.x;
      const dy = intake.y - before.y;
      ok(dx * fragment.velocity.x + dy * fragment.velocity.y > 0);
      ok(Math.abs(dx * fragment.velocity.y - dy * fragment.velocity.x) < 1e-7);
    }
    const pulling = mining.snapshot();
    const restored = new PhysicalMining(world, universe, inventory, () => turn);
    restored.restore(pulling);
    deepStrictEqual(restored.snapshot(), pulling);
    for (let step = 0; step < 900 && restored.bufferedCount < 4; step++)
      restored.tick(simulationStep, { x: 0, y: 0 }, operational, 20);
    equal(restored.bufferedCount, 4);
    equal(restored.cannon.fragments.length, 1);
    deepStrictEqual(restored.cannon.fragments[0]?.position, outside);
  }
});

test('level-one magnet collects every asteroid fragment near the maximum bow firing distance without moving', () => {
  for (const forward of [false, true]) {
    for (const id of ['cannon-port', 'cannon-starboard'] as const) {
      const world = createStarterHome(false);
      const universe = new Universe(true);
      const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
      const mining = new PhysicalMining(world, universe, inventory);
      const asteroid = universe.target('asteroid');
      const mounts = miningMounts(world, forward ? new Set([id]) : undefined);
      const mount = mounts?.bow.find((entry) => entry.id === id);
      ok(asteroid && mount);
      ok(mining.repairCannon(id));
      if (forward) ok(mining.moveCannon(id));
      const muzzleDistance = Math.hypot(mount.muzzle.x, mount.muzzle.y);
      const distance = mining.cannon.settings.range + asteroid.radius - 8;
      const position = {
        x: asteroid.position.x - mount.muzzle.x * (1 + distance / muzzleDistance),
        y: asteroid.position.y - mount.muzzle.y * (1 + distance / muzzleDistance),
      };
      ok(Math.hypot(asteroid.position.x - position.x, asteroid.position.y - position.y) > 320);
      ok(mining.collector.range >= muzzleDistance + mining.cannon.settings.range + 76 + 2);
      for (let step = 0; step < 30 * 180; step++) {
        mining.tick(simulationStep, position, true, 100);
        if (mining.cannon.collectedIds.length === asteroid.stock) break;
      }
      equal(universe.remaining(asteroid.id), 0);
      equal(mining.cannon.fragments.length, 0);
      equal(mining.cannon.collectedIds.length, asteroid.stock);
      equal(inventory.view('ironOre').total, 0);
    }
  }
}, 30_000);

for (const speed of [0, 86, 192, 384]) {
  test('collector completes asteroid-fragment pulls at ship speed ' + speed, () => {
    const world = createStarterHome(false);
    const universe = new Universe();
    const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
    const cannon = new MiningCannon(universe, inventory);
    for (let step = 0; step < 3600; step++)
      cannon.tick(simulationStep, {
        muzzle: { x: 1754, y: 700 },
        operational: true,
        grantedWatts: 30,
      });
    cannon.setAutomatic(false);
    const fragments = cannon.fragments;
    const first = fragments[0];
    const mounts = miningMounts(world);
    ok(first && mounts && fragments.length > 0);
    const mining = new PhysicalMining(world, universe, inventory);
    mining.restore({ ...mining.snapshot(), cannon: cannon.snapshot() });
    const position = {
      x: first.position.x - mounts.collector.x + 60,
      y: first.position.y - mounts.collector.y,
    };
    let resumed: PhysicalMining | null = null;
    const receipts: string[] = [];
    mining.onCapture = (id) => receipts.push(id);
    for (let step = 0; step < 450; step++) {
      position.x += speed * simulationStep;
      mining.tick(simulationStep, position, { cannon: false, collector: true }, 100);
      resumed?.tick(simulationStep, position, { cannon: false, collector: true }, 100);
      if (step === 20) {
        resumed = new PhysicalMining(world, universe, inventory);
        const checkpoint = mining.snapshot();
        resumed.restore(checkpoint);
        const engaged = checkpoint.cannon.fragments.find((fragment) => fragment.captureAnchor);
        ok(engaged?.captureAnchor);
        const broken = structuredClone(checkpoint);
        const invalid = broken.cannon.fragments.find((fragment) => fragment.captureAnchor);
        ok(invalid?.captureAnchor);
        Object.assign(invalid.captureAnchor, { x: NaN });
        throws(() => new PhysicalMining(world, universe, inventory).restore(broken), /fragment/);
        const interrupted = new PhysicalMining(world, universe, inventory);
        interrupted.restore(checkpoint);
        interrupted.tick(simulationStep, position, { cannon: false, collector: true }, 0);
        ok(interrupted.cannon.fragments.every((fragment) => fragment.captureAnchor === undefined));
        deepStrictEqual(mining.snapshot(), checkpoint);
      }
    }
    deepStrictEqual(
      mining
        .snapshot()
        .buffer.filter((id) => id.startsWith('fragment:'))
        .sort(),
      fragments.map(({ id }) => id).sort(),
    );
    equal(mining.cannon.fragments.length, 0);
    equal(receipts.filter((id) => id.startsWith('fragment:')).length, fragments.length);
    equal(new Set(receipts).size, receipts.length);
    equal(inventory.view('ironOre').total, 0);
    deepStrictEqual(resumed?.snapshot(), mining.snapshot());
  });
}

test('manual piloting collects asteroid fragments while moving and turning', () => {
  const world = createStarterHome(false);
  world.lockedRooms?.delete('storage');
  const session = new CrewSession(world, undefined, 0, false, true, true);
  session.director.setClock(420);
  session.toggleManualFlight();
  until(session, () => session.manualFlightReady, 8);
  const mining = session.mining;
  const mounts = miningMounts(world);
  ok(mining && mounts);
  const universe = session.systems.universe;
  const cannon = new MiningCannon(universe, new Inventory({ ironOre: 0, ironBar: 0 }));
  for (let step = 0; step < 3600; step++)
    cannon.tick(simulationStep, {
      muzzle: { x: 1754, y: 700 },
      operational: true,
      grantedWatts: 30,
    });
  cannon.setAutomatic(false);
  const position = { x: 10000, y: 10000 };
  equal(universe.around(position, 1000).length, 0);
  const saved = cannon.snapshot();
  const fragments = saved.fragments.map((fragment, index) => ({
    ...fragment,
    position: {
      x: position.x + mounts.collector.x - 60 - index,
      y: position.y + mounts.collector.y,
    },
    velocity: { x: 0, y: 0 },
  }));
  ok(fragments.length > 0);
  mining.restore({ ...mining.snapshot(), cannon: { ...saved, fragments } });
  session.systems.restore({ ...session.systems.snapshot(), position, velocity: { x: 192, y: 0 } });
  for (let step = 0; step < 450; step++) {
    session.tick(simulationStep);
    if (step === 20) ok(session.turnShip(1));
  }
  equal(session.manualFlightReady, true);
  equal(session.systems.collisions, 0);
  ok(session.systems.position.x > position.x + 1000);
  deepStrictEqual(
    mining
      .snapshot()
      .buffer.filter((id) => id.startsWith('fragment:'))
      .sort(),
    fragments.map(({ id }) => id).sort(),
  );
  equal(mining.cannon.fragments.length, 0);
});
