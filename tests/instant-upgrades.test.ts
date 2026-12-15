import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  technologies,
} from '../src/content/industryCatalog.ts';
import {
  materialIds,
} from '../src/content/materials.ts';
import {
  equipmentRecipes,
  recipeFor,
  recipeInputs,
} from '../src/content/recipes.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
  type UpgradeKind,
} from '../src/sim/session.ts';
import {
  buyUpgrade,
  readUpgradeCatalog,
} from '../src/sim/upgradeCatalog.ts';

function ready(): CrewSession {
  const session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = {
    ...Object.fromEntries(materialIds.map((id) => [id, 100])),
    ironOre: 100,
    ironBar: 100,
  };
  session.restore(saved);
  session.mining?.repairCannon('cannon-port');
  return session;
}

test.each<UpgradeKind>([
  'smelter',
  'greenhouse',
  'workshop',
  'probe',
  'computer',
  'radar',
  'cannon',
  'collector',
])(
  '%s applies at purchase, charges exactly once, retains the current worker and survives reload',
  (id) => {
    const session = ready();
    const before = session.snapshot();
    const beforeTime = session.systems.universe.time;
    const option = session.upgradeOptions.find((entry) => entry.id === id);
    if (!option?.cost) throw new Error('Missing upgrade cost');
    const material = option.cost.material;
    const total = session.materialStock[material].total;
    expect(session.requestUpgrade(id)).toBe(true);
    expect(session.upgradeOptions.find((entry) => entry.id === id)?.level).toBe(option.level + 1);
    expect(session.materialStock[material].total).toBe(total - option.cost.quantity);
    expect(session.materialStock[material].reserved).toBe(0);
    expect(session.upgradeOrders).toEqual([]);
    expect(session.snapshot().callum).toEqual(before.callum);
    expect(session.snapshot().director).toEqual(
      id === 'computer' ? { ...before.director, computerLevel: 2 } : before.director,
    );
    expect(session.systems.universe.time).toBe(beforeTime);
    const saved = session.snapshot();
    session.restore(saved);
    expect(session.upgradeOptions.find((entry) => entry.id === id)?.level).toBe(option.level + 1);
    expect(session.materialStock[material].total).toBe(total - option.cost.quantity);
  },
);

test('a full work queue does not delay or block purchased upgrades', () => {
  const session = ready();
  for (let index = 0; index < 3; index++) expect(session.requestCraft('craftPlate')).toBe(true);
  expect(session.canOrder).toBe(false);
  const before = session.snapshot().production.orders;
  expect(session.requestUpgrade('radar')).toBe(true);
  expect(session.requestUpgrade('collector')).toBe(true);
  expect(
    session.snapshot().production.orders.filter((order) => order.status !== 'completed'),
  ).toEqual(before);
  expect(session.canOrder).toBe(false);
});

test('the shared native PC upgrade appears once in the combined catalogue', () => {
  const entries = readUpgradeCatalog(ready());
  expect(
    entries.filter((entry) => entry.action.kind === 'equipment' && entry.action.id === 'computer'),
  ).toHaveLength(1);
  expect(
    entries.some((entry) => entry.action.kind === 'machine' && entry.action.id === 'desk'),
  ).toBe(false);
});

test('upgrade payment respects reservations and preserves precision if installation is declined', () => {
  const inventory = new Inventory({ ironOre: 0, ironBar: 2 });
  inventory.restorePrecision({ ironBar: 1 });
  const orders = new ProductionOrders(undefined, inventory);
  expect(inventory.reserve('existing-job', 'ironBar', 1)).toBe(true);
  const before = inventory.snapshot();
  const precision = inventory.snapshotPrecision();
  expect(orders.installInstantUpgrade('upgrade', 'installRadar', () => false)).toBe(false);
  expect(inventory.snapshot()).toEqual(before);
  expect(inventory.snapshotPrecision()).toEqual(precision);
  expect(inventory.view('ironBar').reserved).toBe(1);
  expect(orders.snapshot().orders).toEqual([]);
  expect(orders.installInstantUpgrade('not-upgrade', 'craftPlate', () => true)).toBe(false);
});

