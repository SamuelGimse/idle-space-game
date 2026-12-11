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
