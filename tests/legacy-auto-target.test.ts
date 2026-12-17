import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import type {
  AutomaticSmeltingMaterial,
} from '../src/content/recipes.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  Inventory,
  type MaterialId,
} from '../src/sim/inventory.ts';
import {
  type MachinePriority,
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function legacySession(
  stock: Partial<Record<MaterialId, number>>,
  priority: MachinePriority = 'normal',
  material: AutomaticSmeltingMaterial = 'smeltIron',
): CrewSession {
  let session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = { ironOre: 0, ironBar: 0, ...stock };
  if (!saved.equipmentLevels) throw new Error('Missing starter equipment levels');
  saved.equipmentLevels.smelter = 20;
  session.restore(saved);
  session.setMachinePriority(priority);
  session.setAutomaticSmeltingMaterial(material);
  expect(session.setIndustryStockTarget('furnace', 2)).toBe(true);
  const checkpoint = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(checkpoint);
  session.director.setClock(420);
  return session;
}

function pendingOrders(session: CrewSession) {
  return session
    .snapshot()
    .production.orders.filter(
      (order) => order.status !== 'completed' && order.status !== 'cancelled',
    );
}

test.each<MachinePriority>(['low', 'normal', 'high'])(
  'saved legacy %s Auto honors its target without replacing the chosen mode',
  (priority) => {
    const session = legacySession({ ironOre: 3, ironBar: 2 }, priority);
    const before = session.snapshot();
    expect(session.furnaceReadout.idleAutomatic).toMatchObject({
      recipeId: 'R06',
      target: 2,
      status: 'Stock target reached',
    });
    expect(session.snapshot()).toEqual(before);
    session.tick(0.1);
    expect(pendingOrders(session)).toEqual([]);
    expect(session.ironOre.reserved).toBe(0);
    expect(session.machinePriority).toBe(priority);
    expect(session.industry.machine('furnace')?.autoRecipeId).toBeUndefined();
  },
);

test('saved legacy Auto starts below target and preserves its selected copper recipe', () => {
  const session = legacySession(
    { ironOre: 3, copperOre: 1, copperBar: 1 },
    'normal',
    'smeltCopper',
  );
  const readout = session.furnaceReadout.idleAutomatic;
  expect(readout?.recipeId).toBe('smeltCopper');
  expect(readout?.choices.some((recipe) => recipe.id === 'smeltCopper')).toBe(true);
  expect(readout?.status).toBe('Auto · normal priority');
  session.tick(0.1);
  expect(pendingOrders(session)).toHaveLength(1);
  expect(pendingOrders(session)[0]?.recipeId).toBe('smeltCopper');
  expect(session.metals.copperOre.reserved).toBe(1);
  expect(session.ironOre.reserved).toBe(0);
  expect(session.furnaceReadout.idleAutomatic?.status).toBe('Reserved · awaiting collection');
  expect(session.snapshot().automaticSmeltingMaterial).toBe('smeltCopper');
  const reserved = session.snapshot();
  session.restore(reserved);
  expect(session.snapshot()).toEqual(reserved);
});

test('saved legacy available-ore Auto skips products already at target', () => {
  const session = legacySession({ ironOre: 3, ironBar: 2, copperOre: 1 }, 'high', 'auto');
  expect(session.furnaceReadout.idleAutomatic?.recipeId).toBe('available');
  session.tick(0.1);
  expect(pendingOrders(session)[0]?.recipeId).toBe('smeltCopper');
  expect(session.ironOre.reserved).toBe(0);
  expect(session.snapshot().automaticSmeltingMaterial).toBe('auto');
  expect(session.machinePriority).toBe('high');
});

test('lowering a target and switching Off preserves a paid legacy batch through reload', () => {
  let session = legacySession({ ironOre: 1, ironBar: 1 });
  for (let step = 0; step < 3000 && session.callumCargo !== 'ironOre'; step++) session.tick(0.1);
  expect(session.callumCargo).toBe('ironOre');
  const paidOrder = pendingOrders(session)[0];
  expect(paidOrder?.status).toBe('carrying-ore');
  expect(session.setIndustryStockTarget('furnace', 1)).toBe(true);
  expect(pendingOrders(session)[0]).toEqual(paidOrder);
  session.setMachinePriority('off');
  expect(pendingOrders(session)[0]).toEqual(paidOrder);
  const checkpoint = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(checkpoint);
  expect(session.snapshot()).toEqual(checkpoint);
  expect(session.furnaceReadout.idleAutomatic?.status).toBe('Off');
  for (let step = 0; step < 3000 && session.ironBars.total < 2; step++) session.tick(0.1);
  expect(session.ironBars.total).toBe(2);
  expect(session.ironOre.total).toBe(0);
  expect(pendingOrders(session)).toEqual([]);
  session.tick(1);
  expect(session.ironBars.total).toBe(2);
});

test('saved Off does not start a legacy batch below target', () => {
  const session = legacySession({ ironOre: 3, ironBar: 1 }, 'off', 'auto');
  expect(session.furnaceReadout.idleAutomatic).toMatchObject({ recipeId: null, status: 'Off' });
  session.tick(0.1);
  expect(pendingOrders(session)).toEqual([]);
  expect(session.ironOre.reserved).toBe(0);
});

test.each<MachinePriority>(['low', 'normal', 'high'])(
  'saved legacy %s priority keeps its existing behavior beside manual work below target',
  (priority) => {
    const session = legacySession({ ironOre: 3, ironBar: 1 }, priority);
    expect(session.requestCraft('craftPlate')).toBe(true);
    if (priority === 'low')
      expect(session.furnaceReadout.idleAutomatic?.status).toBe('Waiting for Work queue');
    session.tick(0.1);
    const automatic = pendingOrders(session).filter((order) => order.id.startsWith('auto-'));
    expect(automatic).toHaveLength(priority === 'low' ? 0 : 1);
    expect(session.machinePriority).toBe(priority);
  },
);

test('legacy stock targets retain their existing integer limits and unlimited setting', () => {
  const session = legacySession({ ironOre: 3, ironBar: 2 });
  for (const invalid of [0, 1.5, 100001, Number.POSITIVE_INFINITY]) {
    expect(session.setIndustryStockTarget('furnace', invalid)).toBe(false);
    expect(session.furnaceReadout.idleAutomatic?.target).toBe(2);
  }
  expect(session.setIndustryStockTarget('furnace', 100000)).toBe(true);
  expect(session.setIndustryStockTarget('furnace', null)).toBe(true);
  expect(session.furnaceReadout.idleAutomatic?.target).toBeNull();
  session.tick(0.1);
  expect(pendingOrders(session)[0]?.recipeId).toBe('smeltIron');
});

test('stock targets count reserved batches and partially delivered output exactly once', () => {
  const stock = new Inventory({ ironOre: 5, ironBar: 0 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(createStarterHome(false), stock, orders);
  industry.sync();
  orders.carryCapacity = () => 2;
  orders.submit('manual-batch', 'smeltIron', { batch: 5 });
  expect(industry.setAutomaticStockTarget('furnace', 5)).toBe(true);
  expect(industry.stockTargetReached('furnace', 'R06')).toBe(true);
  for (let step = 0; step < 6; step++) {
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('Missing physical input delivery');
    expect(orders.arrive(task)).toBe(true);
  }
  orders.tick(100);
  for (let step = 0; step < 2; step++) {
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('Missing partial output delivery');
    expect(orders.arrive(task)).toBe(true);
  }
  expect(stock.view('ironBar').total).toBe(2);
  expect(orders.get('manual-batch')?.deliveredOutput).toBe(2);
  expect(industry.stockTargetReached('furnace', 'R06')).toBe(true);
  expect(industry.setAutomaticStockTarget('furnace', 6)).toBe(true);
  expect(industry.stockTargetReached('furnace', 'R06')).toBe(false);
});
