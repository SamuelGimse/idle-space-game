import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
  stationPanelFor,
} from '../src/sim/session.ts';

const reservedStock = { total: 1, reserved: 1, available: 0 };
const availableStock = { total: 1, reserved: 0, available: 1 };

describe('steps 11–13: reservation and cancellation', () => {
  it('reserves the only iron ore once and puts the next order on hold', () => {
    const orders = new ProductionOrders();
    expect(orders.submit('A').status).toBe('reserved');
    expect(orders.submit('B').status).toBe('waiting-materials');
    expect(orders.submit('A').status).toBe('reserved');
    expect(orders.pending).toHaveLength(2);
    expect(orders.stock('ironOre')).toEqual(reservedStock);
    expect(orders.stock('ironBar').total).toBe(0);
  });

  it('preserves the production order across panel selections', () => {
    const session = new CrewSession(createHome());
    expect(stationPanelFor('furnace')).toBe('production');
    expect(stationPanelFor('coffin')).toBe('inventory');
    expect(session.requestSmeltIron('A')).toBe(true);
    const rows = session.productionRows;
    session.setComputerOpen(true);
    session.setComputerOpen(false);
    expect(session.productionRows).toEqual(rows);
  });

  it('transfers the reservation once when an order is cancelled', () => {
    const orders = new ProductionOrders();
    orders.submit('A');
    orders.submit('B');
    expect(orders.cancel('A')).toBe(true);
    expect(orders.get('B')?.status).toBe('reserved');
    expect(orders.cancel('A')).toBe(false);
    expect(orders.submit('A').status).toBe('cancelled');
    expect(orders.stock('ironOre')).toEqual(reservedStock);
    expect(orders.cancel('B')).toBe(true);
    expect(orders.stock('ironOre')).toEqual(availableStock);
  });

  it('enforces shared PC capacity without rejecting duplicate command IDs', () => {
    const session = new CrewSession(createHome());
    expect(session.requestSmeltIron('A')).toBe(true);
    expect(session.requestSmeltIron('B')).toBe(true);
    expect(session.director.enqueue('coffee')).toBe(true);
    expect(session.usedCapacity).toBe(3);
    expect(session.requestSmeltIron('C')).toBe(false);
    expect(session.director.enqueue('tools')).toBe(false);
    expect(session.requestSmeltIron('A')).toBe(true);
    expect(session.cancelProduction('A')).toBe(true);
    expect(session.requestSmeltIron('C')).toBe(true);
  });
});

describe('production pause', () => {
  it('retains reservations and rejects pause while carrying physical material', () => {
    const orders = new ProductionOrders();
    orders.submit('A');
    const pickup = orders.nextTransport(() => true);
    if (!pickup) throw new Error('Expected pickup');
    expect(orders.setPaused('A', true)).toBe(true);
    expect(orders.stock('ironOre')).toEqual(reservedStock);
    expect(orders.arrive(pickup)).toBe(false);
    expect(orders.nextTransport(() => true)).toBeNull();
    expect(orders.setPaused('A', false)).toBe(true);
    expect(orders.arrive(pickup)).toBe(true);
    expect(orders.setPaused('A', true)).toBe(false);
    expect(orders.cancel('A')).toBe(false);
  });

  it('holds machine progress and restores the paused state before resuming', () => {
    const orders = new ProductionOrders();
    orders.submit('A');
    for (let index = 0; index < 2; index++) {
      const task = orders.nextTransport(() => true);
      if (!task) throw new Error('Expected transport');
      expect(orders.arrive(task)).toBe(true);
    }
    orders.tick(3);
    expect(orders.setPaused('A', true)).toBe(true);
    const restored = new ProductionOrders();
    restored.restore(orders.snapshot());
    restored.tick(30);
    expect(restored.furnaceWorking).toBe(false);
    expect(restored.get('A')?.progressSeconds).toBe(3);
    expect(restored.setPaused('A', false)).toBe(true);
    restored.tick(9);
    expect(restored.get('A')?.status).toBe('ready-output');
  });
});

describe('production order priority', () => {
  it('reallocates waiting reservations but preserves paused reservations and rejects stale pickup', () => {
    const orders = new ProductionOrders();
    orders.submit('A');
    orders.submit('B');
    const stale = orders.nextTransport(() => true);
    if (!stale) throw new Error('Missing pickup');
    expect(orders.setPriority('B', 'high')).toBe(true);
    expect(orders.get('A')?.status).toBe('waiting-materials');
    expect(orders.get('B')?.status).toBe('reserved');
    expect(orders.arrive(stale)).toBe(false);
    expect(orders.stock('ironOre')).toEqual(reservedStock);
    expect(orders.setPaused('B', true)).toBe(true);
    expect(orders.setPriority('A', 'high')).toBe(true);
    expect(orders.get('B')?.status).toBe('reserved');
    expect(orders.nextTransport(() => true)).toBeNull();
    expect(orders.setPaused('B', false)).toBe(true);
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('Missing resumed pickup');
    expect(task.orderId).toBe('B');
    expect(orders.arrive(task)).toBe(true);
    expect(orders.setPriority('B', 'low')).toBe(false);
    expect(orders.moveOrder('B', -1)).toBe(false);
  });

  it('reorders equal-priority work, including crafting, and restores the order', () => {
    const orders = new ProductionOrders({ ironOre: 1, ironBar: 1 });
    orders.submit('A');
    orders.submit('B', 'craftPart');
    expect(orders.moveOrder('B', -1)).toBe(true);
    expect(orders.nextTransport(() => true)?.orderId).toBe('B');
    const restored = new ProductionOrders();
    restored.restore(orders.snapshot());
    expect(restored.pending.map((order) => order.id)).toEqual(['B', 'A']);
    expect(restored.nextTransport(() => true)?.orderId).toBe('B');
    expect(restored.stock('ironOre')).toEqual(reservedStock);
    expect(restored.stock('ironBar')).toEqual(reservedStock);
  });
});
