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
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
  stationPanelFor,
} from '../src/sim/session.ts';

const singleOre = { total: 1, reserved: 1, available: 0 };
const freeOre = { total: 1, reserved: 0, available: 1 };

test('11: one unit, two orders, idempotent submit and no consumption', () => {
  const orders = new ProductionOrders();
  assert.equal(orders.submit('A').status, 'reserved');
  assert.equal(orders.submit('B').status, 'waiting-materials');
  const revision = orders.revision;
  assert.equal(orders.submit('A').status, 'reserved');
  assert.equal(orders.submit('B').status, 'waiting-materials');
  assert.equal(orders.revision, revision);
  assert.equal(orders.pending.length, 2);
  assert.deepEqual(orders.stock('ironOre'), singleOre);
  assert.equal(orders.stock('ironBar').total, 0);
});

test('11: invalid reservation and quantity cannot damage stock', () => {
  const inventory = new Inventory({ ironOre: 1, ironBar: 0 });
  for (const quantity of [-1, 0, 0.5, Infinity, NaN]) {
    assert.throws(() => inventory.reserve('A', 'ironOre', quantity));
  }
  assert.throws(() => inventory.reserve('', 'ironOre', 1));
  assert.equal(inventory.reserve('A', 'ironOre', 2), false);
  assert.deepEqual(inventory.view('ironOre'), freeOre);
  assert.equal(inventory.reserve('A', 'ironOre', 1), true);
  assert.equal(inventory.reserve('A', 'ironOre', 1), true);
  assert.throws(() => inventory.reserve('A', 'ironBar', 1));
  assert.deepEqual(inventory.view('ironOre'), singleOre);
  assert.equal(inventory.release('A'), true);
  assert.equal(inventory.release('A'), false);
  assert.deepEqual(inventory.view('ironOre'), freeOre);
});

test('12: station routing and a persistent production model across panel selections', () => {
  const session = new CrewSession(createHome());
  assert.equal(stationPanelFor('furnace'), 'production');
  assert.equal(stationPanelFor('coffin'), 'inventory');
  assert.equal(stationPanelFor('desk'), 'computer');
  assert.equal(session.requestSmeltIron('A'), true);
  const rows = session.productionRows;
  session.setComputerOpen(true);
  session.setComputerOpen(false);
  assert.deepEqual(session.productionRows, rows);
  assert.deepEqual(session.ironOre, singleOre);
});

test('12: work and production share PC capacity', () => {
  const session = new CrewSession(createHome());
  assert.equal(session.director.enqueue('coffee'), true);
  assert.equal(session.requestSmeltIron('A'), true);
  assert.equal(session.requestSmeltIron('B'), true);
  assert.equal(session.usedCapacity, 3);
  assert.equal(session.canOrder, false);
  assert.equal(session.requestSmeltIron('C'), false);
  assert.equal(session.director.enqueue('garden'), false);
  assert.equal(session.requestSmeltIron('A'), true);
  assert.equal(session.usedCapacity, 3);
  session.director.upgradeComputer();
  assert.equal(session.requestSmeltIron('C'), true);
  assert.equal(session.director.enqueue('garden'), true);
  assert.equal(session.usedCapacity, 5);
});

test('13: cancel A promotes B exactly once, cancelling B restores available stock', () => {
  const orders = new ProductionOrders();
  orders.submit('A');
  orders.submit('B');
  assert.equal(orders.cancel('A'), true);
  assert.equal(orders.get('B')?.status, 'reserved');
  assert.equal(orders.cancel('A'), false);
  assert.equal(orders.submit('A').status, 'cancelled');
  assert.deepEqual(orders.stock('ironOre'), singleOre);
  assert.equal(orders.cancel('B'), true);
  assert.equal(orders.cancel('B'), false);
  assert.deepEqual(orders.stock('ironOre'), freeOre);
  assert.equal(orders.pending.length, 0);
});

test('13: cancelling a waiting order preserves the active reservation and FIFO', () => {
  const orders = new ProductionOrders();
  for (const id of ['A', 'B', 'C', 'D']) orders.submit(id);
  assert.equal(orders.cancel('B'), true);
  assert.equal(orders.get('A')?.status, 'reserved');
  assert.equal(orders.get('C')?.status, 'waiting-materials');
  assert.equal(orders.cancel('A'), true);
  assert.equal(orders.get('C')?.status, 'reserved');
  assert.equal(orders.get('D')?.status, 'waiting-materials');
  assert.deepEqual(orders.stock('ironOre'), singleOre);
  assert.equal(orders.cancel('unknown'), false);
});

test('13: cancellation frees a PC slot and preserves material balance', () => {
  const session = new CrewSession(createHome());
  for (const id of ['A', 'B', 'C']) assert.equal(session.requestSmeltIron(id), true);
  assert.equal(session.canOrder, false);
  assert.equal(session.cancelProduction('A'), true);
  assert.equal(session.canOrder, true);
  assert.equal(session.usedCapacity, 2);
  assert.equal(session.productionRows[0]?.id, 'B');
  assert.equal(session.productionRows[0]?.status, 'Reserved · awaiting collection');
  assert.deepEqual(session.ironOre, singleOre);
});

test('13: inaccessible reserved ore is not consumed while other work runs', () => {
  const world = createHome();
  const session = new CrewSession(world);
  const door = world.doors.find(
    (candidate) => candidate.roomIds.includes('storage') && candidate.roomIds.includes('smelter'),
  );
  assert.ok(door);
  assert.ok(session.toggleDoor(door));
  session.requestSmeltIron('A');
  session.requestSmeltIron('B');
  session.director.enqueue('tools');
  for (let tick = 0; tick < 900; tick++) session.tick(1 / 30);
  assert.deepEqual(session.ironOre, singleOre);
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.productionRows.length, 2);
  assert.ok(session.director.finished > 0);
});

test('13: 500 repeated submit/cancel operations keep stock and reservations valid', () => {
  const orders = new ProductionOrders();
  for (let index = 0; index < 500; index++) {
    const id = `order-${index}`;
    orders.submit(id);
    orders.submit(id);
    if (index % 3 !== 0) orders.cancel(id);
    if (index > 2) orders.cancel(`order-${index - 3}`);
    const stock = orders.stock('ironOre');
    assert.equal(stock.total, stock.reserved + stock.available);
    assert.ok(stock.available >= 0 && stock.reserved <= 1);
    assert.equal(
      orders.pending.filter((order) => order.status === 'reserved').length,
      stock.reserved,
    );
  }
});
