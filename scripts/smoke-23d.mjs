import {
  strict as assert,
} from 'node:assert';
import {
  readFileSync,
} from 'node:fs';
import {
  test,
} from 'node:test';

import {
  createHome,
  stationFor,
  stations,
} from '../src/content/home.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  inventoryPage,
  materialIds,
  slotsPerPage,
  stackLimit,
} from '../src/sim/inventoryGrid.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

const delta = 1 / 30;
function setup(ore = 20) {
  const world = createHome();
  return { world, session: new CrewSession(world, undefined, ore) };
}
function tick(world, session, total = 20) {
  session.tick(delta);
  const occupied = new Set();
  for (const journey of [session.travel, session.ellie.travel, session.bot.travel]) {
    for (const tile of journey.reservedTiles) {
      assert.ok(isWalkable(world, tile));
      const key =
        journey === session.bot.travel ? `bot:${tileKey(tile)}` : `human:${tileKey(tile)}`;
      assert.ok(!occupied.has(key), 'Overlapping actors: ' + key);
      occupied.add(key);
    }
  }
  const inFlight = session
    .snapshot()
    .production.orders.filter((order) =>
      ['carrying-ore', 'smelting', 'ready-output', 'carrying-bar'].includes(order.status));
  assert.equal(session.ironOre.total + session.ironBars.total + inFlight.length, total);
}
function until(world, session, done, seconds = 240, total = 20) {
  for (let index = 0; index < seconds / delta; index++) {
    if (done()) return;
    tick(world, session, total);
  }
  assert.fail('Timed out: ' + JSON.stringify(session.snapshot()));
}
function gridTotals(stock) {
  const totals = Object.fromEntries(
    materialIds.map((id) => [id, { total: 0, reserved: 0, available: 0 }]),
  );
  for (let page = 0; page < inventoryPage(stock, 0).pages; page++) {
    const result = inventoryPage(stock, page);
    assert.equal(result.slots.length, slotsPerPage);
    for (const slot of result.slots) {
      assert.ok(slot.quantity <= stackLimit && slot.reserved <= slot.quantity);
      if (!slot.material) continue;
      const total = totals[slot.material];
      total.total += slot.quantity;
      total.reserved += slot.reserved;
      total.available += slot.available;
    }
  }
  return totals;
}

test('Grid is a paginated projection of the single reservation ledger', () => {
  const inventory = new Inventory({ ironOre: 2600, ironBar: 180 });
  inventory.deposit('frozenSeeds', 1);
  inventory.reserve('production:A', 'ironOre', 142);
  inventory.reserve('build:A', 'ironBar', 103);
  const stock = () => ({
    ironOre: inventory.view('ironOre'),
    ironBar: inventory.view('ironBar'),
    scrap: inventory.view('scrap'),
    metalPlate: inventory.view('metalPlate'),
    mechanicalPart: inventory.view('mechanicalPart'),
    frozenSeeds: inventory.view('frozenSeeds'),
  });
  assert.deepEqual(gridTotals(stock()), stock());
  assert.equal(inventoryPage(stock(), 0).pages, 2);
  assert.equal(inventoryPage(stock(), -9).page, 0);
  assert.equal(inventoryPage(stock(), 999).page, 1);
  assert.ok(inventory.withdraw('production:A', 'ironOre', 142));
  inventory.deposit('ironBar', 142);
  inventory.release('build:A');
  assert.deepEqual(gridTotals(stock()), stock());
  const huge = {
    ironOre: { total: Number.MAX_SAFE_INTEGER, reserved: 0, available: Number.MAX_SAFE_INTEGER },
    ironBar: { total: 0, reserved: 0, available: 0 },
  };
  assert.equal(inventoryPage(huge, 0).slots.length, 24);
  const last = inventoryPage(huge, Number.MAX_SAFE_INTEGER);
  assert.ok(last.slots.some((slot) => !slot.material));
});