test('the combined catalogue buys native industrial upgrades and preserves technology gates', () => {
  const session = ready();
  const locked = readUpgradeCatalog(session).find((entry) => entry.action.kind === 'machine');
  expect(locked).toBeDefined();
  expect(locked?.canBuy).toBe(false);
  const saved = session.snapshot();
  if (!saved.industry) throw new Error('Missing industry state');
  saved.industry.technologies = technologies.map((tech) => tech.id);
  session.restore(saved);
  const entry = readUpgradeCatalog(session).find(
    (option) => option.action.kind === 'machine' && option.canBuy,
  );
  if (!entry || entry.action.kind !== 'machine') throw new Error('No unlocked machine upgrade');
  const before = session.systems.universe.time;
  const cost = recipeInputs(recipeFor(entry.action.recipe));
  const totals = cost.map((input) => session.materialStock[input.material].total);
  expect(buyUpgrade(session, entry.action)).toBe(true);
  expect(session.industry.machine(entry.action.id)?.level).toBeGreaterThan(entry.level);
  cost.forEach((input, index) =>
    expect(session.materialStock[input.material].total).toBe((totals[index] ?? 0) - input.quantity));
  expect(session.systems.universe.time).toBe(before);
  expect(session.upgradeOrders).toEqual([]);
  session.restore(session.snapshot());
  expect(session.industry.machine(entry.action.id)?.level).toBeGreaterThan(entry.level);
});

test('old paid upgrade jobs retain their reservation and cannot be purchased a second time', () => {
  const session = ready();
  const saved = session.snapshot();
  saved.production.orders.push({
    id: 'upgrade-100',
    recipeId: equipmentRecipes.smelter.id,
    stationId: 'furnace',
    equipmentLevel: 2,
    status: 'reserved',
    progressSeconds: 0,
  });
  session.restore(saved);
  const before = session.materialStock;
  expect(session.upgradeOrders).toHaveLength(1);
  expect(session.requestUpgrade('smelter')).toBe(false);
  expect(session.materialStock).toEqual(before);
  session.restore(session.snapshot());
  expect(session.upgradeOrders).toHaveLength(1);
  expect(session.upgradeOrders[0]?.id).toBe('upgrade-100');
});

test('restoring Workshop does not research recipes; manual and Auto crafting wait for completed research', () => {
  const session = ready();
  session.director.setClock(420);
  expect(session.industry.hasTechnology('T01')).toBe(false);
  const stock = session.snapshot().production.stock;
  expect(session.requestIndustryRecipe('R09', 'makerLab', 'craftBench')).toBe(false);
  expect(session.setIndustryAutomatic('craftBench', 'R09')).toBe(false);
  expect(session.industry.requirement('R09', 'craftBench')).toBe('Research Workshop Methods');
  expect(session.snapshot().production.stock).toEqual(stock);
  expect(session.requestIndustryRecipe('T01', 'makerLab', 'labBench')).toBe(true);
  expect(session.industry.hasTechnology('T01')).toBe(false);
  expect(session.requestIndustryRecipe('R09', 'makerLab', 'craftBench')).toBe(false);
  for (let step = 0; step < 9000 && !session.industry.hasTechnology('T01'); step++)
    session.tick(1 / 30);
  expect(session.industry.hasTechnology('T01'), session.status).toBe(true);
  expect(session.requestIndustryRecipe('R09', 'makerLab', 'craftBench')).toBe(true);
  expect(session.setIndustryAutomatic('craftBench', 'R09')).toBe(true);
  session.restore(session.snapshot());
  expect(session.industry.hasTechnology('T01')).toBe(true);
});

test('previously saved knowledge is preserved when automatic Workshop research is removed', () => {
  const session = ready();
  const saved = session.snapshot();
  if (!saved.industry) throw new Error('Missing industry');
  saved.industry.technologies = ['T00', 'T01'];
  session.restore(saved);
  expect(session.industry.hasTechnology('T01')).toBe(true);
  expect(session.requestIndustryRecipe('R09', 'makerLab', 'craftBench')).toBe(true);
});
