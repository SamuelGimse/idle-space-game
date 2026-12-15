import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  Inventory,
  type MaterialId,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function factory(materials: Partial<Record<MaterialId, number>>) {
  const stock = new Inventory({ ironOre: 0, ironBar: 0, ...materials });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(createStarterHome(false), stock, orders);
  industry.sync();
  function finish() {
    for (let step = 0; step < 20 && orders.pendingCount; step++) {
      const task = orders.nextTransport(() => true);
      if (task) expect(orders.arrive(task)).toBe(true);
      orders.tick(1000);
      for (const order of orders.activeOrders)
        if (order.status === 'smelting') orders.workCraft(order.id, 1000);
    }
    expect(orders.pendingCount).toBe(0);
  }
  return { stock, orders, industry, finish };
}

test('available Auto skips missing iron and locked titanium, reserving only copper', () => {
  const { industry, orders, stock, finish } = factory({ copperOre: 1, titaniumOre: 2 });
  const legacy = industry.snapshot();
  const furnace = legacy.machines.find((machine) => machine.id === 'furnace');
  if (!furnace) throw new Error('Missing furnace');
  furnace.autoRecipeId = 'smeltTitanium';
  industry.restore(legacy);
  expect(industry.automaticRecipesFor('furnace').map((recipe) => recipe.id)).toContain(
    'smeltTitanium',
  );
  expect(industry.setAutomatic('furnace', 'available')).toBe(true);
  expect(industry.automaticRecipesFor('furnace').map((recipe) => recipe.id)).not.toContain(
    'smeltTitanium',
  );
  industry.automate(true);
  expect(orders.pending.map((order) => order.recipeId)).toEqual(['R07']);
  expect(stock.view('copperOre').reserved).toBe(1);
  expect(stock.view('titaniumOre').reserved).toBe(0);
  expect(orders.manualPendingCount).toBe(0);
  industry.automate(true);
  expect(orders.pending).toHaveLength(1);
  finish();
  expect(stock.view('copperBar').total).toBe(1);
  industry.automate(true);
  expect(orders.pending).toHaveLength(0);
});

test('available furnace Auto rotates craftable recipes across saves without starving copper', () => {
  const { industry, orders, stock, finish } = factory({ ironOre: 3, copperOre: 3, silicates: 3 });
  expect(industry.setAutomatic('furnace', 'available')).toBe(true);
  for (const recipe of ['R06', 'R07', 'R08', 'R06']) {
    industry.automate(true);
    expect(orders.pending.map((order) => order.recipeId)).toEqual([recipe]);
    const saved = industry.snapshot();
    industry.restore(saved);
    orders.restore(orders.snapshot());
    expect(industry.snapshot()).toEqual(saved);
    finish();
  }
  expect(stock.view('ironBar').total).toBe(2);
  expect(stock.view('copperBar').total).toBe(1);
  expect(stock.view('glass').total).toBe(1);
});

test('available crafting skips incomplete multi-input recipes and delivers a real component', () => {
  const { industry, orders, stock, finish } = factory({ copperBar: 2, glass: 1 });
  industry.restore({ ...industry.snapshot(), technologies: ['T00', 'T01'] });
  expect(industry.setAutomatic('craftBench', 'available')).toBe(true);
  industry.automate(true);
  expect(orders.pending.map((order) => order.recipeId)).toEqual(['R10']);
  expect(stock.view('copperBar').reserved).toBe(1);
  expect(stock.view('glass').reserved).toBe(1);
  finish();
  expect(stock.view('circuit').total).toBe(2);
  expect(stock.view('frame').total).toBe(0);
  expect(stock.view('copperBar').total).toBe(1);
});

test('available Auto respects offline machines, manual priority and switching Off', () => {
  const { industry, orders, stock } = factory({ ironOre: 3 });
  expect(industry.setAutomatic('furnace', 'available')).toBe(true);
  industry.toggle('furnace');
  industry.automate(true);
  expect(orders.pending).toHaveLength(0);
  industry.toggle('furnace');
  industry.automate(true);
  expect(stock.view('ironOre').reserved).toBe(1);
  orders.submit('manual-iron', 'R06');
  industry.automate(false);
  expect(orders.pending.map((order) => order.id)).toEqual(['manual-iron']);
  expect(stock.view('ironOre').reserved).toBe(1);
  expect(industry.setAutomatic('furnace', null)).toBe(true);
  expect(industry.machine('furnace')?.autoLastRecipeId).toBeUndefined();
});

test('available Auto survives a carried save, delivers once and rejects a corrupt cursor atomically', () => {
  const session = new CrewSession(createStarterHome(false));
  const start = session.snapshot();
  start.production.stock = { ironOre: 0, ironBar: 0, copperOre: 1 };
  session.restore(start);
  session.director.setClock(540);
  expect(session.setIndustryAutomatic('furnace', 'available')).toBe(true);
  for (let step = 0; step < 6000 && !session.callumCargo; step++) session.tick(0.1);
  expect(session.callumCargo).toBeTruthy();
  const carried = session.snapshot();
  session.restore(carried);
  expect(session.snapshot()).toEqual(carried);
  expect(session.setIndustryAutomatic('furnace', null)).toBe(true);
  for (let step = 0; step < 6000 && session.materialStock.copperBar.total === 0; step++)
    session.tick(0.1);
  expect(session.materialStock.copperBar.total).toBe(1);
  expect(session.materialStock.copperOre.total).toBe(0);
  expect(session.usedCapacity).toBe(0);
  const before = session.snapshot();
  const bad = structuredClone(before);
  const machine = bad.industry?.machines.find((entry) => entry.id === 'furnace');
  if (!machine) throw new Error('Missing furnace');
  machine.autoRecipeId = 'available';
  machine.autoLastRecipeId = 'R09';
  expect(() => session.restore(bad)).toThrow();
  expect(session.snapshot()).toEqual(before);
});