test('Auto dispatch prefers Pip, while Callum completes his own work order', () => {
  const { world, session } = setup();
  session.setTransportPolicy('auto');
  session.director.enqueue('tools');
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  until(world, session, () => session.botCargo === 'ironOre');
  assert.equal(session.productionRows[0].assignment, 'default');
  assert.equal(session.productionRows[0].worker, 'Pip');
  assert.ok(session.productionRows[0].locked);
  until(world, session, () => session.ironBars.total === 2 && session.director.finished >= 1);
  assert.equal(session.ironOre.total, 18);
});

test('Per-order assignments and cargo ownership survive a default change and save reload', () => {
  let { world, session } = setup();
  session.setTransportPolicy('auto');
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  assert.ok(session.assignTransport('A', 'callum'));
  assert.ok(session.assignTransport('B', 'pip'));
  until(world, session, () => session.callumCargo === 'ironOre');
  assert.equal(session.assignTransport('A', 'pip'), false);
  assert.ok(session.setTransportPolicy('pip'));
  assert.equal(session.callumCargo, 'ironOre');
  const saved = session.snapshot();
  ({ world, session } = setup());
  session.restore(saved);
  assert.equal(session.callumCargo, 'ironOre');
  assert.deepEqual(session.snapshot().transportAssignments, [
    ['A', 'callum'],
    ['B', 'pip'],
  ]);
  until(world, session, () => session.ironBars.total === 1);
  until(world, session, () => session.botCargo === 'ironOre');
  until(world, session, () => session.ironBars.total === 2);
  assert.equal(session.ironOre.total, 18);
});

test('Closed door: explicit Pip assignment waits, Auto chooses reachable Callum', () => {
  const { world, session } = setup();
  session.bot.travel.restore({
    ...session.bot.travel.snapshot(),
    position: { x: 0, y: 6 },
    order: null,
    stepEnd: null,
    progress: 0,
  });
  const door = world.doors.find((entry) => entry.roomIds.includes('engine'));
  assert.ok(session.toggleDoor(door));
  session.setTransportPolicy('auto');
  session.requestSmeltIron('A');
  assert.ok(session.assignTransport('A', 'pip'));
  assert.ok(session.bot.enabled);
  assert.match(session.transportSummary, /route blocked/);
  for (let i = 0; i < 300; i++) tick(world, session);
  assert.equal(session.carriedMaterial, null);
  assert.equal(session.ironOre.reserved, 1);
  assert.ok(session.assignTransport('A', 'default'));
  assert.equal(session.bot.enabled, false);
  until(world, session, () => session.callumCargo === 'ironOre');
  assert.ok(session.toggleDoor(door));
  assert.equal(session.callumCargo, 'ironOre');
  until(world, session, () => session.ironBars.total === 1);
});

test('Actual 23c mid-cargo save and former floor cells survive aligned home', () => {
  const legacy = JSON.parse(
    readFileSync(new URL('../tests/fixtures/legacy-23c.json', import.meta.url), 'utf8'),
  );
  const { world, session } = setup();
  for (const tile of legacy.walkable) {
    if (tile.x === 14 && tile.y === 5) continue; // Cabin hatch centered in home-v3.
    assert.ok(isWalkable(world, tile), 'Lost old tile ' + tileKey(tile));
  }
  assert.deepEqual(
    world.doors.map(({ id }) => id),
    legacy.doors.map(({ id }) => id),
  );
  session.restore(legacy.snapshot);
  assert.equal(session.botCargo, 'ironOre');
  assert.equal(session.transportPolicy, 'pip');
  assert.equal(session.ironOre.total, 19);
  until(world, session, () => session.ironBars.total === 1);
  assert.equal(session.snapshot().layout, 'home-v3');
});

test('Domestic stations are accessible and television runs at its actual use point', () => {
  const { world, session } = setup();
  assert.equal(stations.length, 24); // Two independent PCs share the original desk footprint.
  for (const id of [
    'television',
    'armchair',
    'bookshelf',
    'stereo',
    'foodFridge',
    'foodCultivator',
    'diningTable',
    'diningChair',
    'childStool',
  ]) {
    assert.ok(session.travel.canReach(stationFor(id)), id);
  }
  assert.ok(session.director.enqueue('television'));
  until(world, session, () => session.televisionActive);
  until(world, session, () => session.director.finished === 1);
});
