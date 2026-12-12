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
  CrewSession,
} from '../src/sim/session.ts';
import {
  miningMounts,
} from '../src/sim/shipGeometry.ts';
import {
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
  equal(before.cannon.fragments.length + before.cannon.collected.length, 8);
  ok(session.requestSmeltIron('first'));
  until(session, () => session.ironBars.total >= 1, 300);
  ok(session.requestSmeltIron('second'));
  until(session, () => session.ironBars.total >= 2, 300);
  ok(session.requestCannonUpgrade());
  equal(session.ironBars.reserved, 2);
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
  const restored = new PhysicalMining(world, universe, inventory);
  restored.restore(saved);
  deepStrictEqual(restored.snapshot(), saved);
  throws(
    () => restored.restore({ ...saved, buffer: saved.buffer.slice(1) }),
    /Invalid mining custody/,
  );
});
