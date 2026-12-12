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
  installationRecipes,
} from '../src/content/recipes.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  inspectMigration,
} from '../src/sim/migrationPreflight.ts';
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
    expect(orders.workCraft('craft', 60, false)).toBe(false);
    expect(orders.get('craft')?.progressSeconds).toBe(0);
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
    advanceUntil(session, () =>
      session
        .snapshot()
        .production.orders.some(
          (entry) => entry.recipeId === recipe.id && entry.progressSeconds >= 1,
        ));
    expect(session.craftPowerDemand).toBe(recipe.powerWatts);
    expect(session.craftPowerSupplied).toBe(recipe.powerWatts);
    if (recipe.powerWatts > 0) {
      session.systems.solarEnabled = false;
      const before = session.snapshot().production;
      for (let step = 0; step < 50; step++) session.tick(0.1);
      expect(session.craftPowered).toBe(false);
      expect(session.craftPowerSupplied).toBe(0);
      expect(session.snapshot().production).toEqual(before);
      expect(
        session.productionRows.some((row) => row.status.startsWith('Waiting for solar power')),
      ).toBe(true);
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
    session.systems.solarEnabled = true;
    session.director.setClock(420);
    advanceUntil(session, () => session.components[recipe.output.material].total === 1);
    expect(session.ironBars.total).toBe(0);
  }
  session.director.setClock(420);
  expect(session.requestUpgrade('radar')).toBe(true);
  expect(session.systems.universe.radarLevel).toBe(1);
  expect(session.components.metalPlate).toEqual({ total: 1, available: 0, reserved: 1 });
  expect(session.requestUpgrade('radar')).toBe(false);
  expect(session.director.upgradeComputer()).toBe(3);
  expect(session.requestUpgrade('computer')).toBe(true);
  expect(session.director.capacity).toBe(3);
  expect(session.components.mechanicalPart).toEqual({ total: 1, available: 0, reserved: 1 });
  expect(session.requestUpgrade('computer')).toBe(false);
  advanceUntil(session, () => session.systems.universe.radarLevel === 2);
  advanceUntil(session, () => session.director.capacity === 5);
  expect(session.components.metalPlate.total).toBe(0);
  expect(session.components.mechanicalPart.total).toBe(0);
  expect(session.productionRows).toHaveLength(0);
  const loaded = new CrewSession(createModularHome(false));
  loaded.restore(session.snapshot());
  expect(loaded.director.capacity).toBe(5);
  expect(loaded.systems.universe.radarLevel).toBe(2);
  expect(loaded.components).toEqual(session.components);
  expect(new CrewSession(createModularHome()).requestCraft('craftPlate')).toBe(false);
  expect(new CrewSession(createHome()).requestCraft('craftPart')).toBe(false);
});

test('installation has no output and cannot apply an effect twice', () => {
  const recipe = installationRecipes.radar;
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 0, metalPlate: 1 });
  orders.submit('installation', recipe.id);
  expect(orders.stock('metalPlate').reserved).toBe(1);
  arrive(orders, 'coffin');
  expect(orders.carriedMaterial).toBe('metalPlate');
  arrive(orders, recipe.stationId);
  let effects = 0;
  const install = () => {
    effects++;
    return true;
  };
  expect(orders.workCraft('installation', recipe.durationSeconds / 2, true, install)).toBe(false);
  expect(effects).toBe(0);
  expect(orders.workCraft('installation', recipe.durationSeconds / 2, true, install)).toBe(true);
  expect(effects).toBe(1);
  expect(orders.workCraft('installation', 60, true, install)).toBe(false);
  expect(effects).toBe(1);
  expect(orders.nextTransport(() => true)).toBeNull();
  expect(orders.stock('metalPlate').total).toBe(0);
  const saved = orders.snapshot();
  const copy = new ProductionOrders();
  copy.restore(saved);
  expect(copy.snapshot()).toEqual(saved);
  expect(copy.workCraft('installation', 60, true, install)).toBe(false);
  expect(effects).toBe(1);
  const order = saved.orders[0];
  if (!order) throw new Error('Missing installation');
  expect(() => copy.restore({ ...saved, orders: [{ ...order, status: 'ready-output' }] })).toThrow(
    'Invalid saved production order',
  );
});

test('physical installation survives cargo, pause and saved progress without losing components', () => {
  let session = new CrewSession(createModularHome(false), undefined, 0);
  const initial = session.snapshot();
  // Detached test fixture: browser progression independently crafts real components.
  Object.assign(initial.production.stock, { metalPlate: 2, mechanicalPart: 1 });
  session.restore(initial);
  session.director.setClock(420);
  expect(session.setTransportPolicy('pip')).toBe(true);
  expect(session.requestUpgrade('radar')).toBe(true);
  const queued = session.snapshot();
  const order = queued.production.orders[0];
  if (!order) throw new Error('Missing installation');
  const id = order.id;
  expect(order.status).toBe('reserved');
  expect(session.components.metalPlate.available).toBe(1);
  const duplicate = structuredClone(queued);
  duplicate.production.orders.push({ ...order, id: 'duplicate-installation' });
  expect(() => session.restore(duplicate)).toThrow('Invalid saved equipment installation');
  expect(session.snapshot()).toEqual(queued);
  expect(session.cancelProduction(id)).toBe(true);
  expect(session.components.metalPlate.available).toBe(2);
  expect(session.requestUpgrade('collector')).toBe(true);
  const installation = session.productionRows[0];
  if (!installation) throw new Error('Missing collector installation');
  advanceUntil(session, () => session.botCargo === 'metalPlate');
  expect(session.systems.universe.collectorLevel).toBe(1);
  expect(session.cancelProduction(installation.id)).toBe(false);
  expect(session.setProductionPaused(installation.id, true)).toBe(false);
  const carrying = session.snapshot();
  const restored = new CrewSession(createModularHome(false), undefined, 0);
  restored.restore(carrying);
  session = restored;
  expect(session.botCargo).toBe('metalPlate');
  expect(session.components.metalPlate.total).toBe(1);
  advanceUntil(session, () =>
    session
      .snapshot()
      .production.orders.some(
        (entry) => entry.id === installation.id && entry.progressSeconds >= 1,
      ));
  expect(session.setProductionPaused(installation.id, true)).toBe(true);
  const paused = session.snapshot();
  for (let step = 0; step < 30; step++) session.tick(0.1);
  expect(session.snapshot().production).toEqual(paused.production);
  expect(session.systems.universe.collectorLevel).toBe(1);
  session.restore(paused);
  expect(session.setProductionPaused(installation.id, false)).toBe(true);
  advanceUntil(session, () => session.systems.universe.collectorLevel === 2);
  expect(session.productionRows).toHaveLength(0);
  expect(session.components.metalPlate.total).toBe(1);
  expect(session.carriedMaterial).toBeNull();
  const completed = session.snapshot();
  const report = inspectMigration(completed, 'home-v4');
  expect(report.status).toBe('same-layout');
  expect(report.ledger?.entries).toContainEqual({
    owner: 'production:' + installation.id,
    material: 'metalPlate',
    quantity: 1,
    state: 'paid',
    holder: 'collectorIntake',
  });
  session.restore(completed);
  for (let step = 0; step < 30; step++) session.tick(0.1);
  expect(session.systems.universe.collectorLevel).toBe(2);
  expect(session.components.metalPlate.total).toBe(1);
});
