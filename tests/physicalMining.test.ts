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
  Inventory,
} from '../src/sim/inventory.ts';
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
  until(session, () => !session.systems.universe.remaining('asteroid'), 720);
  session.setCourse('asteroid');
  until(session, () => session.systems.stopped && session.systems.withinRange('asteroid'), 240);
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
        y: asteroid.position.y - (port.muzzle.y + starboard.muzzle.y) / 2,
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
