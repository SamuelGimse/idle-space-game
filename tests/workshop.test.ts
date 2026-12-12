import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  stationFor,
} from '../src/content/home.ts';
import {
  craftRecipes,
} from '../src/content/recipes.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
  type TransportTask,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function arrive(orders: ProductionOrders, stationId: TransportTask['stationId']): void {
  const task = orders.nextTransport(() => true);
  if (!task) throw new Error('Missing transport task');
  expect(task.stationId).toBe(stationId);
  expect(orders.arrive(task)).toBe(true);
  expect(orders.arrive(task)).toBe(false);
}

test('component production shares reservations, requires active work and delivers once', () => {
  for (const recipe of craftRecipes) {
    const inventory = new Inventory({ ironOre: 0, ironBar: 2 });
    let orders = new ProductionOrders(undefined, inventory);
    expect(inventory.reserve('build:other', 'ironBar', 1)).toBe(true);
    expect(orders.submit('craft', recipe.id).status).toBe('reserved');
    expect(orders.submit('other', recipe.id).status).toBe('waiting-materials');
    expect(orders.cancel('other')).toBe(true);
    expect(orders.stock('ironBar').available).toBe(0);
    expect(orders.nextTransport((id) => id !== recipe.stationId)).toBeNull();
    arrive(orders, 'coffin');
    expect(orders.carriedMaterial).toBe('ironBar');
    expect(orders.cancel('craft')).toBe(false);
    arrive(orders, recipe.stationId);
    expect(orders.furnaceWorking).toBe(false);
    orders.tick(60);
    expect(orders.get('craft')?.progressSeconds).toBe(0);
    if (recipe.powerWatts > 0) {
      expect(orders.workCraft('craft', 60, false)).toBe(false);
      expect(orders.get('craft')?.progressSeconds).toBe(0);
    }
    expect(orders.workCraft('craft', recipe.durationSeconds / 2)).toBe(false);
    const saved = orders.snapshot();
    orders = new ProductionOrders();
    orders.restore(saved);
    expect(orders.get('craft')?.progressSeconds).toBe(recipe.durationSeconds / 2);
    expect(orders.workCraft('craft', recipe.durationSeconds / 2)).toBe(true);
    expect(orders.stock(recipe.output.material).total).toBe(0);
    arrive(orders, recipe.stationId);
    expect(orders.carriedMaterial).toBe(recipe.output.material);
    expect(orders.stock(recipe.output.material).total).toBe(0);
    arrive(orders, 'coffin');
    expect(orders.stock(recipe.output.material).total).toBe(1);
    expect(orders.nextTransport(() => true)).toBeNull();
  }
});

function advanceUntil(session: CrewSession, done: () => boolean): void {
  for (let step = 0; step < 3600 && !done(); step++) session.tick(0.1);
  expect(done()).toBe(true);
}

test('physical Callum crafting resumes from a saved workshop job', () => {
  const world = createModularHome(false);
  let session = new CrewSession(world, undefined, 2);
  session.director.setClock(420);
  expect(session.workshopRestored).toBe(true);
  expect(session.requestCraft('craftPlate')).toBe(false);
  for (const recipe of craftRecipes) {
    session.director.setClock(420);
    expect(session.requestSmeltIron()).toBe(true);
    advanceUntil(session, () => session.ironBars.total === 1);
    expect(session.requestCraft(recipe.id)).toBe(true);
    expect(session.ironBars.available).toBe(0);
    advanceUntil(session, () =>
      session.productionRows.some((row) => row.status.startsWith('Crafting · ')));
    session.tick(0.2);
    if (recipe.powerWatts > 0) {
      const progress = session.production.craftingOrder?.progressSeconds;
      session.systems.solarEnabled = false;
      expect(session.craftPowered).toBe(false);
      expect(session.solarReadout.demand).toBeGreaterThanOrEqual(recipe.powerWatts);
      session.tick(4);
      expect(session.production.craftingOrder?.progressSeconds).toBe(progress);
      expect(session.productionRows[0]?.status).toContain('Waiting for solar power');
      session.systems.solarEnabled = true;
      expect(session.craftPowered).toBe(true);
    }
    const saved = session.snapshot();
    const order = saved.production.orders.find((entry) => entry.recipeId === recipe.id);
    if (!order) throw new Error('Missing crafting order');
    const station = stationFor(recipe.stationId, world);
    expect(station).toBeDefined();
    expect(session.components[recipe.output.material].total).toBe(0);
    const restored = new CrewSession(createModularHome(false));
    restored.restore(saved);
    session = restored;
    advanceUntil(session, () => session.components[recipe.output.material].total === 1);
    expect(session.ironBars.total).toBe(0);
  }
  expect(new CrewSession(createModularHome()).requestCraft('craftPlate')).toBe(false);
  expect(new CrewSession(createHome()).requestCraft('craftPart')).toBe(false);
});
