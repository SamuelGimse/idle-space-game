import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  type CraftStep,
  planCraft,
} from '../src/sim/craftPlan.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  sortWorkForFocus,
} from '../src/sim/workFocus.ts';

const smelt: CraftStep = {
  recipeId: 'smeltIron',
  stationId: 'furnace',
  label: 'Smelt iron',
  inputs: [{ material: 'ironOre', quantity: 1 }],
  output: { material: 'ironBar', quantity: 1 },
};
const plate: CraftStep = {
  recipeId: 'craftPlate',
  stationId: 'craftBench',
  label: 'Craft plate',
  inputs: [{ material: 'ironBar', quantity: 1 }],
  output: { material: 'metalPlate', quantity: 1 },
};

test('craft plan previews each dependency, does not spend stock, and rejects incomplete plans', () => {
  const stock = { ironOre: 1, ironBar: 0 };
  const planned = planCraft(plate, [smelt, plate], stock, 2);
  expect(planned.steps.map((step) => step.recipeId)).toEqual(['smeltIron', 'craftPlate']);
  expect(planned.required).toEqual([{ material: 'ironOre', quantity: 1 }]);
  expect(stock).toEqual({ ironOre: 1, ironBar: 0 });
  expect(planCraft(plate, [smelt], stock, 1).reason).not.toBeNull();
  expect(planCraft(plate, [smelt], {}, 2).steps).toEqual([]);
});

test('confirmed crafting dependencies become real waiting production orders and survive a save', () => {
  let session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = { ironOre: 1, ironBar: 0 };
  session.restore(saved);
  session.director.setClock(420);
  const plan = session.craftingPlan('craftPlate', 'craftBench');
  expect(plan.reason).toBeNull();
  expect(plan.steps).toHaveLength(2);
  const before = session.snapshot();
  expect(session.confirmCraftingPlan('craftPlate', 'craftBench', { ...plan, steps: [] })).toBe(
    false,
  );
  expect(session.snapshot()).toEqual(before);
  expect(session.confirmCraftingPlan('craftPlate', 'craftBench', plan)).toBe(true);
  const mid = session.snapshot();
  expect(
    mid.production.orders.filter((order) => order.status === 'waiting-materials'),
  ).toHaveLength(1);
  session = new CrewSession(createStarterHome(false));
  session.restore(mid);
  for (let i = 0; i < 5000 && session.materialStock.metalPlate.total < 1; i++) {
    session.director.setClock(420);
    session.tick(0.1);
  }
  expect(session.materialStock.metalPlate.total).toBe(1);
  expect(session.materialStock.ironOre.total).toBe(0);
  expect(session.materialStock.ironBar.total).toBe(0);
});

test('automatic production respects a saved stock target and restarts below it', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({ ironOre: 5, ironBar: 2 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  expect(industry.setAutomatic('furnace', 'R06')).toBe(true);
  expect(industry.setAutomaticStockTarget('furnace', 2)).toBe(true);
  expect(industry.setAutomaticStockTarget('furnace', -1)).toBe(false);
  const snapshot = industry.snapshot();
  industry.restore(snapshot);
  industry.automate(true);
  expect(orders.pending).toHaveLength(0);
  expect(industry.automaticStatus('furnace')).toBe('Stock target reached');
  expect(stock.reserve('consume', 'ironBar', 1)).toBe(true);
  expect(stock.withdraw('consume', 'ironBar', 1)).toBe(true);
  industry.automate(true);
  expect(orders.pending).toHaveLength(1);
  expect(industry.machine('furnace')?.autoStockTarget).toBe(2);
});

test('weapons can be placed on separate hull sides without overlapping and saved as physical installations', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({ ironOre: 0, ironBar: 20, copperBar: 10 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  const first = world.rooms.find((room) =>
    industry.cannonPlacementSides('Scrap Mining Cannon', room.id).includes('north'));
  expect(first).toBeDefined();
  if (!first) throw new Error('Missing north weapon mount');
  expect(industry.submit('X1', first.id, undefined, undefined, 'north')).toBe(true);
  const second = world.rooms.find(
    (room) =>
      room.id !== first.id &&
      industry.cannonPlacementSides('Scrap Mining Cannon', room.id).includes('south'),
  );
  expect(second).toBeDefined();
  if (!second) throw new Error('Missing south weapon mount');
  expect(industry.submit('X1', second.id, undefined, undefined, 'south')).toBe(true);
  const snapshot = industry.snapshot();
  const weapons = snapshot.machines.filter((machine) => machine.kind === 'Scrap Mining Cannon');
  expect(weapons.map((machine) => machine.mount?.side)).toEqual(['north', 'south']);
  expect(weapons.map((machine) => machine.roomId)).toEqual([first.id, second.id]);
  industry.restore(snapshot);
  expect(industry.snapshot()).toEqual(snapshot);
});

test('individual work focus prefers ready research without overriding explicit high priority and survives reload', () => {
  const orders = [
    { id: 'normal-craft', recipeId: 'R09', priority: 'normal' },
    { id: 'normal-research', recipeId: 'T01', priority: 'normal' },
    { id: 'urgent-repair', recipeId: 'Z1', priority: 'high' },
    { id: 'auto-machine-1', recipeId: 'R09', priority: 'high' },
  ] as const;
  expect(sortWorkForFocus(orders, 'research').map((order) => order.id)).toEqual([
    'urgent-repair',
    'normal-research',
    'normal-craft',
    'auto-machine-1',
  ]);
  const session = new CrewSession(createStarterHome(false));
  expect(session.setCallumWorkFocus('research')).toBe(true);
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  expect(restored.crewProgress.workFocus).toBe('research');
});
